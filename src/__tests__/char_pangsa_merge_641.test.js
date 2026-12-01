import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// Siklus 641: merge pangsa statis PER KARAKTER — grup karakter g di-merge ke dirinya
// sendiri (root dipertahankan; hasil merged tetap anak grup → walker/sittingChar
// tetap bergerak/sembunyi normal saat shift). Limb beranimasi & badge tersaring.

const src = fs.readFileSync(path.resolve(__dirname, '../scene/OfficeScene.js'), 'utf8');

describe('siklus 641 — merge pangsa karakter per-karakter', () => {
  it('buildChar memanggil mergeObject3DStatic([g],g) — merged tetap anak grup', () => {
    expect(src).toMatch(/mergeObject3DStatic\(\[g\],g,\{keepRoots:true\}\);/);
    expect(src).not.toContain('__charStaticParts');
  });

  it('limb beranimasi & badge status di-skipMerge', () => {
    expect(src).toMatch(/leg\.userData\.skipMerge=true/);
    expect(src).toMatch(/ua\.userData\.skipMerge=true/);
    expect(src).toMatch(/torso\.userData\.skipMerge=true/);
    expect(src).toMatch(/head\.userData\.skipMerge=true/);
    expect(src).toMatch(/hand\.userData\.skipMerge=true/);
    expect(src).toMatch(/badge\.userData\.skipMerge=true/);
  });

});
