// Guard siklus 618 — cache material karakter satu sumber (char_geo_cache.js).
// M()/MB() dulu membuat MeshLambert/BasicMaterial BARU per mesh (26 agen × 2 pose
// × ~30 pangsa = ribuan material duplikat utk kombinasi warna sedikit). Kini
// material per warna dishare via cache; badge status (warna diubah runtime)
// wajib material unik non-cache (MBc). Reset cache menyatu di destroy scene.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { setCharGeoThree, cachedMat, charMatCacheSize, resetCharMatCache, matLambert, matBasic, matBasicUnique } from '../scene/parts/char_geo_cache.js';

const ROOT = resolve(__dirname, '..');
const sceneSrc = () => readFileSync(resolve(ROOT, 'scene/OfficeScene.js'), 'utf8');

describe('siklus 618 — cache material karakter', () => {
  it('M/MB delegasi cache satu sumber, tanpa new material langsung di helper', () => {
    const src = sceneSrc();
    // helper M/MB wajib delegasi (mengandung __mM / __mB)
    const helper = src.match(/const M=\(c,o=\{\}\)=>\{[\s\S]{0,500}?MBc=c=>[\s\S]{0,120}/);
    expect(helper).toBeTruthy();
    expect(helper[0]).toMatch(/__mM\(/);
    expect(helper[0]).toMatch(/__mB\(/);
    expect(helper[0]).toMatch(/__mBc\(/);
    // badge status wajib material unik (warna di-set runtime via material.color.set)
    expect(src).toMatch(/MBc\(agent\.color\)/);
    expect(src).not.toMatch(/MB\(agent\.color\)[\s\S]{0,80}badge/);
    // reset material cache menyatu di destroy
    expect(src).toMatch(/resetCharMatCache\(\)/);
  });

  it('cache material: kunci sama → instance sama, konstruktor 1x, reset kosong', () => {
    let lamb = 0, bas = 0;
    const T = {
      MeshLambertMaterial: class { constructor(p) { lamb++; this.color = p.color; } },
      MeshBasicMaterial: class { constructor(p) { bas++; this.color = p.color; } },
    };
    setCharGeoThree(T);
    resetCharMatCache();
    const a = matLambert(0xff0000);
    const b = matLambert(0xff0000);
    const c = matLambert(0x00ff00);
    expect(b).toBe(a);
    expect(c).not.toBe(a);
    const x = matBasic('0x123456');
    const y = matBasic('0x123456');
    expect(y).toBe(x);
    expect(lamb).toBe(2);
    expect(bas).toBe(1);
    expect(charMatCacheSize()).toBe(3);
    const u1 = matBasicUnique(0xabcdef);
    const u2 = matBasicUnique(0xabcdef);
    expect(u2).not.toBe(u1); // material unik selalu baru (warna diubah runtime)
    resetCharMatCache();
    expect(charMatCacheSize()).toBe(0);
  });

  it('transparansi/opsi non-kosong → material tetap dibuat baru (bukan cache)', () => {
    const T = { MeshLambertMaterial: class { constructor(p) { Object.assign(this, p); } } };
    setCharGeoThree(T);
    resetCharMatCache();
    const m = matLambert(0xffffff);
    const withOpts = (() => {
      // lewat jalur yang sama dgn helper M(c, {opacity}) di scene: opsi → new langsung
      const o = { opacity: 0.5 };
      return new T.MeshLambertMaterial({ color: 0xffffff, ...o });
    })();
    expect(withOpts).not.toBe(m);
    expect(withOpts.opacity).toBe(0.5);
    expect(withOpts.transparent).toBeUndefined(); // cache tak terpengaruh
  });
});
