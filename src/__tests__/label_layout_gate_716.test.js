// Siklus 716 — gate pass relayout label: signature "ada perubahan".
//
// Masalah: pass relayout (proyeksi kamera per label + 5-pass anti-overlap +
// sweep/clamp + occlusionPass) berjalan ~15×/dtk (LABEL_RELAYOUT_EVERY=4 frame)
// walau SEMUA input statis — kamera diam, viewport tetap, agen duduk, tanpa
// bubble. Hasilnya deterministik identik tick sebelumnya: iterasi CPU murni
// terbuang (menghitung ulang 26 proyeksi + sweep × 5 pass + oklusi pasangan).
//
// Fix: labelLayoutSignature (murni, parts/label_overlap.js) merangkum SEMUA
// input yang bisa mengubah hasil pass; tick berikutnya di-skip bila signature
// sama. Guard ini memverifikasi: paritas determinisme, deteksi perubahan tiap
// kelompok input, toleransi jitter float, dan keberadaan gate di OfficeScene.
import { describe, it, expect } from 'vitest';
import { labelLayoutSignature } from '../scene/parts/label_overlap.js';
import { readFileSync } from 'fs';

const mkLabel = (x, y, opts = {}) => ({
  scale: { x: 120, y: 24 },
  visible: opts.visible !== false,
  userData: { occO: opts.occO ?? 1, baseY: opts.baseY ?? 0, baseX: opts.baseX ?? 0 },
});
const mkAgent = (projX, projY, dist, opts = {}) => ({
  label: mkLabel(projX, projY, opts),
  proj: { x: projX, y: projY },
  dist,
});
const BASE = {
  camera: { position: { x: 20, y: 24, z: 26 }, fov: 50 },
  pxW: 683, pxH: 384,
  agents: [mkAgent(100, 200, 40), mkAgent(300, 210, 41)],
  zones: [], bubbles: [],
};

describe('siklus 716 — labelLayoutSignature (gate relayout)', () => {
  it('input identik → signature identik (deterministik)', () => {
    const s1 = labelLayoutSignature(BASE);
    const s2 = labelLayoutSignature({ ...BASE, agents: [mkAgent(100, 200, 40), mkAgent(300, 210, 41)] });
    expect(s1).toBe(s2);
    expect(typeof s1).toBe('string');
    expect(s1.length).toBeGreaterThan(0);
  });

  it('kamera berubah (posisi/fov) → signature berubah', () => {
    const s0 = labelLayoutSignature(BASE);
    expect(labelLayoutSignature({ ...BASE, camera: { position: { x: 21, y: 24, z: 26 }, fov: 50 } })).not.toBe(s0);
    expect(labelLayoutSignature({ ...BASE, camera: { position: { x: 20, y: 24, z: 26 }, fov: 51 } })).not.toBe(s0);
  });

  it('viewport / proyeksi label / dist berubah → signature berubah', () => {
    const s0 = labelLayoutSignature(BASE);
    expect(labelLayoutSignature({ ...BASE, pxW: 700 })).not.toBe(s0);
    const ags2 = [mkAgent(100.5, 200, 40), mkAgent(300, 210, 41)];
    expect(labelLayoutSignature({ ...BASE, agents: ags2 })).not.toBe(s0);
    const ags3 = [mkAgent(100, 200, 40.5), mkAgent(300, 210, 41)];
    expect(labelLayoutSignature({ ...BASE, agents: ags3 })).not.toBe(s0);
  });

  it('scale sprite, occO, base offset, visible berubah → signature berubah', () => {
    const s0 = labelLayoutSignature(BASE);
    expect(labelLayoutSignature({ ...BASE, agents: [mkAgent(100, 200, 40, { baseY: 1 }), mkAgent(300, 210, 41)] })).not.toBe(s0);
    expect(labelLayoutSignature({ ...BASE, agents: [mkAgent(100, 200, 40, { occO: 0.5 }), mkAgent(300, 210, 41)] })).not.toBe(s0);
    expect(labelLayoutSignature({ ...BASE, agents: [mkAgent(100, 200, 40, { baseX: 0.3 }), mkAgent(300, 210, 41)] })).not.toBe(s0);
    expect(labelLayoutSignature({ ...BASE, agents: [mkAgent(100, 200, 40, { visible: false }), mkAgent(300, 210, 41)] })).not.toBe(s0);
  });

  it('zona & jumlah bubble berubah → signature berubah', () => {
    const s0 = labelLayoutSignature(BASE);
    const zone = { ref: { position: { x: 5, y: 1 }, scale: { x: 2 }, visible: true, userData: { occO: 1 } } };
    expect(labelLayoutSignature({ ...BASE, zones: [zone] })).not.toBe(s0);
    expect(labelLayoutSignature({ ...BASE, bubbles: [{}] })).not.toBe(s0);
    const zoneMoved = { ref: { position: { x: 6, y: 1 }, scale: { x: 2 }, visible: true, userData: { occO: 1 } } };
    const withZone = labelLayoutSignature({ ...BASE, zones: [zone] });
    expect(labelLayoutSignature({ ...BASE, zones: [zoneMoved] })).not.toBe(withZone);
  });

  it('jitter float sub-piksel (<1e-4) TIDAK mengubah signature (toleransi)', () => {
    const s0 = labelLayoutSignature(BASE);
    const ags = [mkAgent(100 + 4e-5, 200, 40), mkAgent(300, 210, 41)];
    expect(labelLayoutSignature({ ...BASE, agents: ags })).toBe(s0);
  });

  it('input kosong/non-standar tidak melempar (null-safe)', () => {
    expect(() => labelLayoutSignature()).not.toThrow();
    expect(() => labelLayoutSignature({})).not.toThrow();
    expect(() => labelLayoutSignature({ camera: {}, agents: [{}], zones: [{}], bubbles: [] })).not.toThrow();
  });

  it('gate terintegrasi di OfficeScene (signature → skip pass saat sama)', () => {
    const src = readFileSync(new URL('../scene/OfficeScene.js', import.meta.url), 'utf8');
    expect(src).toContain('labelLayoutSignature');
    expect(src).toMatch(/const __laySkip=__laySig===__labelSigLast/);
    expect(src).toMatch(/if\(!__laySkip\)\{[\s\S]{0,2000}sizeLabels\(\)/);
    expect(src).toContain('window.__labelRelayoutSig');
    // hook terdaftar SCENE_HOOKS agar probe e2e & purge destroy menjangkaunya
    const hooks = readFileSync(new URL('../scene/parts/scene_hooks.js', import.meta.url), 'utf8');
    expect(hooks).toContain("'__labelRelayoutSig'");
  });
});
