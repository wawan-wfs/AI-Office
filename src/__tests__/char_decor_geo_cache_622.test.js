import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setCharGeoThree, resetCharGeoCache, geoBox, geoPlane } from '../scene/parts/char_geo_cache.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../scene/parts', f), 'utf8');

describe('siklus 622: cache geometri decor + furniture', () => {
  it('anti-regresi: tanpa konstruktor geometri langsung di decor.js & furniture.js', () => {
    for (const f of ['decor.js', 'furniture.js']) {
      const src = read(f);
      expect(src, f).not.toMatch(/new THREE\.(Box|Cylinder|Sphere|Plane)Geometry/);
      expect(src, f).toMatch(/setCharGeoThree\(THREE\)/);
      expect(src, f).toMatch(/__g(Box|Cyl|Sph|Plane)/);
    }
  });

  it('identitas referensi cache', () => {
    class BG { constructor(...a) { this.args = a; } }
    class PG { constructor(...a) { this.args = a; } }
    const T = { BoxGeometry: BG, PlaneGeometry: PG };
    setCharGeoThree(T);
    expect(geoBox(1, 2, 3)).toBe(geoBox(1, 2, 3));
    expect(geoPlane(4, 5)).toBe(geoPlane(4, 5));
    const before = geoBox(1, 2, 3);
    resetCharGeoCache();
    expect(geoBox(1, 2, 3)).not.toBe(before);
    resetCharGeoCache();
  });
});
