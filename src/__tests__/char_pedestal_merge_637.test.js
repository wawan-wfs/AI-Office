import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Siklus 637: merge batch statis pedestal dasar kampus (plinth) via
// mergeObject3DStatic dgn keepRoots:true — grup diekspos window.__pedestal
// (hook e2e probe siklus 239), jadi root grup tidak boleh dihapus.
// Lip emas & glow rim dianimasikan pedestalBreath → skipMerge WAJIB.
const root = resolve(__dirname, '..', '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const osSrc = read('src/scene/OfficeScene.js');
const pedSrc = read('src/scene/parts/pedestal.js');

describe('char_pedestal_merge_637', () => {
  it('OfficeScene mem-merge pedestal.group via mergeObject3DStatic dgn keepRoots', () => {
    expect(osSrc).toMatch(
      /if\(__pedestal&&__pedestal\.group\)mergeObject3DStatic\(\[__pedestal\.group\],office,\{keepRoots:true\}\)/,
    );
    // anti TDZ pola 635: merge pedestal SETELAH merge terraces (urutan init stabil)
    const terrIdx = osSrc.indexOf('mergeObject3DStatic(__terraces.terraceGroups');
    const pedIdx = osSrc.indexOf('mergeObject3DStatic([__pedestal.group]');
    expect(terrIdx).toBeGreaterThan(-1);
    expect(pedIdx).toBeGreaterThan(terrIdx);
  });

  it('lip emas & glow rim dilindungi skipMerge (pedestalBreath)', () => {
    expect(pedSrc).toMatch(/lip\.userData\.skipMerge = true/);
    expect(pedSrc).toMatch(/glow\.userData\.skipMerge = true/);
  });
});
