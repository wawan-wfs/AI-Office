import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SRC = resolve(__dirname, '../scene/OfficeScene.js');
const src = readFileSync(SRC, 'utf8');

describe('char_trinkets_merge_648 — merge sisa trinket meja + planter box', () => {
  it('blok merge 648 ada dan hanya menarget daun mini (FX_LEAF) + planter box', () => {
    expect(src).toMatch(/Siklus 648: merge sisa statis trinket meja \+ planter box/);
    expect(src).toMatch(/T648=new Set\(\['#57a85b','#3a4a5e'\]\)/);
    // pot trinket (#c4b5ae) sudah kebagian merge 644 — tidak diulang di sini
    expect(src).not.toMatch(/T648=new Set\([^)]*'#c4b5ae'/);
    // daun dekorasi besar (leaf decor, bukan nilai target) tidak disentuh
    expect(src).not.toMatch(/T648=new Set\([^)]*'#5a2740'/);
  });

  it('proteksi: __hpBasis (headphonePick) disaring, skipMerge tetap dihormati', () => {
    const block = src.slice(src.indexOf('Siklus 648'), src.indexOf('mergeObject3DStatic(list648'));
    for (const flag of ['__mergedBatch', 'skipMerge', '__hpBasis!==undefined']) {
      expect(block).toContain(flag);
    }
    // wall-fade collect: kandidat dinding belakang/kiri tetap disaring via posisi
    expect(block).toContain('Math.abs(c.position.z-13.5)>=0.55');
    expect(block).toContain('Math.abs(c.position.x+17)>=0.55');
  });

  it('blok 648 ditempatkan SETELAH blok 647', () => {
    const i647 = src.indexOf('Siklus 647');
    const i648 = src.indexOf('Siklus 648');
    expect(i647).toBeGreaterThan(0);
    expect(i648).toBeGreaterThan(i647);
  });
});
