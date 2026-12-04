// Guard siklus 661: nameplate meja → atlas kanvas shared + merge batch 1 draw.
// Pola 655 (poster atlas): SATU kanvas + SATU material shared, UV per slot,
// blok merge OfficeScene dgn {keepRoots, mergeMapped}.
import { readFileSync, existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const src = readFileSync(new URL('../scene/OfficeScene.js', import.meta.url), 'utf8');

describe('siklus 661 — nameplate atlas + merge batch', () => {
  it('buildDesk membuat atlas kanvas shared (bukan kanvas per-plate) di jalur browser', () => {
    expect(src.includes('npAtlasCv')).toBe(true);
    expect(src.includes('NP_ATLAS_W')).toBe(true);
    // material shared diekspos utk blok merge
    expect(src.includes('window.__npAtlasMat')).toBe(true);
    // fallback jsdom: painter per-plate lama tetap ada
    expect(src.includes('drawNameplate(')).toBe(true);
    // UV per slot di plate atlas
    expect(src.includes('uv.setXY(0, u0, v1)')).toBe(true);
  });

  it('drawNameplate masih murni (spec tak diubah — kontrak unit test teks utuh)', () => {
    const spec = readFileSync(new URL('../scene/parts/nameplate_spec.js', import.meta.url), 'utf8');
    expect(spec.includes('export function drawNameplate')).toBe(true);
    // spec TIDAK tahu atlas (atlas hanya di OfficeScene)
    expect(spec.includes('atlas')).toBe(false);
  });

  it('blok merge 661 ada setelah blok halo 660 dan memakai mergeMapped+keepRoots', () => {
    const halo = src.indexOf('Siklus 660: halo seleksi karakter');
    const m661 = src.indexOf('Siklus 661: merge batch nameplate');
    expect(halo).toBeGreaterThan(-1);
    expect(m661).toBeGreaterThan(halo);
    const block = src.slice(m661, m661 + 1200);
    expect(block.includes('mergeObject3DStatic')).toBe(true);
    expect(block.includes('keepRoots:true,mergeMapped:true')).toBe(true);
    expect(block.includes('window.__npAtlasMat')).toBe(true);
    // urutan blok: 661 sebelum cincin lantai (ringGeo)
    const ring = src.indexOf('const ringGeo=__gRing(1.2,1.25,32)');
    expect(m661).toBeLessThan(ring);
  });

  it('plate diberi userData agar merger tidak menyentuh plate fallback jsdom salah sasaran', () => {
    // identifikasi via material shared eksak (bukan pencarian map) — aman
    expect(src.includes('o.material===__npAtlasMat')).toBe(true);
    // hasil merge ditandai
    expect(src.includes('__nameplateAtlas=true')).toBe(true);
  });
});
