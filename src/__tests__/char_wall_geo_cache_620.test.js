// Guard siklus 620 — geometri dinding statis createWalls() lewat cache char_geo_cache.
// Dulu dinding/pilar/jendela/frame/sheen membuat Box/PlaneGeometry BARU per pangsa
// dgn dimensi literal identik (puluhan duplikat); kini satu instance per kunci args.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resetCharGeoCache, geoBox, setCharGeoThree } from '../scene/parts/char_geo_cache.js';

const src = readFileSync(new URL('../scene/parts/walls.js', import.meta.url), 'utf8');

describe('guard 620 — wall geometry cache', () => {
  it('createWalls tidak lagi membuat geometri baru langsung (anti-regresi)', () => {
    expect(src).not.toContain('new THREE.BoxGeometry');
    expect(src).not.toContain('new THREE.PlaneGeometry');
    expect(src).toContain('__gBox(w,h,d)');
    expect(src).toContain('__gPlane(');
  });

  it('cache dinding tidak mengganggu cache karakter (identitas referensi)', () => {
    resetCharGeoCache();
    let n = 0;
    setCharGeoThree({ BoxGeometry: class { constructor() { n++; } } });
    const a = geoBox(3.0, 1.9, .1);
    const b = geoBox(3.0, 1.9, .1);
    expect(n).toBe(1);
    expect(a).toBe(b);
    resetCharGeoCache();
  });
});
