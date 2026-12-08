#!/usr/bin/env python3
"""Siklus 1031: verifikasi robot reception nexus di CDP live.
Luncurkan chrome headless sendiri (port 9461) seperti e2e_err_probe, cek subtree nxChar."""
import json, os, sys, socket, base64, subprocess, time, urllib.request

class WS:
    def __init__(self, url):
        import urllib.parse as up
        pr = up.urlparse(url)
        s = socket.create_connection((pr.hostname, pr.port), timeout=20)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (f"GET {pr.path}?{pr.query} HTTP/1.1\r\nHost: {pr.hostname}:{pr.port}\r\n"
               f"Upgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\n"
               "Sec-WebSocket-Version: 13\r\n\r\n")
        s.send(req.encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += s.recv(1024)
        self.sock = s
        s.settimeout(60)
    def send(self, txt):
        import struct
        d = txt.encode(); n = len(d)
        mask = os.urandom(4)
        hdr = b"\x81"
        if n < 126: hdr += bytes([0x80 | n])
        elif n < 65536: hdr += bytes([0x80 | 126]) + struct.pack(">H", n)
        else: hdr += bytes([0x80 | 127]) + struct.pack(">Q", n)
        self.sock.sendall(hdr + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(d)))
    def recv_text(self):
        import struct
        h = self._rx(2)
        n = h[1] & 0x7F
        if n == 126: n = struct.unpack(">H", self._rx(2))[0]
        elif n == 127: n = struct.unpack(">Q", self._rx(8))[0]
        return self._rx(n).decode("utf-8", "replace")
    def _rx(self, n):
        out = b""
        while len(out) < n:
            c = self.sock.recv(n - len(out))
            if not c: raise ConnectionError("ws closed")
            out += c
        return out

PORT = 9461
URL = "http://127.0.0.1:9503/app/?mode=office"

def pick_chrome():
    import glob, re
    base = os.path.expanduser("~/.cache/ms-playwright")
    cand = sorted(glob.glob(base + "/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell"),
                  key=lambda p: int(re.search(r"-(\d+)/", p).group(1)) if re.search(r"-(\d+)/", p) else 0)
    if not cand:
        cand = sorted(glob.glob(base + "/chromium-*/chrome-linux*/chrome"),
                      key=lambda p: int(re.search(r"-(\d+)/", p).group(1)) if re.search(r"-(\d+)/", p) else 0)
    return cand[-1] if cand else ""

def x99_alive():
    return subprocess.run(["xdpyinfo", "-display", ":99"], timeout=10,
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0

chrome = pick_chrome()
assert chrome, "chrome tidak ditemukan"
env = dict(os.environ, DISPLAY=":99")
if not x99_alive():
    subprocess.Popen(["Xvfb", ":99", "-screen", "0", "1366x768x24"],
                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
p = subprocess.Popen([chrome, "--no-sandbox", f"--remote-debugging-port={PORT}",
                      "--enable-unsafe-swiftshader", "--window-size=1366,768",
                      "--disable-dev-shm-usage", URL],
                     env=env, stdout=open("/tmp/nexus_chrome.log", "w"), stderr=subprocess.STDOUT)
time.sleep(25)  # scene init
tabs = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list", timeout=5).read())
pages = [t for t in tabs if t.get("type") == "page" and "127.0.0.1:9503" in t.get("url", "")]
ws = WS((pages or [t for t in tabs if t.get("type") == "page"])[0]["webSocketDebuggerUrl"])
mid = [0]
def cmd(method, **params):
    mid[0] += 1
    ws.send(json.dumps({"id": mid[0], "method": method, "params": params}))
    while True:
        try:
            r = json.loads(ws.recv_text())
        except (socket.timeout, ConnectionError):
            return None
        if r.get("id") == mid[0]:
            return r

cmd("Runtime.enable"); cmd("Page.enable")
r = cmd("Runtime.evaluate", expression="""(() => {
  const out = {};
  try {
    const scene = window.__scene;
    out.hasScene = !!scene;
    out.nexusInData = !!(window.__agentData && window.__agentData.find
      && window.__agentData.find(a => a && a.isNexus));
    if (!scene) return JSON.stringify(out);
    let found = null;
    scene.traverse(o => { if (o.userData && o.userData.skipSubtree) { if(!found) found=o; } });
    if (found) {
      let meshes = 0, vis = 0, invis = 0;
      found.traverse(o => { if (o.isMesh) { meshes++; o.visible ? vis++ : invis++; } });
      found.updateMatrixWorld();
      const e = found.matrixWorld.elements;
      out.group = { name: found.name, type: found.type, visible: found.visible,
        pos: [found.position.x.toFixed(2), found.position.y.toFixed(2), found.position.z.toFixed(2)],
        world: [e[12].toFixed(2), e[13].toFixed(2), e[14].toFixed(2)],
        meshes: meshes, vis: vis, invis: invis };
    } else out.found = false;
  } catch (e) { out.err = String(e); }
  return JSON.stringify(out);
})()""", returnByValue=True)
print((r or {}).get("result", {}).get("result", {}).get("value", r))
