#!/usr/bin/env python3
"""Siklus 717 — probe gate label-relayout Siklus 716 (CDP Xvfb :99).

Ukur biaya nyata pass relayout: jumlah evaluasi penuh vs skip via signature
(window.__labelRelayoutSkips / __labelRelayoutRuns di-instrument di
OfficeScene.js animate()). Sampling dua fase:
  - fase A (aktif): agen berjalan (state walking_*) → pass harus JALAN.
  - fase B (idle): semua agen duduk, kamera diam → pass harus SKIP.
Tujuan: bukti terukur bahwa gate menghemat pass tanpa merusak layout
(overlap pasangan label tetap terkendali).
"""
import json
import subprocess
import sys
import time
import urllib.request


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


PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 9471
p = subprocess.Popen(
    [pick_chrome(),
     f"--remote-debugging-port={PORT}", "--no-sandbox",
     "--enable-unsafe-swiftshader", "--window-size=1366,768",
     "--user-data-dir=/tmp/cdp-prof-lblgate5", "about:blank"],
    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    time.sleep(3)
    import websocket  # noqa: dijalankan via uv --with websocket-client
    ws = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json", timeout=10))[0][
        "webSocketDebuggerUrl"]
    c = websocket.create_connection(ws, timeout=120)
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
        res = r.get("result", {})
        return res.get("value", res)

    cmd("Page.enable")
    cmd("Page.navigate", url="http://127.0.0.1:9503/?mode=office")
    for _ in range(60):
        time.sleep(1)
        if ev("!!(window.__agentData&&document.querySelector('canvas'))"):
            break
    time.sleep(3)

    JS_COUNTERS = ("JSON.stringify({runs:window.__labelRelayoutRuns||-1,"
                   "skips:window.__labelRelayoutSkips||-1,"
                   "walk:window.__agentData.filter(a=>a.state&&a.state.indexOf('walking')===0).length})")
    JS_OVERLAP = r"""
(()=>{const ag=window.__agentData;const cam=window.__camCam;if(!cam)return "NOCAM";
 cam.updateMatrixWorld();const v=new THREE.Vector3();const W=1366,H=768;
 const boxes=[];for(const a of ag){if(!a.agent||!a.label)continue;
  const wp=a.label.getWorldPosition(v);const pr=wp.clone().project(cam);
  if(pr.z>1||pr.z<-1||!isFinite(pr.x))continue;
  boxes.push({x:(pr.x*0.5+0.5)*W,y:(-pr.y*0.5+0.5)*H});}
 let ov=0;for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
  if(Math.abs(boxes[i].x-boxes[j].x)<73&&Math.abs(boxes[i].y-boxes[j].y)<22)ov++;}
 return JSON.stringify({n:boxes.length,ov});})()"""

    # Fase A: paksa agen berjalan (break → semua keluar meja)
    print("faseA_setup:", ev(
        "String(window.__wfsSceneControls&&window.__wfsSceneControls.teamAction('break'))"))
    time.sleep(8)  # walker bergerak → pass jalan terus
    print("faseA:", ev(JS_COUNTERS), "overlap:", ev(JS_OVERLAP))

    # Fase B: kembali duduk (work) → kamera diam, agen diam
    ev("window.__wfsSceneControls&&window.__wfsSceneControls.teamAction('work')")
    # matikan auto-rotate agar kamera diam
    ev("window.__wfsSceneControls&&window.__wfsSceneControls.setAutoRotate(false)")
    time.sleep(12)  # cukup lama utk label stabil lalu idle
    print("faseB:", ev(JS_COUNTERS), "overlap:", ev(JS_OVERLAP))
    time.sleep(10)
    print("faseB2:", ev(JS_COUNTERS), "overlap:", ev(JS_OVERLAP))
finally:
    p.terminate()
    try:
        p.wait(3)
    except Exception:
        p.kill()
