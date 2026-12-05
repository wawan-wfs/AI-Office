// Siklus 708: sinkron blob & halo instanced tidak boleh mengalokasi vektor per
// karakter per frame. Dulu __syncCharBlobs/__syncCharHalos memanggil
// `new THREE.Vector3(d,1,d)` dan `new THREE.Vector3(2.2,1,2.2)` untuk SETIAP
// karakter terlihat (sampai 26) tiap frame — 26-52 objek/detik di 60 FPS hanya
// untuk skala compose, langsung jadi sampah GC. Kini satu vektor __sv dipakai
// ulang (Object3D.compose hanya membaca x/y/z, tak menyimpan referensi).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, '..', 'scene', 'OfficeScene.js'), 'utf8');

function block(startMarker, endMarker) {
  const a = SRC.indexOf(startMarker);
  const b = SRC.indexOf(endMarker, a);
  expect(a).toBeGreaterThan(-1);
  expect(b).toBeGreaterThan(a);
  return SRC.slice(a, b);
}

describe('sync instanced tanpa alokasi per frame (708)', () => {
  it('__syncCharBlobs memakai vektor skala reuse, bukan new Vector3', () => {
    const s = block('const __syncCharBlobs=', 'window.__syncCharBlobs=');
    expect(s).toContain('__sv.set(d,1,d)');
    expect(s).toContain('__m4.compose(__v,__q,__sv)');
    expect(s).not.toMatch(/compose\([^)]*new THREE\.Vector3/);
  });

  it('__syncCharHalos memakai vektor skala reuse, bukan new Vector3', () => {
    const s = block('const __syncCharHalos=', 'window.__syncCharHalos=');
    expect(s).toContain('__sv.set(2.2,1,2.2)');
    expect(s).toContain('__m4.compose(__v,__q,__sv)');
    expect(s).not.toMatch(/compose\([^)]*new THREE\.Vector3/);
  });

  it('__sv dideklarasikan sekali di luar kedua closure', () => {
    const decl = SRC.indexOf('const __sv=new THREE.Vector3()');
    expect(decl).toBeGreaterThan(-1);
    expect(decl).toBeLessThan(SRC.indexOf('const __syncCharBlobs='));
    expect(SRC.match(/const __sv=/g)).toHaveLength(1);
  });
});
