// Guard siklus 617 — cache geometri karakter satu sumber (char_geo_cache.js).
// buildChar/addAccessories membangun 26 agen × 2 pose dgn dimensi identik; dulu
// tiap panggilan membuat BufferGeometry baru (≈55 pangsa geometri per karakter)
// → GPU upload & memori berlipat tanpa manfaat visual. Kini pangsa dalam kedua
// fungsi itu wajib lewat cache (geoBox/geoCyl/geoSph) dgn kunci "kind:args".

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { setCharGeoThree, cachedGeo, charGeoCacheSize, resetCharGeoCache, geoBox, geoCyl, geoSph } from '../scene/parts/char_geo_cache.js';

const ROOT = resolve(__dirname, '..');
const sceneSrc = () => readFileSync(resolve(ROOT, 'scene/OfficeScene.js'), 'utf8');

function bodyOf(name, src) {
  const i = src.indexOf(`function ${name}`);
  if (i < 0) throw new Error(`fungsi ${name} hilang`);
  // body hingga "function " berikutnya di level atas
  const rest = src.slice(i);
  const next = rest.slice(10).search(/\nfunction /);
  return next < 0 ? rest : rest.slice(0, next + 10);
}

describe('siklus 617 — cache geometri karakter', () => {
  it('buildChar & addAccessories tidak lagi memangsa new THREE.{Box,Cylinder,Sphere}Geometry langsung', () => {
    const src = sceneSrc();
    for (const fn of ['buildChar', 'addAccessories']) {
      const body = bodyOf(fn, src);
      expect(body, fn).not.toMatch(/new THREE\.(BoxGeometry|CylinderGeometry|SphereGeometry)/);
    }
    // dan memakai cache helper
    const body = bodyOf('buildChar', src) + bodyOf('addAccessories', src);
    expect(body).toMatch(/__gBox/);
    expect(body).toMatch(/__gCyl/);
    expect(body).toMatch(/__gSph/);
  });

  it('cache satu sumber: kunci sama → instance geometri sama (identitas referensi)', () => {
    const calls = [];
    const T = { BoxGeometry: class { constructor(...a) { this.a = a; calls.push(1) } } };
    setCharGeoThree(T);
    resetCharGeoCache();
    const a = geoBox(.11, .03, .20);
    const b = geoBox(.11, .03, .20);
    expect(b).toBe(a);            // instance yang SAMA
    expect(charGeoCacheSize()).toBe(1);
    expect(calls.length).toBe(1); // konstruktor hanya sekali
    const c = geoBox(.12, .03, .20);
    expect(c).not.toBe(a);
  });

  it('paritas tingkah laku: geoCyl/geoSph juga di-cache & resetCharGeoCache mengosongkan', () => {
    const made = [];
    const T = {
      CylinderGeometry: class { constructor(...a) { this.a = a; made.push(['cyl', a]) } },
      SphereGeometry: class { constructor(...a) { this.a = a; made.push(['sph', a]) } },
    };
    setCharGeoThree(T);
    resetCharGeoCache();
    const c1 = geoCyl(.052, .044, .52, 12);
    const c2 = geoCyl(.052, .044, .52, 12);
    const s1 = geoSph(.125, 20, 16);
    const s2 = geoSph(.125, 20, 16);
    expect(c2).toBe(c1);
    expect(s2).toBe(s1);
    expect(made.length).toBe(2); // satu cyl + satu sph, bukan empat
    resetCharGeoCache();
    expect(charGeoCacheSize()).toBe(0);
    const c3 = geoCyl(.052, .044, .52, 12);
    expect(c3).not.toBe(c1); // dibuat ulang pasca-reset (scene destroy)
    expect(made.length).toBe(3);
  });
});
