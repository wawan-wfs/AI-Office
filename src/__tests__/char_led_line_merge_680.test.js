import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Siklus 680: merge batch ledLines deck (l2Led + l3Led + 8 LED vertikal
// pylon → 2 batch per warna material). Material SHARED via cache MB() —
// napas deckNeonBreath (495) & setMode terraces menganimasikan MATERIAL
// (bukan per-mesh) → pola 651/654: skipMerge dibersihkan RUNTIME di
// OfficeScene (flag builder 636 tak diedit), mergeMapped wajib (material
// sudah transparent saat blok dieksekusi), array ledLines di-repoint ke
// mesh hasil agar loop napas menyentuh material benar.
const root = resolve(__dirname, '..', '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const osSrc = read('src/scene/OfficeScene.js');
const terrSrc = read('src/scene/parts/terraces.js');

describe('char_led_line_merge_680', () => {
  it('OfficeScene membersihkan skipMerge ledLines lalu merge mergeMapped + repoint array', () => {
    expect(osSrc).toMatch(
      /__terraces\.ledLines\.forEach\(\(l\)=>\{ if\(l&&l\.userData\)delete l\.userData\.skipMerge; \}\);[\s\S]{0,600}?const __mergedLed=mergeObject3DStatic\(__terraces\.ledLines,office,\{keepRoots:true,mergeMapped:true\}\);[\s\S]{0,200}?__terraces\.ledLines=__mergedLed;/,
    );
  });

  it('flag skipMerge builder 636 TIDAK diedit di terraces.js', () => {
    expect(terrSrc).toContain('vLed.userData.skipMerge = true');
    expect(terrSrc).toContain('l2Led.userData.skipMerge = true');
    expect(terrSrc).toContain('l3Led.userData.skipMerge = true');
  });

  it('blok 680 berada SETELAH blok 672 (pendBulbs) — urutan merge aman', () => {
    const idx672 = osSrc.indexOf('mergeObject3DStatic(__ceilRt.pendBulbs,office');
    const idx680 = osSrc.indexOf('__terraces.ledLines.forEach((l)=>');
    expect(idx672).toBeGreaterThan(-1);
    expect(idx680).toBeGreaterThan(idx672);
  });

  it('material ledLines tetap dibangun via cache MB() shared (bukan MBc/unik)', () => {
    expect(terrSrc).toContain('MB(TERR_LED_L2) // LED neon cyan terang');
    expect(terrSrc).toContain('MB(TERR_LED_L3) // LED emerald terang');
    expect(terrSrc).toContain('MB(TERR_LED_L2));\n    vLed.position');
  });
});
