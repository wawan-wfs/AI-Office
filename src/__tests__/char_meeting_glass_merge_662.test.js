import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

const src = (p) => readFileSync(join(process.cwd(), p), 'utf8');

describe('char meeting glass merge 662', () => {
  it('room.js mengumpulkan 3 panel kaca ke glassMeshes dgn material shared + expose', () => {
    const room = src('src/scene/parts/room.js');
    expect(room).toContain('const glassMeshes = [];');
    expect(room).toContain('glassMeshes.push(put(B(p.w, p.h, p.d), glassMat, p.x, p.h / 2, p.z))');
    expect(room).toContain('glassMeshes, // siklus 662');
  });

  it('OfficeScene merge 662: glassMeshes meeting di-merge setelah blok 652 glassRails', () => {
    const scene = src('src/scene/OfficeScene.js');
    expect(scene).toContain('mergeObject3DStatic(__mr.glassMeshes,office,{keepRoots:true,mergeMapped:true})');
    const i652 = scene.indexOf('__terraces.glassRails,office,{keepRoots:true,mergeMapped:true})');
    const i662 = scene.indexOf('mergeObject3DStatic(__mr.glassMeshes,office,{keepRoots:true,mergeMapped:true})');
    expect(i662).toBeGreaterThan(i652);
    // blok 662 sebelum blok 653 partisi
    const i653 = scene.indexOf('__mergedParts=mergeObject3DStatic');
    expect(i662).toBeLessThan(i653);
  });

  it('material kaca meeting SHARED — createMeetingRoom dipanggil sekali dgn satu instance Glass()', () => {
    const scene = src('src/scene/OfficeScene.js');
    expect(scene).toContain('createMeetingRoom({THREE,office,M,blobMat:__blobMat},Glass())');
  });
});
