import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SRC = resolve(__dirname, '../scene/OfficeScene.js');
const src = readFileSync(SRC, 'utf8');

describe('char_wall_merge_647 — merge batch statis struktur dinding walls.js', () => {
  it('blok merge 647 ada dan hanya menarget warna lis NAVY dinding (tanpa warna trim/pilar repaint)', () => {
    expect(src).toMatch(/Siklus 647: merge batch statis struktur dinding/);
    expect(src).toMatch(/T647=new Set\(\['#24304a','#3e4a61','#2a3446','#2b3446'\]\)/);
    // warna trim/pilar yang di-repaint malam (f4f6fa/8fa0bc) tidak di-merge
    expect(src).not.toMatch(/T647=new Set\([^)]*'#f4f6fa'/);
    expect(src).not.toMatch(/T647=new Set\([^)]*'#8fa0bc'/);
  });

  it('proteksi skip: __fm (fade kamera), __trim (repaint malam), badge/keep tersaring', () => {
    const block = src.slice(src.indexOf('Siklus 647'), src.indexOf('mergeObject3DStatic(list647'));
    for (const flag of ['__fm!==undefined', '__trim!==undefined', '__badge', '__keep', '__pendBulb']) {
      expect(block).toContain(flag);
    }
    // wall-fade collect: kandidat dinding belakang/kiri disaring via posisi
    expect(block).toContain('Math.abs(c.position.z-13.5)>=0.55');
    expect(block).toContain('Math.abs(c.position.x+17)>=0.55');
  });

  it('blok 647 ditempatkan SETELAH createWalls & sebelum blok 644 tidak diubah', () => {
    const iw = src.indexOf('createWalls');
    const i647 = src.indexOf('Siklus 647');
    const i644 = src.indexOf('Siklus 644');
    expect(iw).toBeGreaterThan(0);
    expect(i647).toBeGreaterThan(iw);   // createWalls ~1663, blok 647 ~1893
    expect(i644).toBeGreaterThan(0);
    expect(i644).toBeLessThan(i647);    // urutan merge 644 tetap sebelum 647
  });
});
