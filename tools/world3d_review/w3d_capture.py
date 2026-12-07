"""Sequential world3d capture (one GPU browser) with optional git-HEAD baseline serving.

python w3d_capture.py --out DIR --scenes town,study [--base] [--variants town:night:clear,...]
  --base       serve git HEAD versions of the P0-changed engine files (before/after comparison)
  --variants   extra shots: scene:time:weather (time/weather may be '-' to keep default)
"""
import argparse
import json
import os
import subprocess
import sys
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gpulock import gpu_lock  # noqa: E402

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
CHANGED = [
    'js/world3d/world-engine.js',
    'js/world3d/world-atmosphere.js',
    'js/world3d/world-player.js',
    'js/world3d/world-helpers.js',
]

MIME = {
    '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
    '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary',
    '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2', '.hdr': 'application/octet-stream',
}

CLEAN_CSS = """
#w3d-boot-veil, .w3d-banner, .w3d-toast, .w3d-notify, [data-w3d="banner"], .w3d-restore-ui { display: none !important; }
"""


class BigBacklogServer(ThreadingHTTPServer):
    request_queue_size = 512
    daemon_threads = True


def make_handler(overrides):
    class H(SimpleHTTPRequestHandler):
        extensions_map = dict(SimpleHTTPRequestHandler.extensions_map, **MIME)

        def log_message(self, *a):
            pass

        def do_GET(self):
            path = self.path.split('?', 1)[0].lstrip('/')
            if path in overrides:
                body = overrides[path]
                self.send_response(200)
                self.send_header('Content-Type', 'text/javascript; charset=utf-8')
                self.send_header('Content-Length', str(len(body)))
                self.send_header('Cache-Control', 'no-store')
                self.end_headers()
                self.wfile.write(body)
                return
            return super().do_GET()

    return partial(H, directory=REPO)


def git_head(path):
    return subprocess.check_output(['git', '-C', REPO, 'show', f'HEAD:{path}'])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--port', type=int, default=8765)
    ap.add_argument('--out', required=True)
    ap.add_argument('--scenes', default='')
    ap.add_argument('--variants', default='')
    ap.add_argument('--base', action='store_true')
    ap.add_argument('--headed', action='store_true')
    ap.add_argument('--overview', action='store_true')
    ap.add_argument('--settle', type=float, default=2.5)
    ap.add_argument('--deadline', type=float, default=1500)
    ap.add_argument('--owner', default='capture')
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True)
    overrides = {}
    if args.base:
        for p in CHANGED:
            overrides[p] = git_head(p)
    srv = BigBacklogServer(('127.0.0.1', args.port), make_handler(overrides))
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    jobs = []
    for s in [x for x in args.scenes.split(',') if x]:
        jobs.append((s, None, None))
    for v in [x for x in args.variants.split(',') if x]:
        sc, t, w = (v.split(':') + ['-', '-'])[:3]
        jobs.append((sc, None if t == '-' else t, None if w == '-' else w))

    from playwright.sync_api import sync_playwright
    t0 = time.time()
    report = []
    with gpu_lock(args.owner), sync_playwright() as pw:
        t0 = time.time()
        browser = pw.chromium.launch(
            channel='msedge',
            headless=not args.headed,
            args=['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'],
        )
        ctx = browser.new_context(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
        for (scene, tkey, wkey) in jobs:
            if time.time() - t0 > args.deadline:
                report.append({'scene': scene, 'status': 'skipped-deadline'})
                continue
            page = ctx.new_page()
            errors = []
            page.on('pageerror', lambda e, errors=errors: errors.append('pageerror: ' + str(e)))
            page.on('console', lambda m, errors=errors: errors.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
            page.on('response', lambda r, errors=errors: errors.append(f'HTTP {r.status}: {r.url}') if r.status >= 400 else None)
            tag = scene + ('' if not tkey and not wkey else f'__{tkey or "def"}_{wkey or "def"}')
            st = time.time()
            try:
                page.goto(f'http://127.0.0.1:{args.port}/world-explorer.html?scene={scene}', wait_until='domcontentloaded', timeout=60000)
                page.wait_for_function(
                    """(id) => { const e = window.WorldStage3D; return !!(e && e.mounted && e.currentSceneId === id && !e.loadingScene && !e._loadingLayers
                      && (e.getPendingTextureCount ? e.getPendingTextureCount() === 0 : true)
                      && (e.getPendingModelCount ? e.getPendingModelCount() === 0 : true)); }""",
                    arg=scene, timeout=150000, polling=250)
                load_s = time.time() - st
                info = page.evaluate("""() => { const e = window.WorldStage3D; const gl = e.renderer.getContext();
                    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
                    return { renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
                             software: !!e.isSoftware, composer: !!e.composer,
                             samples: e.composer ? e.composer.renderTarget1.samples : null,
                             depthTex: !!(e.composer && e.composer.renderTarget1.depthTexture) }; }""")
                if tkey or wkey:
                    page.evaluate("""([t, w]) => { const e = window.WorldStage3D; e.userOverrodeEnv = true;
                        if (t) e.atmosphere.setTime(t); if (w) e.atmosphere.setWeather(w);
                        if (e._syncControlStates) e._syncControlStates(); }""", [tkey, wkey])
                page.add_style_tag(content=CLEAN_CSS)
                page.evaluate("() => { const e = window.WorldStage3D; if (e.setUIHidden) e.setUIHidden(true); }")
                page.wait_for_timeout(int(args.settle * 1000))
                page.screenshot(path=os.path.join(args.out, f'{tag}__a_default.jpg'), type='jpeg', quality=90)
                if args.overview and not (tkey or wkey):
                    page.evaluate("() => window.WorldStage3D.setCameraZoom(1.85, { pitchDeg: 38, snap: true })")
                    page.wait_for_timeout(1200)
                    page.screenshot(path=os.path.join(args.out, f'{tag}__b_overview.jpg'), type='jpeg', quality=90)
                report.append({'scene': tag, 'status': 'ok', 'load_s': round(load_s, 1), 'info': info,
                               'errors': [e for e in errors if 'favicon' not in e][:12]})
            except Exception as ex:
                report.append({'scene': tag, 'status': 'fail', 'error': str(ex)[:300], 'errors': errors[:12]})
            finally:
                try:
                    page.close()
                except Exception:
                    pass
            print(json.dumps(report[-1], ensure_ascii=False), flush=True)
        browser.close()
    srv.shutdown()
    with open(os.path.join(args.out, 'report.json'), 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
