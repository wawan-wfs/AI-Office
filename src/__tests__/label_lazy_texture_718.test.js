// Siklus 718: tekstur label dibuat LAZY per mode (full/short).
// Dulu makeLabel() mengalokasikan 2 CanvasTexture per agen (full+short) walau
// hanya satu mode aktif tiap waktu — mode 'full' sering tak pernah dipakai
// (VRAM sampah, 26 agen ≈ 26 tekstur full menganggur). Kini painter menggambar
// kanvas saat dibuat tapi tekstur GPU baru dialokasi saat mode benar-benar
// dipakai (ensure()/getter tex), dan repaint tetap reuse tekstur yang sama.

import { describe, expect, test } from 'vitest';
import { readFileSync } from 'fs';

describe('siklus 718 — lazy tekstur label per mode', () => {
  const src = readFileSync(new URL('../scene/OfficeScene.js', import.meta.url), 'utf8');

  test('painter mode lazy: tekstur dibuat via ensure, bukan saat paint()', () => {
    // Blok paint siklus 718: slot=null + ensure() yang memanggil mk sekali.
    expect(src).toMatch(/const paint=\(fullMode\)=>\{/);
    expect(src).toMatch(/let slot=null;/);
    expect(src).toMatch(/const ensure=\(\)=>\{\s*if\(slot\)return slot;/);
    // getter tex/as delegasi ke ensure — akses properti = alokasi lazy
    expect(src).toMatch(/get tex\(\)\{return ensure\(\)\.tex;\}/);
    expect(src).toMatch(/get as\(\)\{return ensure\(\)\.as;\}/);
  });

  test('mode awal short di-ensure eksplisit (tekstur siap utk sprite)', () => {
    expect(src).toMatch(/short\.ensure\(\);/);
  });

  test('repaint reuse tekstur slot (needsUpdate, tanpa CanvasTexture baru)', () => {
    const repaint = src.match(/const repaint=\(ad\)=>\{[\s\S]*?\};/)[0];
    expect(repaint).toContain('slot.tex.needsUpdate=true');
    expect(repaint).not.toContain('new THREE.CanvasTexture');
  });

  test('CanvasTexture label hanya dialokasi satu kali di dalam mk()', () => {
    const mkBody = src.slice(src.indexOf('function makeLabel'), src.indexOf('function sizeLabels'));
    const n = (mkBody.match(/new THREE\.CanvasTexture/g) || []).length;
    expect(n).toBe(1);
  });

  test('simulasi perilaku painter lazy — tekstur full tak dialokasi bila tak dipakai', () => {
    let texAlloc = 0;
    class FakeTex { constructor() { texAlloc++; this.needsUpdate = false; } }
    const paint = (fullMode, makeSlot) => {
      const spec = { W: fullMode ? 260 : 120, H: fullMode ? 64 : 40 };
      let slot = null;
      const ensure = () => (slot ? slot : (slot = makeSlot(spec)));
      return {
        ensure,
        get tex() { return ensure().tex; },
        get as() { return ensure().as; },
        repaint: (ad) => { ensure(); slot.tex.needsUpdate = true; return true; },
      };
    };
    const mkSlot = (spec) => ({ tex: new FakeTex(), as: spec.W / spec.H });
    const full = paint(true, mkSlot);
    const short = paint(false, mkSlot);
    short.ensure();
    expect(texAlloc).toBe(1); // hanya mode aktif yang dialokasi
    expect(full.tex).toBeDefined();
    expect(texAlloc).toBe(2); // akses full.tex → alokasi lazy tepat 1
    const before = texAlloc;
    expect(full.repaint({ live: true })).toBe(true);
    expect(texAlloc).toBe(before); // repaint tanpa alokasi baru
    expect(full.tex.needsUpdate).toBe(true);
  });
});
