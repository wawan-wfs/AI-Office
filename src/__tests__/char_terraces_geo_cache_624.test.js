import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setCharGeoThree, resetCharGeoCache, geoBox, geoPlane } from '../scene/parts/char_geo_cache.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../scene/parts', f), 'utf8');

describe('siklus 624: cache geometri terraces', () => {
  it('anti-regresi: tanpa konstruktor geometri langsung di terraces.js', () => {
    const src = read('terraces.js');
    expect(src).not.toMatch(/new THREE\.(Box|Cylinder|Sphere|Plane)Geometry/);
    expect(src).toMatch(/setCharGeoThree\(THREE\)/);
    expect(src).toMatch(/__g(Box|Plane)/);
  });

  it('identitas referensi cache box & plane', () => {
    class G { constructor(...a) { this.args = a; } }
    const T = { BoxGeometry: G, CylinderGeometry: G, SphereGeometry: G, PlaneGeometry: G };
    setCharGeoThree(T);
    expect(geoBox(34.0, 0.20, 13.0)).toBe(geoBox(34.0, 0.20, 13.0));
    expect(geoPlane(4.2, 0.74)).toBe(geoPlane(4.2, 0.74));
    expect(geoBox(34.0, 0.20, 13.0)).not.toBe(geoBox(34.0, 0.20, 11.0));
    resetCharGeoCache();
  });
});
