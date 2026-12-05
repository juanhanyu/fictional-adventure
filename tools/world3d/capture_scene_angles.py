#!/usr/bin/env python3
"""
tools/world3d/capture_scene_angles.py
Multi-angle 1920x1080 WebGL visual-inspection screenshot capturer for WorldStage3D scenes.

Features:
- Pure Python standard library + Playwright (sync_api)
- Built-in ephemeral-port ThreadingHTTPServer (auto-shutdown on exit)
- Loads world-explorer.html?scene=<id> at 1920x1080 viewport, waits for scene load & first-frame stability
- Iteratively calls window.WorldStage3D?.setInspectCamera?.(angle) (gracefully falls back to
  default main camera when setInspectCamera is unavailable) and saves <out>/<id>_<angle>.png
- Captures all pageerror, console.error, and HTTP>=400 responses into <out>/capture_report.json
- Per-scene deadline & bounded JS Promise guards prevent hangs; all logs flush immediately

Usage:
  python3 tools/world3d/capture_scene_angles.py --scenes town,hallway --out /tmp/world3d_shots --angles hero,near,props
"""
import argparse
import datetime
import functools
import http.server
import json
import os
import pathlib
import shutil
import sys
import tempfile
import threading
import time
import urllib.parse
from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parents[2]
VIEWPORT = {"width": 1920, "height": 1080}


def log(msg: str) -> None:
    print(f"[capture_scene_angles] {msg}", flush=True)


class QuietStaticHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".wasm": "application/wasm",
    }

    def log_message(self, format, *args):
        pass


class DaemonThreadingHTTPServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def start_local_server(root_dir: pathlib.Path):
    handler = functools.partial(QuietStaticHandler, directory=str(root_dir))
    httpd = DaemonThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, name="world3d-http", daemon=True)
    thread.start()
    return httpd, port


def launch_browser(p):
    launch_args = [
        "--use-gl=angle",
        "--enable-webgl",
        "--ignore-gpu-blocklist",
        f"--window-size={VIEWPORT['width']},{VIEWPORT['height']}",
    ]
    candidates = [
        None,  # Playwright bundled Chromium
        shutil.which("chromium"),
        shutil.which("chromium-browser"),
        shutil.which("google-chrome"),
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    ]
    last_err = None
    for exe in candidates:
        if exe is not None and not pathlib.Path(exe).exists():
            continue
        try:
            kwargs = {"headless": True, "args": launch_args}
            if exe:
                kwargs["executable_path"] = exe
            return p.chromium.launch(**kwargs)
        except Exception as exc:
            last_err = exc
    raise RuntimeError(f"Could not launch Chromium/Chrome browser: {last_err}")


def parse_csv_list(raw: str) -> list[str]:
    out = []
    seen = set()
    for part in (raw or "").split(","):
        item = part.strip()
        if item and item not in seen:
            seen.add(item)
            out.append(item)
    return out


def wait_raf_frames(page, count: int, max_wait_ms: int) -> dict:
    return page.evaluate(
        """([frames, maxMs]) => new Promise((resolve) => {
            let n = 0;
            const timer = setTimeout(() => resolve({ frames: n, timedOut: true }), maxMs);
            function step() {
                n += 1;
                if (n >= frames) {
                    clearTimeout(timer);
                    resolve({ frames: n, timedOut: false });
                } else {
                    requestAnimationFrame(step);
                }
            }
            requestAnimationFrame(step);
        })""",
        [max(1, int(count)), max(500, int(max_wait_ms))],
    )


def capture_scene(context, base_url: str, scene_id: str, angles: list[str], out_dir: pathlib.Path, args) -> dict:
    started = time.monotonic()
    deadline = started + args.timeout

    scene_report = {
        "scene": scene_id,
        "ok": False,
        "elapsed_sec": 0.0,
        "resolved_scene_id": None,
        "inspect_camera_supported": False,
        "state": None,
        "shots": [],
        "pageerrors": [],
        "console_errors": [],
        "http_errors": [],
        "error": None,
    }

    def remaining_ms(cap_ms: int | None = None) -> int:
        rem = int((deadline - time.monotonic()) * 1000)
        if rem <= 250:
            raise TimeoutError(f"Scene '{scene_id}' exceeded timeout ({args.timeout:.1f}s)")
        return min(rem, cap_ms) if cap_ms is not None else rem

    page = None
    try:
        page = context.new_page()
        page.set_default_timeout(int(args.timeout * 1000))
        page.set_default_navigation_timeout(int(min(args.timeout, 25.0) * 1000))

        def on_pageerror(err):
            entry = {"scene": scene_id, "message": str(err)}
            scene_report["pageerrors"].append(entry)
            log(f"  [pageerror:{scene_id}] {entry['message']}")

        def on_console(msg):
            if msg.type == "error":
                loc = None
                try:
                    loc = msg.location
                except Exception:
                    loc = None
                entry = {"scene": scene_id, "text": msg.text, "location": loc}
                scene_report["console_errors"].append(entry)
                log(f"  [console.error:{scene_id}] {msg.text}")

        def on_response(res):
            if res.status >= 400:
                entry = {"scene": scene_id, "status": res.status, "url": res.url}
                scene_report["http_errors"].append(entry)
                log(f"  [HTTP {res.status}:{scene_id}] {res.url}")

        page.on("pageerror", on_pageerror)
        page.on("console", on_console)
        page.on("response", on_response)

        url = f"{base_url}/world-explorer.html?scene={urllib.parse.quote(scene_id)}"
        log(f"Loading scene '{scene_id}' -> {url}")
        page.goto(url, wait_until="domcontentloaded", timeout=remaining_ms(20000))

        # Wait until WorldStage3D is mounted, scene + any async layers finished loading
        page.wait_for_function(
            """() => {
                const W = window.WorldStage3D;
                if (!W || !W.mounted || !W.currentBuild || !W.currentSceneId) return false;
                if (W.transitioning || W.loadingScene || W._loadingLayers) return false;
                return true;
            }""",
            timeout=remaining_ms(20000),
        )

        meta = page.evaluate(
            """() => {
                const W = window.WorldStage3D;
                return {
                    sceneId: W ? W.currentSceneId : null,
                    hasSetInspectCamera: !!(W && typeof W.setInspectCamera === 'function'),
                    state: W && typeof W.getState === 'function' ? W.getState() : null,
                };
            }"""
        )
        scene_report["resolved_scene_id"] = meta.get("sceneId")
        scene_report["inspect_camera_supported"] = bool(meta.get("hasSetInspectCamera"))
        scene_report["state"] = meta.get("state")

        if meta.get("sceneId") != scene_id:
            raise RuntimeError(
                f"Requested scene '{scene_id}' resolved to '{meta.get('sceneId')}'"
            )

        # Apply optional time/weather overrides and dismiss transient entry banner
        page.evaluate(
            """([tod, weather, hideUi]) => {
                const W = window.WorldStage3D;
                if (W && W.atmosphere) {
                    if (typeof W.atmosphere.setAutoCycle === 'function') W.atmosphere.setAutoCycle(false);
                    if (tod && typeof W.atmosphere.setTime === 'function') W.atmosphere.setTime(tod);
                    if (weather && typeof W.atmosphere.setWeather === 'function') W.atmosphere.setWeather(weather);
                    if (typeof W._syncControlStates === 'function') W._syncControlStates();
                }
                const banner = document.querySelector('[data-w3d="banner"]');
                if (banner) banner.classList.add('hidden');
                if (hideUi) {
                    if (W && typeof W.setUIHidden === 'function') W.setUIHidden(true);
                    const showBtn = document.querySelector('[data-w3d-act="showui"]');
                    if (showBtn) showBtn.classList.add('hidden');
                }
            }""",
            [args.time, args.weather, bool(args.hide_ui)],
        )

        # Wait for first-frame stability (multiple WebGL animation frames + settle delay)
        wait_raf_frames(page, 4, remaining_ms(3000))
        if args.settle_ms > 0:
            page.wait_for_timeout(min(args.settle_ms, max(50, remaining_ms() - 400)))

        if not scene_report["inspect_camera_supported"]:
            log(f"  Note: WorldStage3D.setInspectCamera unavailable on '{scene_id}'; capturing default camera view")

        for angle in angles:
            cam_call_timeout = remaining_ms(5000)
            cam_info = page.evaluate(
                """async ([ang, maxMs]) => {
                    const W = window.WorldStage3D;
                    const fn = W && typeof W.setInspectCamera === 'function' ? W.setInspectCamera : null;
                    if (!fn) {
                        return { called: false, fallback: true, result: null };
                    }
                    const p = Promise.resolve().then(() => fn.call(W, ang));
                    const t = new Promise((_, reject) =>
                        setTimeout(() => reject(new Error(`setInspectCamera('${ang}') timed out after ${maxMs}ms`)), maxMs)
                    );
                    const res = await Promise.race([p, t]);
                    return { called: true, fallback: false, result: res === undefined ? null : res };
                }""",
                [angle, cam_call_timeout],
            )

            # Re-dismiss banner if any transition re-triggered it, then let new angle settle
            page.evaluate(
                """() => {
                    const banner = document.querySelector('[data-w3d="banner"]');
                    if (banner) banner.classList.add('hidden');
                }"""
            )
            if cam_info.get("called"):
                wait_raf_frames(page, 3, remaining_ms(2500))
                if args.angle_settle_ms > 0:
                    page.wait_for_timeout(min(args.angle_settle_ms, max(50, remaining_ms() - 300)))

            shot_path = out_dir / f"{scene_id}_{angle}.png"
            page.screenshot(path=str(shot_path), timeout=remaining_ms(12000))

            shot_entry = {
                "scene": scene_id,
                "angle": angle,
                "path": str(shot_path),
                "inspect_camera_called": bool(cam_info.get("called")),
                "fallback_default_camera": bool(cam_info.get("fallback")),
                "inspect_camera_result": cam_info.get("result"),
            }
            scene_report["shots"].append(shot_entry)
            mode_tag = "inspect" if shot_entry["inspect_camera_called"] else "default-fallback"
            log(f"  Saved {shot_path.name} ({mode_tag})")

        scene_report["ok"] = True
    except Exception as exc:
        scene_report["ok"] = False
        scene_report["error"] = f"{type(exc).__name__}: {exc}"
        log(f"  ERROR on scene '{scene_id}': {scene_report['error']}")
    finally:
        scene_report["elapsed_sec"] = round(time.monotonic() - started, 3)
        if page is not None:
            try:
                page.close()
            except Exception:
                pass

    return scene_report


def build_arg_parser() -> argparse.ArgumentParser:
    default_out = os.path.join(tempfile.gettempdir(), "world3d_shots")
    parser = argparse.ArgumentParser(
        description="Capture 1920x1080 multi-angle inspection screenshots for WorldStage3D scenes."
    )
    parser.add_argument(
        "--scenes",
        required=True,
        help="Comma-separated scene IDs to capture (e.g. town,hallway)",
    )
    parser.add_argument(
        "--out",
        default=default_out,
        help=f"Output directory for PNGs and capture_report.json (default: {default_out})",
    )
    parser.add_argument(
        "--angles",
        default="hero,near,props",
        help="Comma-separated inspect camera angles (default: hero,near,props)",
    )
    parser.add_argument(
        "--timeout",
        type=float,
        default=30.0,
        help="Per-scene timeout in seconds (default: 30)",
    )
    parser.add_argument(
        "--settle-ms",
        type=int,
        default=320,
        help="Post-load settle delay in ms after rAF stability (default: 320)",
    )
    parser.add_argument(
        "--angle-settle-ms",
        type=int,
        default=200,
        help="Post-camera-switch settle delay in ms (default: 200)",
    )
    parser.add_argument(
        "--time",
        default="",
        choices=["", "dawn", "dusk", "night"],
        help="Optional lighting preset override (default: scene default)",
    )
    parser.add_argument(
        "--weather",
        default="",
        choices=["", "clear", "drizzle", "fog", "rain_leaves", "storm"],
        help="Optional weather override (default: scene default)",
    )
    parser.add_argument(
        "--hide-ui",
        action="store_true",
        help="Hide WorldStage3D HUD overlay before capturing screenshots",
    )
    parser.add_argument(
        "--no-fail-on-errors",
        action="store_true",
        help="Always exit 0 after writing capture_report.json even if runtime/HTTP errors were recorded",
    )
    return parser


def main() -> int:
    parser = build_arg_parser()
    args = parser.parse_args()

    scenes = parse_csv_list(args.scenes)
    angles = parse_csv_list(args.angles)
    if not scenes:
        parser.error("--scenes must specify at least one scene ID")
    if not angles:
        parser.error("--angles must specify at least one angle name")

    out_dir = pathlib.Path(args.out).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    run_started = time.monotonic()
    started_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()

    report = {
        "ok": False,
        "repo": str(REPO),
        "out_dir": str(out_dir),
        "viewport": dict(VIEWPORT),
        "scenes_requested": scenes,
        "angles_requested": angles,
        "started_at": started_iso,
        "finished_at": None,
        "elapsed_sec": 0.0,
        "summary": {},
        "pageerrors": [],
        "console_errors": [],
        "http_errors": [],
        "shots": [],
        "scenes": {},
    }

    httpd, port = start_local_server(REPO)
    base_url = f"http://127.0.0.1:{port}"
    log(f"Started local HTTP server on {base_url} (root={REPO})")
    log(f"Target scenes ({len(scenes)}): {', '.join(scenes)} | angles: {', '.join(angles)} | out={out_dir}")

    browser = None
    context = None
    try:
        with sync_playwright() as p:
            browser = launch_browser(p)
            context = browser.new_context(viewport=dict(VIEWPORT))

            for idx, scene_id in enumerate(scenes, start=1):
                log(f"[{idx}/{len(scenes)}] Capturing scene '{scene_id}' (timeout={args.timeout:.1f}s)...")
                sc_rep = capture_scene(context, base_url, scene_id, angles, out_dir, args)
                report["scenes"][scene_id] = sc_rep
                report["shots"].extend(sc_rep["shots"])
                report["pageerrors"].extend(sc_rep["pageerrors"])
                report["console_errors"].extend(sc_rep["console_errors"])
                report["http_errors"].extend(sc_rep["http_errors"])
    finally:
        if context is not None:
            try:
                context.close()
            except Exception:
                pass
        if browser is not None:
            try:
                browser.close()
            except Exception:
                pass
        try:
            httpd.shutdown()
            httpd.server_close()
        except Exception:
            pass
        log("Local HTTP server closed.")

    scenes_ok = sum(1 for sc in report["scenes"].values() if sc["ok"])
    scenes_failed = [sid for sid, sc in report["scenes"].items() if not sc["ok"]]
    has_errors = bool(
        scenes_failed
        or report["pageerrors"]
        or report["console_errors"]
        or report["http_errors"]
    )

    report["finished_at"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    report["elapsed_sec"] = round(time.monotonic() - run_started, 3)
    report["ok"] = not has_errors
    report["summary"] = {
        "scenes_total": len(scenes),
        "scenes_ok": scenes_ok,
        "scenes_failed": len(scenes_failed),
        "failed_scene_ids": scenes_failed,
        "shots_saved": len(report["shots"]),
        "pageerrors": len(report["pageerrors"]),
        "console_errors": len(report["console_errors"]),
        "http_errors": len(report["http_errors"]),
    }

    report_path = out_dir / "capture_report.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    log(f"Wrote report -> {report_path}")
    print(json.dumps(report["summary"], ensure_ascii=False, indent=2), flush=True)

    if has_errors and not args.no_fail_on_errors:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
