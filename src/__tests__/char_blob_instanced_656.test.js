// Siklus 656: blob shadow karakter — 78 mesh → 1 InstancedMesh.
// Sebelumnya tiap karakter (26 agen × duduk+walker + figur rapat) membawa
// plane transparan __blobMat sendiri = 78 draw call transparan (audit live
// 656: 78 blob, 26 terlihat). Kini addBlobShadow mendaftarkan grup pemilik
// ke pool, dan SATU InstancedMesh menuliskan matriks instance per frame
// (posisi world + diameter world eksak = r*2*scale grup, paritas visual).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..', '..');
const sceneSrc = readFileSync(resolve(root, 'src/scene/OfficeScene.js'), 'utf8');

describe('siklus 656 — instanced blob shadow karakter', () => {
  it('addBlobShadow mendaftarkan pool, bukan membuat mesh per karakter', () => {
    expect(sceneSrc).toMatch(/const __charBlobPool=\[\]/);
    // tidak ada lagi pembuatan plane per blob di addBlobShadow
    const fn = sceneSrc.match(/function addBlobShadow\([\s\S]*?\n\}/);
    expect(fn).toBeTruthy();
    expect(fn[0]).not.toMatch(/new THREE\.Mesh/);
    expect(fn[0]).toMatch(/__charBlobPool\.push/);
  });

  it('SATU InstancedMesh dibuat dari pool dgn DynamicDrawUsage', () => {
    expect(sceneSrc).toMatch(/new THREE\.InstancedMesh\(/);
    expect(sceneSrc).toMatch(/__charBlobPool\.length/);
    expect(sceneSrc).toMatch(/DynamicDrawUsage/);
    expect(sceneSrc).toMatch(/frustumCulled=false/);
  });

  it('matriks instance pakai posisi world + diameter world (paritas skala grup 2.2)', () => {
    expect(sceneSrc).toMatch(/getWorldPosition\(__v\)/);
    expect(sceneSrc).toMatch(/__blobWorldSize/);
    expect(sceneSrc).toMatch(/__blobR/);
  });

  it('refresh dipanggil dari animate setelah updateWalkers (blob ikut walker)', () => {
    expect(sceneSrc).toMatch(
      /updateWalkers\(delta\);\s*\n\s*\/\/ siklus 656[\s\S]{0,200}__syncCharBlobs\(\)/
    );
    expect(sceneSrc).toMatch(/instanceMatrix\.needsUpdate=true/);
    expect(sceneSrc).toMatch(/count=visOwners\.length/);
  });
});
