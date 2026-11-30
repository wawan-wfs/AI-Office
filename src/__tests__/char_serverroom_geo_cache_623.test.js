import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setCharGeoThree, resetCharGeoCache, geoBox, geoCyl, geoSph, geoPlane } from '../scene/parts/char_geo_cache.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../scene/parts', f), 'utf8');

describe('siklus 623: cache geometri serverroom', () => {
  it('anti-regresi: tanpa konstruktor geometri langsung di serverroom.js', () => {
    const src = read('serverroom.js');
    expect(src).not.toMatch(/new THREE\.(Box|Cylinder|Sphere|Plane)Geometry/);
    expect(src).toMatch(/setCharGeoThree\(THREE\)/);
    expect(src).toMatch(/__g(Box|Cyl|Sph|Plane)/);
  });

  it('identitas referensi cache (semua jenis)', () => {
    class G { constructor(...a) { this.args = a; } }
    const T = { BoxGeometry: G, CylinderGeometry: G, SphereGeometry: G, PlaneGeometry: G };
    setCharGeoThree(T);
    expect(geoBox(1, 2, 3)).toBe(geoBox(1, 2, 3));
    expect(geoCyl(.16, .18, .35, 10)).toBe(geoCyl(.16, .18, .35, 10));
    expect(geoSph(.025, 8, 8)).toBe(geoSph(.025, 8, 8));
    expect(geoPlane(1.2, 0.95)).toBe(geoPlane(1.2, 0.95));
    resetCharGeoCache();
  });
});
