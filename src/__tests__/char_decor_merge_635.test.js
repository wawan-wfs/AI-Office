import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Siklus 635: akar TDZ siklus 634 DITEMUKAN — blok merge lama dieksekusi
// SEBELUM `const __decorObj` diinisialisasi (deklarasi ada di bawah blok),
// sehingga build produksi minified crash "Cannot access 'gn' before initialization".
// Perbaikan: merge reception+pots dipindah SETELAH inisialisasi __decorObj,
// dengan proteksi animasi: nexusChar/nxLabel skipSubtree, daun tanaman skipMerge.
// Guard ini memastikan urutan aman itu tetap terjaga.
const root = resolve(__dirname, '..', '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const osSrc = read('src/scene/OfficeScene.js');
const rcSrc = read('src/scene/parts/reception.js');
const decorSrc = read('src/scene/parts/decor.js');
const cacheSrc = read('src/scene/parts/char_geo_cache.js');

describe('char_decor_merge_635', () => {
  it('merge reception/pots berada SETELAH inisialisasi __decorObj (anti TDZ)', () => {
    const declIdx = osSrc.indexOf('const __decorObj=createDecor');
    const mergeIdx = osSrc.indexOf('mergeObject3DStatic([__rc.reception],office,{keepRoots:true})');
    expect(declIdx).toBeGreaterThan(-1);
    expect(mergeIdx).toBeGreaterThan(declIdx);
    expect(osSrc).toContain('mergeObject3DStatic(__decorObj.pots,office)');
  });

  it('subtree beranimasi dilindungi skipSubtree / skipMerge', () => {
    expect(rcSrc).toContain('nexusChar.userData.skipSubtree = true');
    expect(rcSrc).toContain('nxLabel.userData.skipSubtree = true');
    expect(decorSrc).toContain('lf.userData.skipMerge = true');
    expect(cacheSrc).toContain('skipSubtree');
  });
});
