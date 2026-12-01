// Siklus 643: merge batch statis lampu gantung (rod+kap), duct & trofi helm.
// Grup dibuat SETELAH merge 630-642 (createCeilingFixtures, duct, trofi di
// OfficeScene setelah blok merge plafon) sehingga sebelumnya terlewat — audit
// live probe: 56 lampu gantung + 20 duct + 2 trofi masih unmerged.
// Kontrak:
// 1) Blok merge 643 harus berada SETELAH office.add(helmetGlow) (trofi terakhir
//    dibuat) dan memakai daftar EKSPLISIT dari office.children (bukan traverse)
//    agar mesh hasil merge lama (__mergedBatch dgn __ceilHide/__ceil) tidak
//    ke-merge ulang dan kehilangan flag hide plafon.
// 2) Bohlam lampu gantung (__pendBulb) TIDAK ikut merge — ref napas
//    pendantBreath & paintCeilNight harus tetap mesh hidup di graph.
// 3) Bulb ruang server dianimasikan opacity (serverHum): material harus
//    DIKLON (bukan cache shared MB) + skipMerge.
// 4) Material rod/kap di parts/room.js statis — komentar siklus 643 ada.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..', '..');
const sceneSrc = readFileSync(join(root, 'src', 'scene', 'OfficeScene.js'), 'utf8');
const roomSrc = readFileSync(join(root, 'src', 'scene', 'parts', 'room.js'), 'utf8');
const serverSrc = readFileSync(join(root, 'src', 'scene', 'parts', 'serverroom.js'), 'utf8');

describe('merge lampu gantung/duct/trofi 643', () => {
  it('blok merge 643 setelah trofi (office.add(helmetGlow)) dan sebelum penggunaan lain', () => {
    const mergeIdx = sceneSrc.indexOf('mergeObject3DStatic(list643,office)');
    expect(mergeIdx).toBeGreaterThan(-1);
    const helmetIdx = sceneSrc.indexOf('office.add(helmetGlow)');
    expect(helmetIdx).toBeGreaterThan(-1);
    expect(mergeIdx).toBeGreaterThan(helmetIdx);
    // daftar eksplisit dari office.children — bukan traverse office
    expect(sceneSrc).toMatch(/office\.children\.filter\(\(c\)=>c\.isMesh/);
  });

  it('filter 643 mengecualikan __mergedBatch, skipMerge, __ceil & __pendBulb', () => {
    expect(sceneSrc).toMatch(/!\(c\.userData&&\(c\.userData\.__mergedBatch\|\|c\.userData\.skipMerge\|\|c\.userData\.__ceil!==undefined\|\|c\.userData\.__pendBulb\)\)/);
  });

  it('bulb ruang server: material diklon + skipMerge (tak bocor cache MB)', () => {
    expect(serverSrc).toMatch(/bulb\.material = bulb\.material\.clone\(\); bulb\.material\.transparent = true;/);
    expect(serverSrc).toMatch(/bulb\.userData\.skipMerge = true;/);
  });

  it('lampu gantung rod/kap statis — komentar siklus 643 di parts/room.js', () => {
    expect(roomSrc).toMatch(/siklus 643: rod & kap statis penuh/);
  });
});
