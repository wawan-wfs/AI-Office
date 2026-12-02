// Siklus 654 — REGRESI 651: blok merge stepStrips/edges tak berpengaruh live.
// Audit live 654 (CDP, build 5e77d74): 24 stepStrips + 6 rack edges TETAP
// unmerged (skipMerge sudah dihapus runtime, mergedFlags=0). Akar: material
// cache MB() SHARED dgn warna sama (basic:0x00E5FF) sudah transparent:true
// saat blok 651 dieksekusi — filter transparan merger men-skip SEMUA mesh
// diam-diam karena opsi mergeMapped tidak diberikan. Fix 654: blok 651
// menambahkan mergeMapped:true (pola 652/653 — animasi napas menganimasikan
// opacity MATERIAL shared, bukan per-mesh, jadi batch transparan aman).
// Guard ini mengunci: (1) kedua panggilan merge 651 memakai mergeMapped,
// (2) urutan blok 651 tetap setelah blok blob 649 dan sebelum blok 652.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

const src = readFileSync(join(process.cwd(), 'src/scene/OfficeScene.js'), 'utf8');

describe('char_led_strip_merge_654 — mergeMapped WAJIB di blok 651', () => {
  it('merge stepStrips memakai mergeMapped:true', () => {
    expect(src).toMatch(
      /mergeObject3DStatic\(__terraces\.stepStrips,office,\{keepRoots:true,mergeMapped:true\}\);/
    );
  });

  it('merge edges rak server memakai mergeMapped:true + repoint', () => {
    expect(src).toMatch(
      /__server\.edges=mergeObject3DStatic\(__server\.edges,office,\{keepRoots:true,mergeMapped:true\}\);/
    );
  });

  it('blok 651 tetap setelah blok blob 649 dan sebelum blok kaca 652', () => {
    const i649 = src.indexOf('__mergedBlobs=mergeObject3DStatic');
    const i651 = src.indexOf('mergeObject3DStatic(__terraces.stepStrips');
    const i652 = src.indexOf('mergeObject3DStatic(__terraces.glassRails');
    expect(i649).toBeGreaterThan(-1);
    expect(i651).toBeGreaterThan(i649);
    expect(i652).toBeGreaterThan(i651);
  });
});
