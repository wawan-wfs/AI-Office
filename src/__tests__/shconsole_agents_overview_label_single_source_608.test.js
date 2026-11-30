// Siklus 608 — kartu "Agents per status" Overview ShConsole satu sumber label.
// Dulu kunci `agent_by_status` tampil mentah ('idle'/'busy'); kini delegasi
// agentOverviewStatusLabel (agent_status.js) — paritas 607 (Task per status).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test, expect } from 'vitest';
import { agentOverviewStatusLabel } from '../scene/parts/agent_status.js';

const src = readFileSync(join(process.cwd(), 'src/components/ShConsole.jsx'), 'utf8');
const helper = readFileSync(join(process.cwd(), 'src/scene/parts/agent_status.js'), 'utf8');

describe('siklus 608 — label agen Overview satu sumber', () => {
  test('anti-regresi: kunci agent_by_status tidak lagi tampil mentah', () => {
    expect(src).not.toMatch(/\{k\}<\/span><span style=\{STYLE\.tag\}/);
    expect(src).toContain('agentOverviewStatusLabel(k)');
  });

  test('delegasi terpasang: import + pemanggilan di kartu Agents per status', () => {
    expect(src).toMatch(/import\s*\{[^}]*agentOverviewStatusLabel[^}]*\}\s*from\s*'\.\.\/scene\/parts\/agent_status'/);
    expect(src).toContain('Agents per status');
  });

  test('helper: sinonim kunci sah DB → label Indonesia, tak dikenal → mentah', () => {
    expect(agentOverviewStatusLabel('idle')).toBe('Standby');
    expect(agentOverviewStatusLabel('busy')).toBe('Bekerja');
    expect(agentOverviewStatusLabel('WORKING')).toBe('Bekerja');
    expect(agentOverviewStatusLabel('offline')).toBe('Offline');
    expect(agentOverviewStatusLabel('error')).toBe('Gagal');
    expect(agentOverviewStatusLabel('on_break')).toBe('on_break'); // fail-open gaya 607
    expect(agentOverviewStatusLabel('')).toBe('');
    expect(agentOverviewStatusLabel(42)).toBe(42);
    expect(helper).toMatch(/export function agentOverviewStatusLabel/);
  });
});
