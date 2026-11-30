// Siklus 615 — kartu "Agents per status" Overview ShConsole digabung per status
// kanonik (paritas 614 Task per status). Backend bisa mengirim kunci campur
// ('busy' & 'working'); tanpa merge, tampil 2 baris berlabel sama ("Bekerja").
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test, expect } from 'vitest';
import { normalizeAgentStatus, agentOverviewStatusLabel } from '../scene/parts/agent_status.js';

const src = readFileSync(join(process.cwd(), 'src/components/ShConsole.jsx'), 'utf8');
const helper = readFileSync(join(process.cwd(), 'src/scene/parts/agent_status.js'), 'utf8');

describe('siklus 615 — merge agent_by_status per status kanonik', () => {
  test('anti-regresi: tidak lagi iterasi agent_by_status mentah di JSX', () => {
    expect(src).not.toMatch(/Object\.entries\(typeof ov\.agent_by_status/);
    expect(src).toContain('mergedAgentByStatus.map');
  });

  test('delegasi satu sumber: mergedAgentByStatus pakai normalizeAgentStatus, render delegasi label', () => {
    expect(src).toMatch(/import\s*\{[^}]*normalizeAgentStatus[^}]*\}\s*from\s*'\.\.\/scene\/parts\/agent_status'/);
    expect(src).toContain('normalizeAgentStatus(k) || k');
    expect(src).toContain('agentOverviewStatusLabel(k)');
    expect(helper).toMatch(/export function normalizeAgentStatus/);
  });

  test('paritas sinonim: busy+working digabung, kunci tak dikenal fail-open', () => {
    expect(normalizeAgentStatus('busy')).toBe('busy');
    expect(normalizeAgentStatus('WORKING')).toBe('busy');
    expect(normalizeAgentStatus('idle')).toBe('idle');
    expect(normalizeAgentStatus('offline')).toBe('offline');
    expect(normalizeAgentStatus('error')).toBe('error');
    expect(normalizeAgentStatus('on_break')).toBe(null); // fail-open → kunci mentah
    expect(normalizeAgentStatus('')).toBe(null);
    // simulasi merge {busy:4, working:5} → Bekerja=9 (paritas gaya 614)
    const by = { busy: 4, working: 5, idle: 3, on_break: 2 };
    const acc = new Map();
    Object.entries(by).forEach(([k, v]) => {
      const key = normalizeAgentStatus(k) || k;
      acc.set(key, (acc.get(key) || 0) + v);
    });
    expect(acc.get('busy')).toBe(9);
    expect(agentOverviewStatusLabel('busy')).toBe('Bekerja');
    expect(acc.get('idle')).toBe(3);
    expect(acc.get('on_break')).toBe(2);
  });
});
