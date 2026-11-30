// Guard siklus 619 — geometri desk statis buildDesk() lewat cache char_geo_cache.
// Dulu setiap desk (26 buah) membuat ~20 BufferGeometry BARU dgn dimensi literal
// identik (top/legs/monitor/keyboard/chair/cabinet/pot/leaves/screen plane).
// Sekarang semua lewat __gBox/__gCyl/__gSph/__gPlane (cache shared, dispose via reset).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { cachedGeo, resetCharGeoCache, geoPlane, setCharGeoThree } from '../scene/parts/char_geo_cache.js';

const src = readFileSync(new URL('../scene/OfficeScene.js', import.meta.url), 'utf8');

function buildDeskBody() {
  const start = src.indexOf('function buildDesk(');
  expect(start).toBeGreaterThan(-1);
  const end = src.indexOf('return {dGlow,screenLight:sLight};', start);
  expect(end).toBeGreaterThan(start);
  return src.slice(start, end);
}

describe('guard 619 — desk geometry cache', () => {
  it('buildDesk tidak lagi membuat geometri baru langsung (anti-regresi)', () => {
    const body = buildDeskBody();
    for (const ctor of ['new THREE.BoxGeometry', 'new THREE.CylinderGeometry', 'new THREE.SphereGeometry', 'new THREE.PlaneGeometry']) {
      expect(body, `buildDesk masih memakai ${ctor}`).not.toContain(ctor);
    }
    for (const helper of ['__gBox(', '__gCyl(', '__gSph(', '__gPlane(']) {
      expect(body, `buildDesk wajib memakai ${helper}`).toContain(helper);
    }
  });

  it('geoPlane cache: kunci sama → instance sama (identitas referensi)', () => {
    resetCharGeoCache();
    let made = 0;
    setCharGeoThree({ PlaneGeometry: class { constructor(...a) { this.args = a; made++; } } });
    const a = geoPlane(.66, .36);
    const b = geoPlane(.66, .36);
    const c = geoPlane(1.6, 1.1);
    expect(made).toBe(2);
    expect(a).toBe(b);
    expect(c).not.toBe(a);
    resetCharGeoCache();
  });

  it('cachedGeo tetap satu pintu reset (reset mengosongkan)', () => {
    resetCharGeoCache();
    let n = 0;
    setCharGeoThree({ BoxGeometry: class { constructor() { n++; } } });
    cachedGeo('box:1,2,3', () => { n++; return new (class {})(); });
    expect(n).toBe(1);
    resetCharGeoCache();
    cachedGeo('box:1,2,3', () => { n++; return new (class {})(); });
    expect(n).toBe(2);
  });
});
