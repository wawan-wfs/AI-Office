import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Siklus 651: merge batch LED strip statis (stepStrips tangga & edges rak
// server) — material SHARED via cache MB(), animasi (deckNeonBreath /
// rackEdgeBreath / setMode) bekerja pada material → mesh hasil merge tetap
// bernapas. skipMerge 631/636 dibersihkan RUNTIME di OfficeScene (flag builder
// asli tidak diedit — guard lama tetap hijau), refs array di-repoint ke mesh
// hasil agar loop napas menyentuh material benar.
const root = resolve(__dirname, '..', '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const osSrc = read('src/scene/OfficeScene.js');
const terrSrc = read('src/scene/parts/terraces.js');
const srSrc = read('src/scene/parts/serverroom.js');
const cacheSrc = read('src/scene/parts/char_geo_cache.js');

describe('char_led_strip_merge_651', () => {
  it('OfficeScene membersihkan skipMerge lalu merge stepStrips & edges dgn keepRoots + repoint refs', () => {
    // siklus 654: opsi mergeMapped wajib (material shared sudah transparent saat
    // blok dieksekusi) — regex menerima kedua bentuk, guard 654 mengunci opsinya.
    expect(osSrc).toMatch(
      /__terraces\.stepStrips\.forEach\(\(s\)=>\{ if\(s&&s\.userData\)delete s\.userData\.skipMerge; \}\);[\s\S]{0,900}?mergeObject3DStatic\(__terraces\.stepStrips,office,\{keepRoots:true(?:,mergeMapped:true)?\}\)/,
    );
    expect(osSrc).toMatch(
      /__server\.edges\.forEach\(\(e\)=>\{ if\(e&&e\.userData\)delete e\.userData\.skipMerge; \}\);[\s\S]{0,400}?__server\.edges=mergeObject3DStatic\(__server\.edges,office,\{keepRoots:true(?:,mergeMapped:true)?\}\)/,
    );
  });

  it('flag skipMerge builder asli (631/636) TIDAK diedit di source parts', () => {
    expect(terrSrc).toContain('strip.userData.skipMerge = true');
    expect(srSrc).toContain('edge.userData.skipMerge = true');
  });

  it('blok 651 berada SETELAH blok blob 649 (merge terakhir, tidak bentrok filter)', () => {
    const blobIdx = osSrc.indexOf('mergeObject3DStatic(list649,office');
    const stripIdx = osSrc.indexOf('__terraces.stepStrips.forEach((s)');
    expect(blobIdx).toBeGreaterThan(-1);
    expect(stripIdx).toBeGreaterThan(blobIdx);
  });

  it('merger tetap menyaring material transparan & ber-map tanpa opsi mergeMapped', () => {
    expect(cacheSrc).toMatch(/\(m\.transparent && !\(opts && opts\.mergeMapped\)\)/);
    expect(cacheSrc).toMatch(/\(m\.map && !\(opts && opts\.mergeMapped\)\)/);
  });
});
