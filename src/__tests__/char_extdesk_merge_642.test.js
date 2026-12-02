import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Siklus 642: 12 grup meja EXTENDED_SPECIALISTS ikut merge batch statis —
// dulu hanya grup loop pertama yang di-merge (merge 630) — 12 grup spesialis
// tambahan terlewat (~266 mesh → draw call). Guard: pemanggilan merge kedua
// SETELAH loop EXTENDED_SPECIALISTS, plus pendBulbs filter anti merged batch.
const src = readFileSync(resolve(__dirname, '../scene/OfficeScene.js'), 'utf8');

describe('siklus 642 — merge meja EXTENDED_SPECIALISTS', () => {
  it('EXTENDED_SPECIALISTS loop mengumpulkan grup meja ke __deskGroupsAll', () => {
    expect(src).toMatch(/EXTENDED_SPECIALISTS\.forEach[\s\S]{0,2000}__deskGroupsAll\.push/);
  });

  it('merge batch kedua dijalankan setelah loop EXTENDED_SPECIALISTS', () => {
    const loopEnd = src.indexOf('});', src.indexOf('EXTENDED_SPECIALISTS.forEach'));
    const after = src.slice(loopEnd);
    expect(after).toMatch(/mergeObject3DStatic\(deskGroupsExt\s*,\s*office,\s*\{keepRoots:true\}\)/);
    expect(after).toMatch(/__deskGroupsAll\s*=\s*\[\]/);
  });

  it('filter pendBulbs meng-eksklusi mesh hasil merge (__mergedBatch)', () => {
    expect(src).toMatch(/const pendBulbs=office\.children\.filter\([^)]*!c\.userData\.__mergedBatch/);
  });
});
