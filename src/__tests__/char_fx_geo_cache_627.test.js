import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setCharGeoThree, resetCharGeoCache, geoBox, geoPlane } from '../scene/parts/char_geo_cache.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../scene', f), 'utf8');

describe('siklus 627: cache geometri OfficeScene (blob shadow, plafon, duct, trinkets)', () => {
  it('blob shadow & trinkets pakai geometri cache (identitas referensi)', () => {
    class G { constructor(...a) { this.args = a; } }
    const T = { BoxGeometry: G, PlaneGeometry: G };
    setCharGeoThree(T);
    expect(geoPlane(1.44, 1.44)).toBe(geoPlane(1.44, 1.44));
    expect(geoPlane(1.6, 1.1)).toBe(geoPlane(1.6, 1.1));
    expect(geoBox(0.22, 0.03, 0.16)).toBe(geoBox(0.22, 0.03, 0.16));
    expect(geoBox(0.22, 0.03, 0.16)).not.toBe(geoBox(0.22, 0.03, 0.17));
    resetCharGeoCache();
  });

  it('anti-regresi: addBlobShadow/addDeskTrinkets tanpa konstruktor geometri langsung', () => {
    const os = read('OfficeScene.js');
    expect(os).not.toMatch(/function addBlobShadow[\s\S]{0,200}?new THREE\.PlaneGeometry/);
    const fx = fs.readFileSync(path.resolve(__dirname, '../scene/parts/effects.js'), 'utf8');
    const trink = fx.slice(fx.indexOf('export function addDeskTrinkets'));
    expect(trink).not.toMatch(/new THREE\.BoxGeometry/);
    expect(fx).toMatch(/geoBox|__gBox/);
  });
});
