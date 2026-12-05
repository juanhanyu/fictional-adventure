#!/usr/bin/env python3
"""
tools/world3d/verify_world3d_playwright.py
Cross-platform (Linux cloud sandbox & Windows) 1920x1080 WebGL E2E verifier
for all 45 Ultra-Detailed HD-2D scenes in 《转生千金》.

Usage:
  python tools/world3d/verify_world3d_playwright.py
  python tools/world3d/verify_world3d_playwright.py --out /tmp/world3d_shots --mode both
  python tools/world3d/verify_world3d_playwright.py --scenes town,chapel,beach --skip-all-45
"""
import argparse
import functools
import http.server
import json
import os
import pathlib
import shutil
import socketserver
import threading
from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parents[2]

DEFAULT_SHOTS = [
    ("01_town_dusk_rain.png", "town", "dusk", "rain_leaves"),
    ("02_chapel_dusk_clear.png", "chapel", "dusk", "clear"),
    ("03_beach_night_clear.png", "beach", "night", "clear"),
    ("04_memorial_dusk_firefly.png", "memorial", "dusk", "clear"),
    ("05_hallway_dawn_clear.png", "hallway", "dawn", "clear"),
    ("06_study_dusk_clear.png", "study", "dusk", "clear"),
    ("07_garden_dawn_clear.png", "garden", "dawn", "clear"),
    ("08_manor_escape_night.png", "manor_escape_night", "night", "storm"),
    ("09_star_festival_plaza.png", "star_festival_plaza", "night", "clear"),
    ("10_academy_gate_dawn.png", "academy_gate", "dawn", "clear"),
    ("11_library_dusk.png", "library", "dusk", "clear"),
    ("12_clocktower_dusk.png", "clocktower", "dusk", "clear"),
    ("13_ice_palace_mind.png", "ice_palace_mind", "night", "clear"),
    ("14_prologue_crosswalk.png", "prologue_crosswalk", "night", "drizzle"),
    ("15_chenglan_town_dusk.png", "chenglan_town", "dusk", "clear"),
    ("16_glow_sheep_hill.png", "glow_sheep_hill", "night", "clear"),
    ("17_wind_god_altar.png", "wind_god_altar", "night", "storm"),
    ("18_requiem_basin_finale.png", "requiem_basin", "night", "storm"),
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class ThreadedServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    daemon_threads = True
    allow_reuse_address = True


def start_server():
    handler = functools.partial(QuietHandler, directory=str(REPO))
    httpd = ThreadedServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def launch_browser(p):
    args = [
        "--use-gl=angle",
        "--enable-webgl",
        "--ignore-gpu-blocklist",
        "--window-size=1920,1080",
    ]
    # Prefer Playwright bundled chromium if installed; otherwise auto-detect Chrome/Chromium/Edge
    candidates = [
        None,  # Playwright default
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
            kw = {"headless": True, "args": args}
            if exe:
                kw["executable_path"] = exe
            return p.chromium.launch(**kw)
        except Exception as e:
            last_err = e
    raise RuntimeError(f"Could not launch any Chromium/Chrome browser: {last_err}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default=str(REPO / "tmp_world3d_shots"), help="Screenshot output dir (keep outside git or clean after)")
    parser.add_argument("--mode", choices=["http", "file", "both"], default="both")
    parser.add_argument("--scenes", default="", help="Comma-separated scene IDs to screenshot (default: 18 showcase scenes)")
    parser.add_argument("--skip-all-45", action="store_true", help="Skip iterating all 45 scenes")
    args = parser.parse_args()

    out_dir = pathlib.Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    shots = DEFAULT_SHOTS
    if args.scenes.strip():
        wanted = [s.strip() for s in args.scenes.split(",") if s.strip()]
        shots = [(f"{i+1:02d}_{sid}.png", sid, None, None) for i, sid in enumerate(wanted)]

    httpd, port = start_server()
    base = f"http://127.0.0.1:{port}"
    report = {
        "scenes_tested": 0,
        "scenes_failed": [],
        "http_errors": [],
        "http_404": [],
        "file_errors": [],
        "checks": {},
        "shots_saved": [],
    }

    try:
        with sync_playwright() as p:
            browser = launch_browser(p)
            context = browser.new_context(viewport={"width": 1920, "height": 1080})

            if args.mode in ("http", "both"):
                page = context.new_page()
                page.on("pageerror", lambda err: report["http_errors"].append(str(err)))
                page.on("console", lambda msg: report["http_errors"].append(f"[{msg.type}] {msg.text}") if msg.type == "error" and "ERR_CONNECTION_REFUSED" not in msg.text else None)
                page.on("response", lambda res: report["http_404"].append(f"{res.status} {res.url}") if res.status >= 400 and "favicon" not in res.url else None)

                page.goto(f"{base}/index.html", wait_until="load", timeout=30000)
                page.wait_for_function("() => window.WorldStage3D && window.WorldStage3D.mounted", timeout=20000)
                page.wait_for_timeout(800)
                page.locator("#btn-world3d-title").click()
                page.wait_for_function("() => window.WorldStage3D && window.WorldStage3D.mode === 'explorer' && window.WorldStage3D.currentSceneId === 'town'", timeout=20000)
                report["checks"]["http_title_to_explorer"] = page.evaluate("() => window.WorldStage3D.getState().sceneId")
                page.locator('[data-w3d-act="exit"]').click()
                page.wait_for_timeout(300)

                page2 = context.new_page()
                page2.on("pageerror", lambda err: report["http_errors"].append(str(err)))
                page2.on("console", lambda msg: report["http_errors"].append(f"[{msg.type}] {msg.text}") if msg.type == "error" else None)
                page2.on("response", lambda res: report["http_404"].append(f"{res.status} {res.url}") if res.status >= 400 and "favicon" not in res.url else None)
                page2.goto(f"{base}/world-explorer.html?scene=town", wait_until="load", timeout=30000)
                page2.wait_for_function("() => window.WorldStage3D && window.WorldStage3D.mounted && window.WorldStage3D.currentSceneId === 'town'", timeout=20000)

                if not args.skip_all_45:
                    scene_ids = page2.evaluate("async () => (await import('./js/world3d/world-map-registry.js')).WORLD_SCENE_LIST.map(s => s.id)")
                    for sid in scene_ids:
                        err_before = len(report["http_errors"])
                        res = page2.evaluate("""async (id) => {
                            const W = window.WorldStage3D;
                            const ok = await W.loadScene(id, { spawnId: 'default', showBanner: false });
                            if (!ok) return { ok: false };
                            const inters = (W.currentBuild && W.currentBuild.interactables) || [];
                            for (let i = 0; i < Math.min(2, inters.length); i++) {
                                inters[i].onInteract({
                                    notify: () => {}, playSfx: () => {},
                                    triggerAtmospherePulse: (o) => W.atmosphere.triggerPulse(o),
                                    setWeather: () => {}, setTime: () => {}, playerPos: W.playerPos,
                                });
                            }
                            return { ok: true, portals: (W.currentBuild.portals || []).length, interactables: inters.length };
                        }""", sid)
                        page2.wait_for_timeout(100)
                        if not res.get("ok") or len(report["http_errors"]) > err_before:
                            report["scenes_failed"].append({"id": sid, "res": res, "errors": report["http_errors"][err_before:]})
                        else:
                            report["scenes_tested"] += 1

                for fname, sid, tod, weather in shots:
                    page2.evaluate("""async ([id, t, w]) => {
                        const W = window.WorldStage3D;
                        await W.loadScene(id, { spawnId: 'default', showBanner: false });
                        W.atmosphere.setAutoCycle(false);
                        if (t) W.atmosphere.setTime(t);
                        if (w) W.atmosphere.setWeather(w);
                        W._syncControlStates();
                        for (let i = 0; i < 24; i++) W.atmosphere.update(0.08, i * 0.08, W.camX);
                    }""", [sid, tod, weather])
                    page2.wait_for_timeout(320)
                    sp = out_dir / fname
                    page2.screenshot(path=str(sp))
                    report["shots_saved"].append(str(sp))

            if args.mode in ("file", "both"):
                file_index = (REPO / "index.html").as_uri()
                pg_f = context.new_page()
                pg_f.on("pageerror", lambda err: report["file_errors"].append(str(err)))
                pg_f.on("console", lambda msg: report["file_errors"].append(f"[{msg.type}] {msg.text}") if msg.type == "error" and "ERR_CONNECTION_REFUSED" not in msg.text else None)
                pg_f.goto(file_index, wait_until="load", timeout=30000)
                pg_f.wait_for_timeout(700)
                pg_f.locator("#btn-world3d-title").click()
                pg_f.wait_for_function("() => window.WorldStage3D && window.WorldStage3D.mode === 'explorer' && window.WorldStage3D.currentSceneId === 'town'", timeout=20000)
                report["checks"]["file_title_to_explorer"] = pg_f.evaluate("() => window.WorldStage3D.getState().sceneId")

                file_exp = (REPO / "world-explorer.html").as_uri()
                pg_fe = context.new_page()
                pg_fe.on("pageerror", lambda err: report["file_errors"].append(str(err)))
                pg_fe.on("console", lambda msg: report["file_errors"].append(f"[{msg.type}] {msg.text}") if msg.type == "error" else None)
                pg_fe.goto(file_exp, wait_until="load", timeout=30000)
                pg_fe.wait_for_function("() => window.WorldStage3D && window.WorldStage3D.mode === 'explorer' && window.WorldStage3D.currentSceneId === 'town'", timeout=20000)
                report["checks"]["file_standalone_explorer"] = pg_fe.evaluate("() => window.WorldStage3D.getState().sceneId")

            browser.close()
    finally:
        httpd.shutdown()

    (out_dir / "verify_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({
        "scenes_tested": report["scenes_tested"],
        "scenes_failed": len(report["scenes_failed"]),
        "http_errors": len(report["http_errors"]),
        "http_404": len(report["http_404"]),
        "file_errors": len(report["file_errors"]),
        "checks": report["checks"],
        "shots_saved": len(report["shots_saved"]),
    }, ensure_ascii=False, indent=2))
    if report["scenes_failed"] or report["http_errors"] or report["http_404"] or report["file_errors"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
