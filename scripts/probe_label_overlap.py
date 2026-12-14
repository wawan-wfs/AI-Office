#!/usr/bin/env python3
"""Probe overlap label agen — CDP headless, port agen config-driven.

Siklus 698: verifikasi kuantitatif efek AGENT_DX_LIMIT 16→22 (siklus 697).
Proyeksi label (getWorldPosition) via __camCam + updateMatrixWorld, kolisi
box 73×22px antar 26 label. Ukur: jumlah pasangan overlap & daftar pasangan.

Catatan: perlu run TOAST_LEADER/label relayout stabil — tunggu hingga
__agentData ready + 3 tick ekstra.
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
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 9459

p = subprocess.Popen(
    [CHROME, "--headless", "--no-sandbox", "--enable-unsafe-swiftshader",
     f"--remote-debugging-port={PORT}", "--window-size=1366,768",
     "--user-data-dir=/tmp/cdp-prof-lbloverlap", "about:blank"],
    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    time.sleep(3)
    import websocket  # noqa: non-stdlib, dijalankan via uv --with websocket-client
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
    cmd("Runtime.enable")
    cmd("Page.navigate", url="http://127.0.0.1:9503/?mode=office")
    for _ in range(60):
        time.sleep(1)
        if ev("!!(window.__agentData&&document.querySelector('canvas'))"):
            break
    time.sleep(3)  # beri waktu relayout label stabil

    JS = r"""
(()=>{
 const ag=window.__agentData;
 const cam=window.__camCam;
 if(!cam||!cam.isCamera) return "NOCAM";
 cam.updateMatrixWorld();
 const v=new THREE.Vector3();
 const W=1366,H=768,BW=73,BH=22;
 const boxes=[];
 for(const a of ag){
   if(!a.agent||!a.label) continue;
   const wp=a.label.getWorldPosition(v);
   const pr=wp.clone().project(cam);
   if(pr.z>1||pr.z<-1||!isFinite(pr.x)) continue;
   const x=(pr.x*0.5+0.5)*W, y=(-pr.y*0.5+0.5)*H;
   boxes.push({n:a.agent.name,x,y});
 }
 let ov=0,pairs=[];
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
   const a=boxes[i],b=boxes[j];
   if(Math.abs(a.x-b.x)<BW&&Math.abs(a.y-b.y)<BH){ov++;pairs.push(a.n+'/'+b.n);}
 }
 return JSON.stringify({n:boxes.length,ov,top:pairs.slice(0,8)});
})()
"""
    print(ev(JS))
finally:
    p.terminate()
    try:
        p.wait(3)
    except Exception:
        p.kill()
