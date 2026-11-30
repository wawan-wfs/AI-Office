// Guard siklus 621 — geometri statis cafe/lounge/reception lewat cache char_geo_cache.
// Lanjutan konsolidasi performa (617-620): builder furnitur tidak lagi membuat
// Box/Cylinder/Sphere/PlaneGeometry BARU per pangsa dgn dimensi literal identik.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resetCharGeoCache, geoCyl, setCharGeoThree } from '../scene/parts/char_geo_cache.js';

const files = ['cafe.js', 'lounge.js', 'reception.js'];
const srcs = Object.fromEntries(files.map((f) => [f, readFileSync(new URL(`../scene/parts/${f}`, import.meta.url), 'utf8')]));

describe('guard 621 — furniture geometry cache (cafe/lounge/reception)', () => {
  it('tidak ada konstruktor geometri langsung lagi (anti-regresi)', () => {
    for (const f of files) {
      for (const ctor of ['new THREE.BoxGeometry', 'new THREE.CylinderGeometry', 'new THREE.SphereGeometry', 'new THREE.PlaneGeometry']) {
        expect(srcs[f], `${f}: ${ctor}`).not.toContain(ctor);
      }
      expect(srcs[f], `${f}: setCharGeoThree`).toContain('setCharGeoThree(THREE)');
    }
  });

  it('cache furnitur tetap satu instance per kunci args (identitas referensi)', () => {
    resetCharGeoCache();
    let n = 0;
    setCharGeoThree({ CylinderGeometry: class { constructor() { n++; } } });
    const a = geoCyl(.16, .16, .06, 12);
    const b = geoCyl(.16, .16, .06, 12);
    expect(n).toBe(1);
    expect(a).toBe(b);
    resetCharGeoCache();
  });
});
