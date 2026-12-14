#!/usr/bin/env python3
"""Probe performa render live (FPS/pixelRatio/shadow/call GPU) — CDP headless.

Siklus 699: audit performa adaptif (perfStep/perfChip). Pelajaran penting:
`--headless` (old headless) TIDAK menjalankan rAF stabil — frame berhenti,
perf.fps mentok 0, sampling tak pernah valid. Gunakan Chrome berjalan di
Xvfb :99 (vis 'visible', rAF jalan) — sama seperti shot_cdp.py.

Output JSON: {fps, frames, perf:{fps, pr, shadow, down, stale, render}}.
Port bisa via argv[1] (default 9461). Ukuran jendela 1366x768.
"""
import json
import subprocess
import sys
import time
import urllib.request

CHROME = None


def pick_chrome():
    import glob as _g
    import os as _o
    import re as _re

    def _rev(p):
        m = _re.search(r"-(\d+)/", p)
        return int(m.group(1)) if m else 0
    base = _o.path.expanduser("~/.cache/ms-playwright")
    cand = sorted(_g.glob(base + "/chromium-*/chrome-linux*/chrome"), key=_rev)
    return cand[-1] if cand else ""


CHROME = CHROME or pick_chrome()
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 9461

env = dict(__import__("os").environ, DISPLAY=":99")
p = subprocess.Popen(
    [CHROME, "--no-sandbox", "--enable-unsafe-swiftshader",
     "--disable-gpu", f"--remote-debugging-port={PORT}",
     "--window-size=1366,768", "--user-data-dir=/tmp/cdp-prof-perfprobe",
     "about:blank"],
    env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    time.sleep(3)
    import websocket  # noqa: dijalankan via uv --with websocket-client
    ws = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json", timeout=10))[0][
        "webSocketDebuggerUrl"]
    c = websocket.create_connection(ws, timeout=180)
    _id = [0]

    def cmd(m, **kw):
        _id[0] += 1
        c.send(json.dumps({"id": _id[0], "method": m, "params": kw}))
        while True:
            r = json.loads(c.recv())
            if r.get("id") == _id[0]:
                return r.get("result", {})

    def ev(expr):
        r = cmd("Runtime.evaluate", expression=expr,
                returnByValue=True, awaitPromise=True)
        return r.get("result", {}).get("value")

    cmd("Page.enable")
    cmd("Runtime.enable")
    cmd("Page.navigate", url="http://127.0.0.1:9503/?mode=office")
    for _ in range(60):
        time.sleep(1)
        if ev("!!(window.__agentData&&document.querySelector('canvas'))"):
            break
    print("ready", ev("!!window.__agentData"),
          "vis", ev("document.visibilityState"))
    # 4 sampel x 10 dtk: perfStep sampling 2 dtk → angka stabil di sampel ke-2+
    for i in range(4):
        time.sleep(10)
        print(i, ev(
            "JSON.stringify({fps:window.__fps, frames:window.__animFrames,"
            " perf:window.__perf&&{fps:Math.round(window.__perf.fps*10)/10,"
            " pr:window.__perf.pixelRatio, shadow:window.__perf.shadowLevel,"
            " down:window.__perf.downgraded, stale:window.__perf.stale,"
            " render:window.__perf.render}})"))
finally:
    p.terminate()
    try:
        p.wait(3)
    except Exception:
        p.kill()
