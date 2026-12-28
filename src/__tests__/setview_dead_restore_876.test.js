import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';

const src = readFileSync(new URL('../scene/OfficeScene.js', import.meta.url), 'utf8');

describe('setView dead restore cleanup (siklus 876)', () => {
  it('tidak ada cabang iso/front/top yang menghapus __saved kedua kali', () => {
    const m = src.match(/if\(name==='iso'\|\|name==='front'\|\|name==='top'\)\{[\s\S]{0,160}delete sph\.__saved/);
    expect(m).toBeNull();
  });

  it('blok restore __saved (unreachable) dihapus dari setView', () => {
    const m = src.match(/if\(sph\.__saved\)\{sph\.theta=sph\.__saved\.theta/);
    expect(m).toBeNull();
  });

  it('setView tetap menghapus __saved di awal dan radius home tetap dihitung', () => {
    const i0 = src.indexOf('setView: (name) => {');
    const body = src.slice(i0, i0 + 2500);
    expect(body).toContain('delete sph.__saved;');
    expect(body).toContain("sph.radius=(name==='top')");
    expect(body).toContain('updCam(); return true;');
  });
});
