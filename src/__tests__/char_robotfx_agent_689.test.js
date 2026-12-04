// Siklus 689 — guard: applyRobotFx menjangkau robot agen BANTUIN AI via
// agentData (nama di a.agent.name, BUKAN a.name) + nxChar human no-op.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const src = readFileSync(resolve(__dirname, '../scene/OfficeScene.js'), 'utf8');

describe('siklus 689 — applyRobotFx menjangkau agen BANTUIN AI', () => {
  it('membaca nama agen dari a.agent.name (bukan a.name yang undefined)', () => {
    expect(src).toMatch(/a\.agent&&a\.agent\.name/);
    // pola lama yang salah tak boleh ada lagi di blok robotFx
    const block = src.slice(src.indexOf('const applyRobotFx'), src.indexOf('// siklus 492'));
    expect(block).not.toMatch(/if\(a\.name==='BANTUIN AI'\)/);
  });
  it('menyentuh sittingChar & walker agen', () => {
    const block = src.slice(src.indexOf('const applyRobotFx'), src.indexOf('// siklus 492'));
    expect(block).toMatch(/applyRobotFx\(a\.sittingChar\)/);
    expect(block).toMatch(/applyRobotFx\(a\.walker\)/);
  });
  it('pemanggilan berada di dalam gate ambient (setelah shouldUpdateAmbient)', () => {
    const gate = src.indexOf('shouldUpdateAmbient(frame)');
    const call = src.indexOf("applyRobotFx(a.sittingChar)");
    expect(gate).toBeGreaterThan(-1);
    expect(call).toBeGreaterThan(gate);
  });
});
