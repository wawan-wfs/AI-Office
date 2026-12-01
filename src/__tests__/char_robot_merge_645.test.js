// Guard siklus 645: merge pangsa statis robot (BANTUIN AI) per grup.
// 3 instans robot (reception + sittingChar + walker) × ~39 mesh = ~117 draw call
// digabung via mergeObject3DStatic([g],g,{keepRoots:true}) di buildRobot —
// pola identik merge per-karakter siklus 641.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const robotSrc = readFileSync(resolve(__dirname, '../scene/parts/robot.js'), 'utf8');

describe('siklus 645 — merge statis robot', () => {
  it('buildRobot memanggil mergeObject3DStatic([g], g, {keepRoots:true})', () => {
    expect(robotSrc).toMatch(/mergeObject3DStatic\(\[g\], g, \{ keepRoots: true \}\);/);
  });

  it('ref animasi robotFx dilindungi skipMerge (mata, chest bar, status, antena, kaki walker)', () => {
    const marks = (robotSrc.match(/userData\.skipMerge = true/g) || []).length;
    expect(marks).toBeGreaterThanOrEqual(5);
    expect(robotSrc).toMatch(/isRobotChest = true; b\.userData\.skipMerge = true/);
    expect(robotSrc).toMatch(/isRobotEye = true; eye\.userData\.skipMerge = true/);
    expect(robotSrc).toMatch(/isRobotStatus = true; statLight\.userData\.skipMerge = true/);
    expect(robotSrc).toMatch(/isRobotAntenna = true; antHalo\.userData\.skipMerge = true/);
    expect(robotSrc).toMatch(/isLeg = true; leg\.userData\.phase = sd > 0 \? 0 : Math\.PI; leg\.userData\.skipMerge = true/);
  });

  it('merge dijalankan SETELAH robotFx terpasang (setelah userData.robotFx)', () => {
    const iFx = robotSrc.indexOf('userData.robotFx = {');
    const iMerge = robotSrc.indexOf('mergeObject3DStatic([g], g');
    expect(iFx).toBeGreaterThan(-1);
    expect(iMerge).toBeGreaterThan(iFx);
  });
});
