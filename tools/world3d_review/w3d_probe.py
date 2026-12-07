"""Load one world3d scene once, then run JS steps and screenshot after each (live tuning without reloads).

python w3d_probe.py --scene town --out probe_town --steps steps.json [--base]
steps.json: [{"name": "x", "js": "() => {...}", "wait": 1.5, "crop": [x, y, w, h]?}, ...]
JS runs via page.evaluate; it may be async. The engine is window.WorldStage3D; the atmosphere module is
importable as import('/js/world3d/world-atmosphere.js') (same instance the engine uses).
"""
import argparse
import json
import os
import sys
import threading
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from w3d_capture import BigBacklogServer, make_handler, git_head, CHANGED, CLEAN_CSS  # noqa: E402
from gpulock import gpu_lock  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--scene', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--steps', required=True)
    ap.add_argument('--port', type=int, default=8781)
    ap.add_argument('--base', action='store_true')
    ap.add_argument('--headed', action='store_true')
    ap.add_argument('--owner', default='probe')
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    steps = json.load(open(args.steps, encoding='utf-8'))
    overrides = {p: git_head(p) for p in CHANGED} if args.base else {}
    srv = BigBacklogServer(('127.0.0.1', args.port), make_handler(overrides))
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    from playwright.sync_api import sync_playwright
    with gpu_lock(args.owner), sync_playwright() as pw:
        browser = pw.chromium.launch(channel='msedge', headless=not args.headed,
                                     args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
        page = browser.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
        errors = []
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('response', lambda r: errors.append(f'HTTP {r.status}: {r.url}') if r.status >= 400 else None)
        st = time.time()
        page.goto(f'http://127.0.0.1:{args.port}/world-explorer.html?scene={args.scene}', wait_until='domcontentloaded', timeout=60000)
        page.wait_for_function(
            """(id) => { const e = window.WorldStage3D; return !!(e && e.mounted && e.currentSceneId === id && !e.loadingScene && !e._loadingLayers
              && (e.getPendingTextureCount ? e.getPendingTextureCount() === 0 : true)
              && (e.getPendingModelCount ? e.getPendingModelCount() === 0 : true)); }""",
            arg=args.scene, timeout=150000, polling=250)
        print(f'loaded {args.scene} in {time.time() - st:.1f}s', flush=True)
        page.add_style_tag(content=CLEAN_CSS + '\n.w3d-restore-ui { display: none !important; }')
        page.evaluate("() => { const e = window.WorldStage3D; if (e.setUIHidden) e.setUIHidden(true); }")
        page.wait_for_timeout(1500)
        for i, s in enumerate(steps):
            res = None
            if s.get('js'):
                try:
                    res = page.evaluate(s['js'])
                except Exception as ex:
                    res = 'JS-ERROR: ' + str(ex)[:300]
            page.wait_for_timeout(int(float(s.get('wait', 1.5)) * 1000))
            name = f"{i:02d}_{s.get('name', 'step')}"
            clip = None
            if s.get('crop'):
                x, y, w, h = s['crop']
                clip = {'x': x, 'y': y, 'width': w, 'height': h}
            if not s.get('noshot'):
                page.screenshot(path=os.path.join(args.out, name + '.jpg'), type='jpeg', quality=90, clip=clip)
            print(json.dumps({'step': name, 'result': res}, ensure_ascii=False)[:600], flush=True)
        print(json.dumps({'errors': errors[:15]}, ensure_ascii=False)[:2000], flush=True)
        browser.close()
    srv.shutdown()


if __name__ == '__main__':
    main()
