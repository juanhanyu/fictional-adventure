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
        ".webp": "image/webp",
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
    thread = threading.Thread(
        target=httpd.serve_forever,
        kwargs={"poll_interval": 0.05},
        name="world3d-http",
        daemon=True,
    )
    thread.start()
    return httpd, port


def launch_browser(p, timeout_ms: int = 30000):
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
    bounded_timeout = max(10000, min(30000, int(timeout_ms)))
    last_err = None
    for exe in candidates:
        if exe is not None and not pathlib.Path(exe).exists():
            continue
        try:
            kwargs = {"headless": True, "args": launch_args, "timeout": bounded_timeout}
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


def wait_assets_ready(page, timeout_ms: int = 8000) -> dict:
    bounded_ms = max(250, int(timeout_ms))
    return page.evaluate(
        """async (maxMs) => {
            const W = window.WorldStage3D;
            if (!W || typeof W.waitForAssetsReady !== 'function') {
                return { supported: false, timedOut: false, pending: 0 };
            }
            const initialPending =
                typeof W.getPendingTextureCount === 'function' ? W.getPendingTextureCount() : null;
            if (initialPending === 0) {
                return { supported: true, timedOut: false, pending: 0 };
            }
            let timedOut = false;
            let timer = null;
            try {
                const p = Promise.resolve().then(() => W.waitForAssetsReady(maxMs));
                const t = new Promise((resolve) => {
                    timer = setTimeout(() => {
                        timedOut = true;
                        resolve(false);
                    }, maxMs + 250);
                });
                await Promise.race([p, t]);
            } finally {
                if (timer !== null) clearTimeout(timer);
            }
            if (typeof W._requestImmediateRender === 'function') {
                W._requestImmediateRender();
            }
            const pending = typeof W.getPendingTextureCount === 'function' ? W.getPendingTextureCount() : 0;
            return { supported: true, timedOut, pending };
        }""",
        bounded_ms,
    )


def pause_world_raf(page) -> bool:
    """Temporarily cancel WorldStage3D's rAF loop so page.screenshot() does not
    contend with continuous SwiftShader software rendering."""
    try:
        return bool(
            page.evaluate(
                """() => {
                    const W = window.WorldStage3D;
                    if (!W || typeof W._loop !== 'function') return false;
                    let cancelled = false;
                    if (W.rafId != null) {
                        cancelAnimationFrame(W.rafId);
                        W.rafId = null;
                        cancelled = true;
                    }
                    if (W._rafId != null) {
                        cancelAnimationFrame(W._rafId);
                        W._rafId = null;
                        cancelled = true;
                    }
                    return cancelled;
                }"""
            )
        )
    except Exception:
        return False


def resume_world_raf(page) -> bool:
    """Resume WorldStage3D's rAF loop if previously paused."""
    try:
        return bool(
            page.evaluate(
                """() => {
                    const W = window.WorldStage3D;
                    if (!W || typeof W._loop !== 'function') return false;
                    if (W.rafId != null) return false;
                    W.lastTs = performance.now();
                    W.pendingImmediateRender = true;
                    W.rafId = requestAnimationFrame((ts) => W._loop(ts));
                    return true;
                }"""
            )
        )
    except Exception:
        return False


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
        "layer_errors": [],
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
            elif msg.type == "warning" and 'Layer "' in msg.text and "failed" in msg.text.lower():
                loc = None
                try:
                    loc = msg.location
                except Exception:
                    loc = None
                entry = {"scene": scene_id, "text": msg.text, "location": loc}
                scene_report["layer_errors"].append(entry)
                log(f"  [layer.error:{scene_id}] {msg.text}")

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

        # Wait until WorldStage3D is mounted, scene + any async layers + external WebP textures finished loading
        page.wait_for_function(
            """() => {
                const W = window.WorldStage3D;
                if (!W || !W.mounted || !W.currentBuild || !W.currentSceneId) return false;
                if (W.transitioning || W.loadingScene || W._loadingLayers) return false;
                if (typeof W.getPendingTextureCount === 'function' && W.getPendingTextureCount() > 0) return false;
                return true;
            }""",
            timeout=remaining_ms(38000),
        )

        # Ensure external AAA WebP textures finish uploading before switching time/weather/angles
        assets_info = wait_assets_ready(page, remaining_ms(8000))
        if assets_info.get("pending", 0) > 0:
            log(f"  Warning: {assets_info['pending']} texture(s) still pending on '{scene_id}' after waitForAssetsReady")

        meta = page.evaluate(
            """() => {
                const W = window.WorldStage3D;
                return {
                    sceneId: W ? W.currentSceneId : null,
                    hasSetInspectCamera: !!(W && typeof W.setInspectCamera === 'function'),
                };
            }"""
        )
        scene_report["resolved_scene_id"] = meta.get("sceneId")
        scene_report["inspect_camera_supported"] = bool(meta.get("hasSetInspectCamera"))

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
                if (W && typeof W._requestImmediateRender === 'function') {
                    W._requestImmediateRender();
                }
            }""",
            [args.time, args.weather, bool(args.hide_ui)],
        )

        if args.time or args.weather:
            wait_assets_ready(page, remaining_ms(8000))

        # Wait for first-frame stability before camera switch.
        # When inspect cameras will immediately take over, avoid rendering extra
        # full-resolution software frames on the pre-inspect camera.
        if angles and scene_report["inspect_camera_supported"]:
            wait_raf_frames(page, 1, remaining_ms(2000))
        else:
            wait_raf_frames(page, 4, remaining_ms(3000))
            if args.settle_ms > 0:
                page.wait_for_timeout(min(args.settle_ms, max(50, remaining_ms() - 400)))

        # Capture scene state after --time / --weather overrides so report matches screenshots
        scene_report["state"] = page.evaluate(
            """() => {
                const W = window.WorldStage3D;
                return W && typeof W.getState === 'function' ? W.getState() : null;
            }"""
        )

        if not scene_report["inspect_camera_supported"]:
            log(f"  Note: WorldStage3D.setInspectCamera unavailable on '{scene_id}'; capturing default camera view")

        for angle_idx, angle in enumerate(angles):
            has_more_angles = (angle_idx + 1) < len(angles)
            wait_assets_ready(page, remaining_ms(8000))
            cam_call_timeout = remaining_ms(5000)
            cam_info = page.evaluate(
                """async ([ang, maxMs]) => {
                    const W = window.WorldStage3D;
                    const hideBanner = () => {
                        const b = document.querySelector('[data-w3d="banner"]');
                        if (b) b.classList.add('hidden');
                    };
                    hideBanner();
                    const fn = W && typeof W.setInspectCamera === 'function' ? W.setInspectCamera : null;
                    if (!fn) {
                        return { called: false, fallback: true, result: null };
                    }
                    let timer = null;
                    try {
                        const p = Promise.resolve().then(() => fn.call(W, ang));
                        const t = new Promise((_, reject) => {
                            timer = setTimeout(
                                () => reject(new Error(`setInspectCamera('${ang}') timed out after ${maxMs}ms`)),
                                maxMs
                            );
                        });
                        const res = await Promise.race([p, t]);
                        hideBanner();
                        if (W && W.rafId == null && typeof W._loop === 'function') {
                            W.lastTs = performance.now();
                            W.pendingImmediateRender = true;
                            W.rafId = requestAnimationFrame((ts) => W._loop(ts));
                        }
                        return { called: true, fallback: false, result: res === undefined ? null : res };
                    } finally {
                        if (timer !== null) clearTimeout(timer);
                    }
                }""",
                [angle, cam_call_timeout],
            )

            if cam_info.get("called"):
                # 2 full rAF cycles guarantee uniform/shadow/camera render & compositor swap
                wait_raf_frames(page, 2, remaining_ms(3000))

            # Pause WorldStage3D's continuous rAF loop right before settle/screenshot so
            # SwiftShader stops saturating CPU while Chromium encodes the 1920x1080 PNG.
            paused_raf = pause_world_raf(page)
            try:
                if cam_info.get("called") and args.angle_settle_ms > 0:
                    page.wait_for_timeout(min(args.angle_settle_ms, max(50, remaining_ms() - 300)))

                shot_path = out_dir / f"{scene_id}_{angle}.png"
                page.screenshot(path=str(shot_path), timeout=remaining_ms(12000))
            finally:
                # For inspect-camera scenes, the next iteration resumes rAF right after
                # setInspectCamera() so no wasted frame renders on the previous angle.
                if paused_raf and has_more_angles and not scene_report["inspect_camera_supported"]:
                    resume_world_raf(page)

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

        if scene_report["layer_errors"]:
            scene_report["ok"] = False
            if not scene_report["error"]:
                scene_report["error"] = f"{len(scene_report['layer_errors'])} layer failure warning(s) detected"
        else:
            scene_report["ok"] = True
    except Exception as exc:
        scene_report["ok"] = False
        scene_report["error"] = f"{type(exc).__name__}: {exc}"
        log(f"  ERROR on scene '{scene_id}': {scene_report['error']}")
    finally:
        if scene_report["layer_errors"]:
            scene_report["ok"] = False
        scene_report["elapsed_sec"] = round(time.monotonic() - started, 3)
        if page is not None:
            try:
                page.close(run_before_unload=False)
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


def finalize_and_write_report(
    report: dict,
    scenes: list[str],
    run_started: float,
    report_path: pathlib.Path,
) -> bool:
    scenes_ok = sum(1 for sid in scenes if sid in report["scenes"] and report["scenes"][sid]["ok"])
    scenes_failed = [
        sid for sid in scenes if sid not in report["scenes"] or not report["scenes"][sid]["ok"]
    ]
    has_errors = bool(
        scenes_failed
        or report["pageerrors"]
        or report["console_errors"]
        or report["layer_errors"]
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
        "layer_errors": len(report["layer_errors"]),
        "http_errors": len(report["http_errors"]),
    }

    payload = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    tmp_path = report_path.with_name(f"{report_path.name}.tmp")
    with open(tmp_path, "w", encoding="utf-8") as fh:
        fh.write(payload)
        fh.flush()
        os.fsync(fh.fileno())
    os.replace(tmp_path, report_path)
    return has_errors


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
    report_path = out_dir / "capture_report.json"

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
        "layer_errors": [],
        "http_errors": [],
        "shots": [],
        "scenes": {},
    }

    httpd, port = start_local_server(REPO)
    base_url = f"http://127.0.0.1:{port}"
    log(f"Started local HTTP server on {base_url} (root={REPO})")
    log(f"Target scenes ({len(scenes)}): {', '.join(scenes)} | angles: {', '.join(angles)} | out={out_dir}")

    report_written = False
    has_errors = True
    try:
        with sync_playwright() as p:
            browser = None
            context = None
            try:
                browser = launch_browser(p, timeout_ms=max(10000, int(args.timeout * 1000)))
                context = browser.new_context(viewport=dict(VIEWPORT))

                for idx, scene_id in enumerate(scenes, start=1):
                    log(f"[{idx}/{len(scenes)}] Capturing scene '{scene_id}' (timeout={args.timeout:.1f}s)...")
                    sc_rep = capture_scene(context, base_url, scene_id, angles, out_dir, args)
                    report["scenes"][scene_id] = sc_rep
                    report["shots"].extend(sc_rep["shots"])
                    report["pageerrors"].extend(sc_rep["pageerrors"])
                    report["console_errors"].extend(sc_rep["console_errors"])
                    report["layer_errors"].extend(sc_rep["layer_errors"])
                    report["http_errors"].extend(sc_rep["http_errors"])
                    has_errors = finalize_and_write_report(report, scenes, run_started, report_path)

                # Flush final report immediately after capturing scenes, BEFORE browser/HTTP teardown
                has_errors = finalize_and_write_report(report, scenes, run_started, report_path)
                report_written = True
                log(f"Wrote report -> {report_path}")
                print(json.dumps(report["summary"], ensure_ascii=False, indent=2), flush=True)
            finally:
                if not report_written:
                    try:
                        has_errors = finalize_and_write_report(report, scenes, run_started, report_path)
                        report_written = True
                        log(f"Wrote partial report -> {report_path}")
                    except Exception:
                        pass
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
    finally:
        if not report_written:
            try:
                has_errors = finalize_and_write_report(report, scenes, run_started, report_path)
                report_written = True
                log(f"Wrote report -> {report_path}")
            except Exception:
                pass
        try:
            httpd.shutdown()
            httpd.server_close()
        except Exception:
            pass
        log("Local HTTP server closed.")

    if has_errors and not args.no_fail_on_errors:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
