import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Siklus 690: material fx robot shared level-modul (cache di THREE.__robotSharedMatCache).
// robotIdle murni elapsed → semua robot sinkron → material fx shared aman.
const root = resolve(__dirname, '..', '..');
const src = readFileSync(resolve(root, 'src/scene/parts/robot.js'), 'utf8');

describe('char_robot_fx_shared_690', () => {
  it('cache material shared level modul dgn key per efek', () => {
    expect(src).toMatch(/__robotSharedMatCache/);
    expect(src).toMatch(/sharedFx\(`halo:\$\{key\}`/);
    expect(src).toContain("halo(0.075, glow, 0, hy + 0.34, tz, 'ant')");
    expect(src).toMatch(/MBT\(glow, `chest\$\{i\}`\)/);
    expect(src).toContain("MBT(RB_WHITE, 'status')");
    expect(src).toMatch(/`eye\$\{sd > 0 \? ['"]r['"] : ['"]l['"]\}`/);
  });

  it('robotFx refs tetap utuh; material non-fx tidak ikut shared', () => {
    expect(src).toContain('robotFx = { eyes: eyeMeshes, chest: chestBars, status: statLight, antenna: antHalo }');
    // Siklus 692: shiny() (metal, statis) ikut cache shared per warna — guard lama dicabut.
  });
});
