// Unit test konversi piksel→dunia & penerapan offset label (labelWorldOffset dst).
// Rumus harus persis sama dengan kode inline lama di animate() OfficeScene.
import { describe, it, expect } from 'vitest';
import { worldPerPx, labelWorldOffset, accumulateZoneAnti, AGENT_DX_LIMIT } from '../scene/parts/label_overlap.js';

describe('labelWorldOffset: worldPerPx', () => {
  it('rumus eksak: 2·dist·tan(fov/2)/tinggi', () => {
    const dist = 30, fov = 60, h = 768;
    const expected = 2 * dist * Math.tan((fov * Math.PI) / 360) / h;
    expect(worldPerPx(dist, fov, h)).toBeCloseTo(expected, 12);
  });
  it('proporsional terhadap jarak kamera', () => {
    const a = worldPerPx(10, 60, 768), b = worldPerPx(20, 60, 768);
    expect(b / a).toBeCloseTo(2, 10);
  });
  it('berbanding terbalik dgn tinggi layar', () => {
    const a = worldPerPx(30, 60, 800), b = worldPerPx(30, 60, 400);
    expect(b / a).toBeCloseTo(2, 10);
  });
});

describe('labelWorldOffset: agent (siklus 717: skala tetap S=0.004 unit/px)', () => {
  it('dy & dx = off×0.004 (proporsional, tanpa wpp)', () => {
    const p = { offY: 20, offX: -30 };
    expect(labelWorldOffset(p, 0.05).dy).toBeCloseTo(20 * 0.004, 12);
    expect(labelWorldOffset(p, 0.05).dx).toBeCloseTo(-30 * 0.004, 12); // -0.12 dalam batas
  });
  it('dy proporsional utk offY besar (300px → 1.2 unit, pas di clamp konsumen)', () => {
    const r = labelWorldOffset({ offY: 4000, offX: 0 }, 0.05);
    expect(r.dy).toBeCloseTo(4000 * 0.004, 12);
  });
  it('clamp dx ±AGENT_DX_LIMIT (22) tetap berlaku utk offX ekstrem', () => {
    // 6000px×0.004=24 > 22 → clamp; 5000px×0.004=20 masih dalam batas
    expect(labelWorldOffset({ offY: 0, offX: -6000 }, 0.05).dx).toBe(-AGENT_DX_LIMIT);
    expect(labelWorldOffset({ offY: 0, offX: 6000 }, 0.05).dx).toBe(AGENT_DX_LIMIT);
    expect(labelWorldOffset({ offY: 0, offX: 5000 }, 0.05).dx).toBeCloseTo(20, 12);
  });
  it('offY negatif diperbolehkan (proporsional)', () => {
    const r = labelWorldOffset({ offY: -100, offX: 0 }, 0.05);
    expect(r.dy).toBeCloseTo(-100 * 0.004, 12);
  });
});

describe('labelWorldOffset: zona (skala tetap S=0.004)', () => {
  it('dyz proporsional, dxz clamp ±36', () => {
    expect(labelWorldOffset({ zone: true, offY: 5000, offX: 0 }, 0.05).dyz).toBeCloseTo(5000 * 0.004, 12);
    expect(labelWorldOffset({ zone: true, offY: -5000, offX: 0 }, 0.05).dyz).toBeCloseTo(-5000 * 0.004, 12);
    expect(labelWorldOffset({ zone: true, offY: 0, offX: 50000 }, 0.05).dxz).toBe(36);
    expect(labelWorldOffset({ zone: true, offY: 0, offX: -50000 }, 0.05).dxz).toBe(-36);
  });
});

describe('accumulateZoneAnti', () => {
  it('antiY/antiX diakumulasi, bukan diganti (semantik lama)', () => {
    const zt = { userData: { antiY: 3, antiX: -2 } };
    accumulateZoneAnti(zt, 1.5, 0.5);
    expect(zt.userData.antiY).toBe(4.5);
    expect(zt.userData.antiX).toBe(-1.5);
  });
  it('fallback: userData tidak ada / antiY undefined → mulai dari 0', () => {
    const zt = {};
    accumulateZoneAnti(zt, 2, 3);
    expect(zt.userData.antiY).toBe(2);
    expect(zt.userData.antiX).toBe(3);
  });
});
