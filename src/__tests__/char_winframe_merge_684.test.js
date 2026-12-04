import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const OSC = resolve(__dirname, '../scene/OfficeScene.js');
const WALLS = resolve(__dirname, '../scene/parts/walls.js');
const osc = readFileSync(OSC, 'utf8');
const walls = readFileSync(WALLS, 'utf8');

describe('char_winframe_merge_684 — frame jendela merge batch per dinding', () => {
  it('blok 684 ada: merge per dinding dgn mergeMapped + repoint wallDefs', () => {
    expect(osc).toMatch(/Siklus 684: merge batch frame jendela dinding/);
    expect(osc).toMatch(/\['front','right','back','left'\]\.forEach\(\(k684\)=>/);
    expect(osc).toMatch(/mergeObject3DStatic\(frames684,office,\{keepRoots:true,mergeMapped:true\}\)/);
    // filter warna tepat #2b3446 & saring mesh merged lama
    expect(osc).toMatch(/getHexString\(\)==='#2b3446'/);
    expect(osc).toMatch(/__mergedBatch\|\|m\.userData\.skipMerge/);
    // hasil direpoint ke wallDefs[k].objs
    expect(osc).toMatch(/wd684\[k684\]\.objs=arr684\.filter/);
  });

  it('walls.js: wallDefs.left terisi sejak init (wallLeft eksplisit) — mesh kiri ke-tangkap merge', () => {
    expect(walls).toMatch(/const wallLeft=\[\]/);
    expect(walls).toMatch(/left :\{objs:wallLeft,out:/);
    // frame kiri di-push ke wallLeft
    expect(walls).toMatch(/const lf=\(g,x,y,z\)=>\{const m=W\(g,FRL,x,y,z\);wallLeft\.push\(m\);return m\}/);
  });

  it('mesh hasil ber-flag __winFrameBatch + terdaftar fade (__fm) utk back/left', () => {
    expect(osc).toMatch(/__winFrameBatch=true/);
    expect(osc).toMatch(/m\.userData\.__winFrameBatch&&!m\.userData\.__fm/);
  });
});
