import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

const src = (p) => readFileSync(join(process.cwd(), p), 'utf8');

describe('char decor partition merge 653', () => {
  it('decor.js memakai material shared antar 3 partisi (satu instance __partMat)', () => {
    const decor = src('src/scene/parts/decor.js');
    expect(decor).toContain('const __partMat = new THREE.MeshLambertMaterial({ color: DC_GLASS, transparent: true, opacity: .18 })');
    expect(decor).toContain('new THREE.Mesh(__gBox(.04, .9, 2.2), __partMat)');
    // tidak ada lagi instansiasi material per-mesh di builder partisi
    expect(decor).not.toContain('new THREE.MeshLambertMaterial({ color: DC_GLASS, transparent: true, opacity: .18 }) });'.replace(' .18 } })', ''));
  });

  it('OfficeScene merge 653: repoint partitions ke mesh hasil (kontrak glassShimmer 520 tetap)', () => {
    const scene = src('src/scene/OfficeScene.js');
    expect(scene).toContain('__mergedParts=mergeObject3DStatic(__decorObj.partitions,office,{keepRoots:true,mergeMapped:true})');
    expect(scene).toContain('__decorObj.partitions=__mergedParts');
    // blok 653 setelah blok 652 (glassRails)
    const i652 = scene.indexOf('__terraces.glassRails,office,{keepRoots:true,mergeMapped:true})');
    const i653 = scene.indexOf('__mergedParts=mergeObject3DStatic');
    expect(i653).toBeGreaterThan(i652);
  });

  it('loop napas 520 masih menulis opacity glassShimmer ke material partisi', () => {
    const scene = src('src/scene/OfficeScene.js');
    expect(scene).toContain('0.18*glassShimmer(elapsed,i)');
    expect(scene).toContain('Array.isArray(__decorObj.partitions)');
  });
});
