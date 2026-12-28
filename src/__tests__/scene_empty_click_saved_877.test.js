// Guard siklus 877 — klik kosong (jalur raycast tanpa hit) harus membersihkan
// sph.__saved. Dulu: Escape (onKey), resetFocus, focusFloor, focusTeam & setView
// (siklus 875) semuanya membersihkan __saved, TAPI klik kosong TIDAK — snapshot
// kamera jadi yatim: saveCam berikutnya return false (snapshot pose kamera fokus
// agen lama tak pernah bisa dibuat) dan onResize menolak menyesuaikan radius
// responsif selama __saved masih ada (line 3315: `!focusGoal && !sph.__saved`).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const src = readFileSync(resolve(process.cwd(), 'src/scene/OfficeScene.js'), 'utf8');

describe('klik kosong membersihkan __saved (siklus 877)', () => {
  // Ambil body handler pointerup jalur klik-kosong (baris cabang !hits.length).
  const m = src.match(/if\(!hits\.length\)\{[^\n]*return; \}/);
  it('cabang klik kosong ada dan memuat delete sph.__saved', () => {
    expect(m).not.toBeNull();
    expect(m[0]).toContain('resetFocusGoal(HOME_TGT,homeRadius,sph.radius)');
    expect(m[0]).toContain('delete sph.__saved;');
  });
  it('urutan: delete __saved di jalur klik kosong sebelum return (bukan di jalur lain)', () => {
    // Tepat satu `delete sph.__saved` dalam cabang if(!hits.length){...}
    const branch = m[0];
    expect(branch.match(/delete sph\.__saved;/g)).toHaveLength(1);
  });
  it('jalur fokus agen tetap MEMBUAT snapshot __saved via saveCam (tidak over-clear)', () => {
    // focusAgentRoot tetap memanggil saveCam(sph) — proteksi dari clear berlebihan.
    const iFA = src.indexOf('const focusAgentRoot=');
    const body = src.slice(iFA, iFA + 1600);
    expect(body).toContain('saveCam(sph);');
  });
});
