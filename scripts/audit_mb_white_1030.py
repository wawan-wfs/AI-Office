#!/usr/bin/env python3
"""audit_mb_white_1030.py — Siklus 1030: audit live mesh MB transparan #ffffff &
Lambert #ffffff yang belum ter-merge (kelanjutan backlog 645). Klasifikasi per
geometri/posisi/userData untuk memilih kandidat merge aman.
Pemakaian: uv run --with websocket-client python scripts/audit_mb_white_1030.py
"""
import base64, json, os, socket, struct, subprocess, sys, time, urllib.request
from urllib.parse import urlparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from probe_focus_261 import WS, __wfs_pick_chrome, PORT, APP, WS_TIMEOUT_S  # noqa

EXPR = r"""
(function(){
  function info(o){
    const g=o.geometry; let gp='';
    if(g&&g.parameters){gp=JSON.stringify(Object.entries(g.parameters).slice(0,3).map(function(e){return e[1];}));}
    const p=o.getWorldPosition(o.position.clone());
    return {gt:g&&g.type,gp:gp,pos:p.x.toFixed(1)+','+p.y.toFixed(1)+','+p.z.toFixed(1),
      flags:Object.keys(o.userData||{}).join(','),par:o.parent&&(o.parent.name||o.parent.type),
      scale:o.scale.x.toFixed(2)};
  }
  const out={mb:[],lam:[]};
  window.__scene.traverse(function(o){
    if(!o.isMesh||!o.material)return;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    const m=mats[0];
    if(!m||!m.color||'#'+m.color.getHexString()!=='#ffffff')return;
    if(o.userData&&o.userData.__mergedBatch)return;
    if(m.isMeshBasicMaterial){out.mb.push(info(o));}
    else if(m.isMeshLambertMaterial&&out.lam.length<10){out.lam.push(info(o));}
  });
  return {mbN:out.mb.length,mb:out.mb.slice(0,70),lam:out.lam};
})()
"""


def main():
    env = dict(os.environ, DISPLAY=":99")
    if subprocess.run(["xdpyinfo", "-display", ":99"], timeout=10,
                      stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode != 0:
        subprocess.Popen(["Xvfb", ":99", "-screen", "0", "1366x768x24"],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(1)
    p = subprocess.Popen([__wfs_pick_chrome(), "--no-sandbox",
                          f"--remote-debugging-port={PORT}",
                          "--enable-unsafe-swiftshader", "--window-size=1366,768",
                          "--disable-dev-shm-usage", APP],
                         env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(2)
        tabs = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list", timeout=5).read())
        wsu = [t["webSocketDebuggerUrl"] for t in tabs if t.get("type") == "page"][0]
        ws = WS(wsu)
        mid = [0]

        def ev(expr, timeout=45):
            mid[0] += 1
            ws.send({"id": mid[0], "method": "Runtime.evaluate",
                     "params": {"expression": expr, "returnByValue": True, "awaitPromise": False}})
            t0 = time.time()
            while time.time() - t0 < timeout:
                m = ws.rx(timeout=timeout)
                if m is None:
                    return {}
                if m.get("id") == mid[0]:
                    return m.get("result", {}).get("result", {})
            return {}

        t0 = time.time()
        ok = False
        while time.time() - t0 < 170:
            r = ev("(function(){return {n:(window.__agentData&&window.__agentData.length)||0, fr:window.__animFrames||0}})()", timeout=25)
            d = r.get("value", {}) or {}
            if d.get("n", 0) >= 26 and d.get("fr", 0) > 3:
                ok = True
                break
            time.sleep(3)
        if not ok:
            print("TIMEOUT menunggu scene siap")
            return 1
        time.sleep(6)
        res = ev(EXPR, timeout=45)
        v = res.get("value", {}) or {}
        print(json.dumps(v, indent=0)[:6000])
        return 0
    finally:
        p.kill()
        p.wait(timeout=10)


if __name__ == "__main__":
    sys.exit(main())
