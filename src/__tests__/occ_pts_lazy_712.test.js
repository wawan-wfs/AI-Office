// Siklus 712: guard — hook diagnostik window.__occPts harus LAZY (getter),
// bukan snapshot pts.map() yang dievaluasi tiap tick relayout (≈15×/dtk).
// Regresi: jika kembali ke assignment langsung, alokasi array + ~15×toFixed
// per label per tick muncul lagi tanpa manfaat (tak pernah dibaca produksi).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'scene', 'OfficeScene.js'), 'utf8');

describe('occ pts lazy hook (siklus 712)', () => {
  it('window.__occPts didefinisikan via getter (lazy), bukan assignment pts.map langsung', () => {
    expect(src).toMatch(/Object\.defineProperty\(window,\s*['"]__occPts['"],\s*\{[^}]*get:\s*\(\)\s*=>\s*pts\.map/);
    expect(src).not.toMatch(/window\.__occPts\s*=\s*pts\.map/);
  });

  it('getter di-reset tiap tick (delete sebelum defineProperty) agar snapshot tetap per-tick saat dibaca', () => {
    const m = src.match(/delete window\.__occPts;\s*Object\.defineProperty\(window,\s*['"]__occPts['"]/);
    expect(m).toBeTruthy();
  });

  it('paritas data: field snapshot sama dgn versi eager lama (zone/bub/name/x/y/occ)', () => {
    const g = src.match(/get:\s*\(\)\s*=>\s*pts\.map\(([\s\S]*?)\}\)\)\);/);
    expect(g).toBeTruthy();
    for (const f of ['zone', 'bub', 'name', 'x', 'y', 'dx', 'dy', 'sw', 'sh', 'zw', 'zh', 'dist', 'occ']) {
      expect(g[1]).toContain(f + ':');
    }
  });
});
