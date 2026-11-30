import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setCharGeoThree, resetCharGeoCache, geoBox, geoCyl, geoSph } from '../scene/parts/char_geo_cache.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../scene/parts', f), 'utf8');

describe('siklus 625: cache geometri robot/pedestal/structure', () => {
  it('anti-regresi: tanpa konstruktor geometri langsung di 3 file', () => {
    for (const f of ['robot.js', 'pedestal.js', 'structure.js']) {
      const src = read(f);
      expect(src, f).not.toMatch(/new THREE\.(Box|Cylinder|Sphere|Plane)Geometry/);
      expect(src, f).toMatch(/setCharGeoThree\(THREE\)/);
      expect(src, f).toMatch(/__g(Box|Cyl|Sph|Plane)/);
    }
  });

  it('identitas referensi cache utk jenis geometri yang dipakai', () => {
    class G { constructor(...a) { this.args = a; } }
    const T = { BoxGeometry: G, CylinderGeometry: G, SphereGeometry: G, PlaneGeometry: G };
    setCharGeoThree(T);
    expect(geoBox(0.34, 0.36, 0.2)).toBe(geoBox(0.34, 0.36, 0.2));
    expect(geoCyl(0.045, 0.055, 0.07, 14)).toBe(geoCyl(0.045, 0.055, 0.07, 14));
    expect(geoSph(0.06, 14, 12)).toBe(geoSph(0.06, 14, 12));
    expect(geoBox(0.34, 0.36, 0.2)).not.toBe(geoBox(0.34, 0.36, 0.21));
    resetCharGeoCache();
  });
});
