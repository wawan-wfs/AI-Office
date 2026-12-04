import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

const src = (p) => readFileSync(join(process.cwd(), p), 'utf8');

describe('char pendant bulb merge 672', () => {
  it('room.js: SATU material shared pendBulbMat utk semua bohlam', () => {
    const room = src('src/scene/parts/room.js');
    expect(room).toContain('const pendBulbMat = MB(BULB_DAY);');
    expect(room).toContain('put(B(0.12, 0.06, 0.12), pendBulbMat, d.x, 3.11, d.z)');
    expect(room).not.toContain('MB(BULB_DAY), d.x, 3.11');
  });

  it('OfficeScene: blok merge 672 dgn mergeMapped setelah blok 643, sebelum 644', () => {
    const scene = src('src/scene/OfficeScene.js');
    expect(scene).toContain('mergeObject3DStatic(__ceilRt.pendBulbs,office,{keepRoots:true,mergeMapped:true})');
    const i643 = scene.indexOf('mergeObject3DStatic(list643,office)');
    const i672 = scene.indexOf('mergeObject3DStatic(__ceilRt.pendBulbs,office');
    const i644 = scene.indexOf('Siklus 644');
    expect(i672).toBeGreaterThan(i643);
    expect(i672).toBeLessThan(i644);
  });

  it('paintCeilNight tetap traverse userData.__ceil (material shared ikut ditukar warna)', () => {
    const room = src('src/scene/parts/room.js');
    expect(room).toMatch(/paintCeilNight\(night\)/);
    expect(room).toMatch(/o\.userData\.__ceil !== undefined/);
  });
});
