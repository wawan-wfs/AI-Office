import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SRC = resolve(__dirname, '../scene/parts/walls.js');
const src = readFileSync(SRC, 'utf8');

describe('char_winframe_shared_682 — frame jendela belakang/kiri material shared per dinding', () => {
  it('material frame shared FRB/FRL dibuat sekali (bukan inline baru per mesh)', () => {
    expect(src).toMatch(/const FRB=new THREE\.MeshBasicMaterial\(\{color:WALL_WIN_FRAME,transparent:true\}\);fadeMats\.push\(FRB\);/);
    expect(src).toMatch(/const FRL=new THREE\.MeshBasicMaterial\(\{color:WALL_WIN_FRAME,transparent:true\}\);fadeMats\.push\(FRL\);/);
    // tidak ada lagi material inline untuk frame dinding belakang/kiri
    expect(src).not.toMatch(/new THREE\.MeshBasicMaterial\(\{color:FR\}\)/);
    // pemakai frame pakai shared (sejak 684 dinding kiri via helper lf)
    expect(src).toMatch(/WB\(B\(3\.6,\.1,\.1\),FRB,/);
    expect(src).toMatch(/const lf=\(g,x,y,z\)=>\{const m=W\(g,FRL,x,y,z\);wallLeft\.push\(m\);return m\}/);
  });

  it('material shared terdaftar fadeMats — ikut fade depan/kanan & tidak terklon ganda (ber-__fm)', () => {
    // fadeMats.push dgn transparent:true → klon collect() tetap 2 (bukan 13)
    const fmbCount = (src.match(/FRB/g) || []).length;
    const frlCount = (src.match(/FRL/g) || []).length;
    expect(fmbCount).toBeGreaterThanOrEqual(3); // def + pemakai belakang (2 jendela)
    expect(frlCount).toBeGreaterThanOrEqual(2); // def + helper lf kiri (684)
  });
});
