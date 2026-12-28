// Guard siklus 878 — tiga cabang dblclick (nexus, titik generik, blank-zoom)
// harus MEMBUAT snapshot kamera via saveCam(sph) sebelum focusGoal, paritas
// dgn jalur fokus lain (board, whiteboard, agen, figur rapat). Dulu goal
// dibuat TANPA saveCam: snapshot yatim → Escape "kembali" tidak berfungsi
// setelah dblclick tersebut.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const src = readFileSync(resolve(process.cwd(), 'src/scene/OfficeScene.js'), 'utf8');

describe('dblclick cabang nexus/titik/blank membuat __saved (siklus 878)', () => {
  // Body handler dblclick: dari '__onCanvas(\'dblclick\'' hingga penutupnya.
  const iDbl = src.indexOf("__onCanvas('dblclick'");
  expect(iDbl).toBeGreaterThan(-1);
  const body = src.slice(iDbl, iDbl + 6500);

  const branches = [
    ['nexus', /if\(isNexusHit\(hits\[0\]\.object,nxChar\)\)\{[\s\S]*?\n    \}/],
    ['titik generik', /const pg=dblclickPointGoal[\s\S]*?\n    \}/],
    ['blank-zoom', /const bg=dblclickBlankGoal[\s\S]*?\n    \}/],
  ];
  it.each(branches)('cabang %s memanggil ensureHomeRadius + saveCam sebelum goal', (_n, re) => {
    const m = body.match(re);
    expect(m).not.toBeNull();
    expect(m[0]).toContain('ensureHomeRadius(homeRadius,sph.radius)');
    expect(m[0]).toContain('saveCam(sph);');
    // saveCam harus mendahului pembuatan focusGoal di cabang yang sama
    expect(m[0].indexOf('saveCam(sph);')).toBeLessThan(m[0].indexOf('focusGoal='));
  });

  it('setiap cabang tepat satu saveCam (tidak dobel)', () => {
    for (const [, re] of branches) {
      const m = body.match(re);
      expect(m[0].match(/saveCam\(sph\);/g)).toHaveLength(1);
    }
  });

  it('jalur fokus agen via dblclick tetap idempoten (focusAgentRoot, tanpa saveCam dobel)', () => {
    // cabang agen dblclick tetap delegasi focusAgentRoot — bukan saveCam inline
    const iAg = body.indexOf('cabang AGEN dblclick');
    expect(iAg).toBeGreaterThan(-1);
    const seg = body.slice(iAg, iAg + 600);
    expect(seg).toContain('focusAgentRoot(root,{bubble:false})');
    expect(seg).not.toContain('saveCam(sph);');
  });
});
