"""Cross-process GPU lock for world3d captures (one GPU browser at a time on this iGPU).

with gpu_lock('agent-A'):  ... launch browser, capture ...
Lock = directory scratchpad/gpu.lock (atomic mkdir) + owner.txt heartbeat (touched every 15 s).
A lock whose heartbeat is older than STALE_S (killed process) is taken over automatically.
"""
import contextlib
import os
import shutil
import threading
import time

LOCK_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gpu.lock')
OWNER = os.path.join(LOCK_DIR, 'owner.txt')
STALE_S = 150


def _age():
    for p in (OWNER, LOCK_DIR):
        try:
            return time.time() - os.path.getmtime(p)
        except OSError:
            continue
    return None


@contextlib.contextmanager
def gpu_lock(owner='?', poll=3.0, max_wait=5400):
    t0, said = time.time(), False
    while True:
        try:
            os.mkdir(LOCK_DIR)
            with open(OWNER, 'w', encoding='utf-8') as f:
                f.write(f'{owner} pid={os.getpid()} since={time.strftime("%H:%M:%S")}')
            break
        except FileExistsError:
            age = _age()
            if age is not None and age > STALE_S:
                tomb = LOCK_DIR + f'.stale{os.getpid()}'
                try:
                    if (_age() or 0) > STALE_S:
                        os.rename(LOCK_DIR, tomb)
                        shutil.rmtree(tomb, ignore_errors=True)
                except OSError:
                    pass
                continue
            if not said:
                try:
                    holder = open(OWNER, encoding='utf-8').read()
                except OSError:
                    holder = '?'
                print(f'[gpu-lock] waiting; held by: {holder}', flush=True)
                said = True
            if time.time() - t0 > max_wait:
                raise RuntimeError('gpu lock wait timeout')
            time.sleep(poll)
    print(f'[gpu-lock] acquired after {time.time() - t0:.0f}s', flush=True)
    stop = threading.Event()

    def beat():
        while not stop.wait(15):
            try:
                os.utime(OWNER)
            except OSError:
                pass

    threading.Thread(target=beat, daemon=True).start()
    try:
        yield
    finally:
        stop.set()
        shutil.rmtree(LOCK_DIR, ignore_errors=True)
