import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const WALLS = resolve(__dirname, '../scene/parts/walls.js');
const walls = readFileSync(WALLS, 'utf8');

describe('walls_navy_shared_698 — lis NAVY dinding shared satu material', () => {
  it('material NAVY_LIS didefinisikan & dipakai 6 mesh lis (belakang/kiri/depan/kanan)', () => {
    expect(walls).toMatch(/const NAVY_LIS=new THREE\.MeshBasicMaterial\(\{color:NAVY\}\)/);
    // 1 def + 8 mesh pemakai (belakang 2, kiri 2, depan 2, kanan 2)
    expect((walls.match(/NAVY_LIS/g) || []).length).toBe(9);
    expect(walls).not.toMatch(/new THREE\.MeshBasicMaterial\(\{color:NAVY\},/);
  });
});
