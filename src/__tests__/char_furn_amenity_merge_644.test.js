// Siklus 644 — guard merge batch statis furnitur amenity (furniture.js) +
// trinket meja + trofi helm: daftar eksplisit warna (T644) di OfficeScene,
// SETELAH blok 643 (furniture dibuat sebelum blok ini → TDZ aman).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..', '..');
const src = readFileSync(join(root, 'src', 'scene', 'OfficeScene.js'), 'utf8');

describe('char_furn_amenity_merge_644', () => {
  it('blok 644 ada dan memakai mergeObject3DStatic dgn daftar warna eksplisit', () => {
    expect(src).toMatch(/Siklus 644: merge batch statis grup furnitur/);
    expect(src).toMatch(/const T644=new Set\(\['#cfd8dc'[\s\S]*?mergeObject3DStatic\(list644,office\)/);
  });

  it('blok 644 ditempatkan SETELAH blok 643 (urutan anti-TDZ furniture)', () => {
    const i643 = src.indexOf('mergeObject3DStatic(list643,office)');
    const i644 = src.indexOf('mergeObject3DStatic(list644,office)');
    expect(i643).toBeGreaterThan(-1);
    expect(i644).toBeGreaterThan(i643);
    // furniture dibuat sebelum blok 644
    const iFurn = src.indexOf('createFurniture({THREE,office,M,MB,rng})');
    expect(iFurn).toBeGreaterThan(-1);
    expect(iFurn).toBeLessThan(i644);
  });

  it('mesh beranimasi/status terekspose di-skip dari filter 644', () => {
    // headphone (__hpBasis), trofi (__trophy), ceiling (__ceil), bohlam (__pendBulb),
    // merge lama (__mergedBatch), trim/utama (__trim/__fm) tak boleh ikut merge.
    // urutan flag di filter (mergedBatch dulu, hpBasis/trofi di baris berikut)
    expect(src).toMatch(/T644[\s\S]*?__mergedBatch[\s\S]*?__hpBasis!==undefined[\s\S]*?__trophy/);
    expect(src).toMatch(/__hpBasis!==undefined/);
    expect(src).toMatch(/__trophy/);
    expect(src).toMatch(/__mergedBatch/);
    expect(src).toMatch(/__fm!==undefined/);
    expect(src).toMatch(/__trim!==undefined/);
    expect(src).toMatch(/__keep/);
  });
});
