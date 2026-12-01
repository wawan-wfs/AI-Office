import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Siklus 636: merge batch statis grup terraces (deck/trim/tangga/pylon/zen)
// via mergeObject3DStatic dgn opsi keepRoots — grup memuat PointLight downlight
// yang tetap hidup & dirujuk setMode/napas, jadi root grup TIDAK dihapus.
// Material dianimasikan setMode (deck/inlay/zenBase/LED/strip) dilindungi
// skipMerge agar warna runtime tetap dikendalikan via ref asli.
const root = resolve(__dirname, '..', '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const osSrc = read('src/scene/OfficeScene.js');
const terrSrc = read('src/scene/parts/terraces.js');
const cacheSrc = read('src/scene/parts/char_geo_cache.js');

describe('char_terraces_merge_636', () => {
  it('OfficeScene mem-merge terraceGroups via mergeObject3DStatic dgn keepRoots', () => {
    expect(osSrc).toMatch(
      /if\(__terraces&&__terraces\.terraceGroups\)mergeObject3DStatic\(__terraces\.terraceGroups,office,\{keepRoots:true\}\)/,
    );
    // anti TDZ siklus 635: merge terraces SETELAH __decorObj (deklarasi __terraces di atas)
    const declIdx = osSrc.indexOf('const __decorObj=createDecor');
    const mergeIdx = osSrc.indexOf('mergeObject3DStatic(__terraces.terraceGroups');
    expect(declIdx).toBeGreaterThan(-1);
    expect(mergeIdx).toBeGreaterThan(declIdx);
  });

  it('terraceGroups diekspos & material setMode dilindungi skipMerge', () => {
    expect(terrSrc).toContain('terraceGroups');
    for (const n of ['l1Deck', 'l2Deck', 'l3Deck', 'l1Inlay', 'zenBase', 'l2Led', 'l3Led', 'vLed']) {
      expect(terrSrc).toMatch(new RegExp(n + '\\.userData\\.skipMerge = true'));
    }
    expect(terrSrc).toContain('strip.userData.skipMerge = true');
  });

  it('merger mendukung opsi keepRoots (root grup dipertahankan)', () => {
    expect(cacheSrc).toContain('keepRoots');
    expect(cacheSrc).toMatch(/if \(!keepRoots\) groups\.forEach/);
  });
});
