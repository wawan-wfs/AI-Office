import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { setCharGeoThree, resetCharGeoCache, geoBox, geoPlane } from '../scene/parts/char_geo_cache.js';

const src = readFileSync(resolve(__dirname, '../scene/OfficeScene.js'), 'utf8');

describe('siklus 628 — cache geometri statis OfficeScene', () => {
  it('tidak ada konstruktor geometri langsung di blok statis (ceil/beams/panel/duct/vent/rm2/helmet)', () => {
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(34,\.1,27\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(33\.6,\.22,\.4\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(\.4,\.22,26\.4\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(3,\.03,1\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(22,\.15,\.3\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(\.3,\.12,8\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(\.4,\.03,\.25\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(\.35,\.005,\.02\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(\.03,\.22,\.03\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(\.65,\.42,\.03\)/);
    expect(src).not.toMatch(/new THREE\.PlaneGeometry\(\.58,\.36\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(\.15,\.03,\.15\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(\.12,\.12,\.1\)/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(\.1,\.04,\.02\)/);
  });
  it('identitas referensi cache box/plane', () => {
    setCharGeoThree(typeof THREE !== 'undefined' ? THREE : (globalThis.THREE = { BufferGeometry: class {}, BoxGeometry: class {}, PlaneGeometry: class {}, CylinderGeometry: class {}, SphereGeometry: class {} }));
    resetCharGeoCache();
    expect(geoBox(3,0.03,1)).toBe(geoBox(3,0.03,1));
    expect(geoPlane(0.58,0.36)).toBe(geoPlane(0.58,0.36));
    resetCharGeoCache();
  });
});
