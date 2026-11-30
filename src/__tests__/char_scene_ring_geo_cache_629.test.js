import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { setCharGeoThree, resetCharGeoCache, geoRing, geoPlane, geoBox } from '../scene/parts/char_geo_cache.js';

const src = readFileSync(resolve(__dirname, '../scene/OfficeScene.js'), 'utf8');

describe('siklus 629 — cache geometri ring/struktur sisa OfficeScene', () => {
  it('tidak ada konstruktor geometri langsung tersisa (ring/halo/title/tube)', () => {
    expect(src).not.toMatch(/new THREE\.RingGeometry\(/);
    expect(src).not.toMatch(/new THREE\.PlaneGeometry\(4\.6,0\.9\)/);
    expect(src).not.toMatch(/new THREE\.PlaneGeometry\(SEL_RING\.PLANE/);
    expect(src).not.toMatch(/new THREE\.PlaneGeometry\(HOVER_RING\.PLANE/);
    expect(src).not.toMatch(/new THREE\.BoxGeometry\(10,\.04,\.08\)/);
  });
  it('identitas referensi cache ring/plane/box', () => {
    setCharGeoThree(globalThis.THREE = { BufferGeometry: class {}, BoxGeometry: class {}, PlaneGeometry: class {}, CylinderGeometry: class {}, SphereGeometry: class {}, RingGeometry: class {} });
    resetCharGeoCache();
    expect(geoRing(.18,.22,16)).toBe(geoRing(.18,.22,16));
    expect(geoPlane(4.6,0.9)).toBe(geoPlane(4.6,0.9));
    expect(geoBox(10,.04,.08)).toBe(geoBox(10,.04,.08));
    resetCharGeoCache();
  });
});
