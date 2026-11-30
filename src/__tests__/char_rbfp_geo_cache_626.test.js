import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setCharGeoThree, resetCharGeoCache, geoBox, geoPlane, geoCyl, geoCircle } from '../scene/parts/char_geo_cache.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../scene/parts', f), 'utf8');

describe('siklus 626: cache geometri room/bookshelf/flooring/projectboard', () => {
  it('anti-regresi: tanpa konstruktor geometri langsung di 4 builder', () => {
    for (const f of ['room.js', 'bookshelf.js', 'flooring.js', 'projectboard.js']) {
      const src = read(f);
      expect(src, f).not.toMatch(/new THREE\.(Box|Cylinder|Sphere|Plane|Circle)Geometry/);
      expect(src, f).toMatch(/setCharGeoThree\(THREE\)/);
      expect(src, f).toMatch(/__g(Box|Plane|Cyl|Circle)/);
    }
  });

  it('identitas referensi cache box/plane/cyl/circle', () => {
    class G { constructor(...a) { this.args = a; } }
    const T = { BoxGeometry: G, CylinderGeometry: G, SphereGeometry: G, PlaneGeometry: G, CircleGeometry: G };
    setCharGeoThree(T);
    expect(geoBox(3.9, 0.07, 1.55)).toBe(geoBox(3.9, 0.07, 1.55));
    expect(geoPlane(7.4, 4.04)).toBe(geoPlane(7.4, 4.04));
    expect(geoCyl(0.3, 0.3, 0.04, 24)).toBe(geoCyl(0.3, 0.3, 0.04, 24));
    expect(geoCircle(0.27, 28)).toBe(geoCircle(0.27, 28));
    expect(geoBox(3.9, 0.07, 1.55)).not.toBe(geoBox(3.9, 0.07, 1.56));
    resetCharGeoCache();
  });
});
