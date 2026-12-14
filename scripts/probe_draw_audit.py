# Audit distribusi draw call scene live (siklus 700) — CDP di Xvfb :99.
# WAJIB Xvfb :99 (old --headless tidak menjalankan rAF stabil, lihat probe_perf_live.py).
# Output: byFlag (merged/skip/plain), kandidat koalesensi lintas-builder (aman,
# non-karakter), 12 warna plain terbanyak + path contoh.
# Temuan 700: 1204 mesh merged (mayoritas per-karakter, material kulit/rambut
# unik per agen) — koalesensi lintas-karakter butuh re-bake shift = risiko besar;
# kandidat aman non-karakter hanya ~23 draw call → tidak dieksekusi.
import json, subprocess, sys, time, urllib.request
def pick_chrome():
    import glob as g, re as r
    base = __import__('os').path.expanduser("~/.cache/ms-playwright")
    cand = sorted(g.glob(base+"/chromium-*/chrome-linux*/chrome"), key=lambda p: int(r.search(r"-(\d+)/",p).group(1)) if r.search(r"-(\d+)/",p) else 0)
    return cand[-1]
CH=pick_chrome(); PORT=9472
env=dict(__import__('os').environ, DISPLAY=":99")
p=subprocess.Popen([CH,"--no-sandbox","--enable-unsafe-swiftshader","--disable-gpu",f"--remote-debugging-port={PORT}","--window-size=1366,768","--user-data-dir=/tmp/cdp-draws","about:blank"],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(3)
    import websocket
    ws=json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json",timeout=10))[0]["webSocketDebuggerUrl"]
    c=websocket.create_connection(ws,timeout=120); _id=[0]
    def cmd(m,**kw):
        _id[0]+=1; c.send(json.dumps({"id":_id[0],"method":m,"params":kw}))
        while True:
            r=json.loads(c.recv())
            if r.get("id")==_id[0]: return r.get("result",{})
    def ev(e): return cmd("Runtime.evaluate",expression=e,returnByValue=True,awaitPromise=True).get("result",{}).get("value")
    cmd("Page.enable"); cmd("Runtime.enable")
    cmd("Page.navigate",url="http://127.0.0.1:9503/?mode=office")
    for _ in range(60):
        time.sleep(1)
        if ev("!!(window.__agentData&&document.querySelector('canvas'))"): break
    time.sleep(8)
    expr = """
(() => {
  const sc = window.__scene || (window.__app&&window.__app.scene);
  if(!sc) return 'NO_SCENE';
  const groups = {};
  sc.traverse(o => {
    if(!o.isMesh && !o.isPoints && !o.isLine) return;
    let k = o.name || (o.material && (o.material.name||(o.material.map&&o.material.map.name))) || (o.geometry&&o.geometry.name) || (o.parent&&o.parent.name) || o.type;
    groups[k] = (groups[k]||0)+1;
  });
  let office=null,best=-1;
  sc.traverse(o=>{ if(o.isObject3D){let n=0;o.children.forEach(c=>{if(c.isMesh&&c.userData&&c.userData.__mergedBatch)n++;});if(n>best){best=n;office=o;}} });
  const inChar=(o)=>{let p=o;while(p&&p!==office){if(p.scale&&Math.abs(p.scale.x-2.2)<1e-6)return true;p=p.parent;}return false;};
  const okUd=(ud)=>{for(const k in ud){if(k!=='skipMerge'&&k!=='__mergedBatch'&&k!=='blob'&&!(k==='__ceil'))return false;}return true;};
  const cands=new Map();
  office.traverse(o=>{
    if(inChar(o))return;
    if(o.isMesh&&o.userData&&o.userData.__mergedBatch&&okUd(o.userData)&&o.material&&!Array.isArray(o.material)&&!o.material.transparent&&!(o.material.map)){
      const k=o.material.uuid; const e=cands.get(k)||{n:0,mat:o.material,tris:0};
      e.n++; e.tris+=(o.geometry&&o.geometry.attributes.position?o.geometry.attributes.position.count/3:0);
      cands.set(k,e); }
  });
  const mergable=[...cands.values()].filter(e=>e.n>1);
  const saveCalls=mergable.reduce((a,e)=>a+e.n-1,0);
  const topMat=mergable.map(e=>({n:e.n,tris:Math.round(e.tris),col:'#'+e.mat.color.getHexString()})).sort((a,b)=>b.n-a.n).slice(0,15);
    try{return JSON.stringify({mergableMats:mergable.length, saveCalls, topMat});}catch(e){return 'ERR:'+e.message}})()
"""
    print(ev(expr))
finally:
    p.terminate()
    try: p.wait(3)
    except Exception: p.kill()
