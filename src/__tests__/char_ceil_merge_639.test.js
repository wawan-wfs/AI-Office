import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Siklus 639: merge batch statis plafon — panel recessed (__ceilPanels),
// duct/vent (__ceilObjs), balok rangka (__ceilObjsSafe) digabung via
// mergeObject3DStatic; mesh hasil diberi __ceilHide (flag hide kamera) &
// __ceil (paintCeilNight/neon tetap mewarnai panel).
const root = resolve(__dirname, '..', '..');
const osSrc = readFileSync(resolve(root, 'src/scene/OfficeScene.js'), 'utf8');
const cacheSrc = readFileSync(resolve(root, 'src/scene/parts/char_geo_cache.js'), 'utf8');

describe('char_ceil_merge_639', () => {
  it('OfficeScene memanggil merge utk 3 grup plafon', () => {
    expect(osSrc).toMatch(/mergeObject3DStatic\(\[\.\.\.__ceilPanels,\.\.\.__ceilObjs,\.\.\.__ceilObjsSafe\],office\)/);
  });

  it('merger mengembalikan daftar mesh hasil (return mergedOut)', () => {
    expect(cacheSrc).toMatch(/return mergedOut;/);
  });

  it('mesh hasil diberi flag __ceilHide + __ceil utk panel', () => {
    expect(osSrc).toMatch(/__ceilHide=true/);
    expect(osSrc).toMatch(/CEIL_PANEL_DAY\)m\.userData\.__ceil=/);
  });

  it('hook e2e __ceilHideCount terpasang', () => {
    expect(osSrc).toMatch(/window\.__ceilHideCount=__mergedCeil\.length/);
  });
});
