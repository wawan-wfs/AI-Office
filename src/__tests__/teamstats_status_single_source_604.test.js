// Siklus 604 — TeamStats.jsx satu sumber status task (dot + label Task Terkini)
//
// Sebelumnya: `dot = s => taskStatusColor(s)` membandingkan status mentah —
// sinonim sah API ('completed', 'error', 'in_progress') tidak mendapat warna
// kanonik; label Task Terkini memakai normalizeSecondary(t.status) mentah
// ('done', 'failed') alih-alih label kanonik 'Selesai'/'Gagal' (paritas
// siklus 600 di App.jsx dan 599 di Ticker).
//
// Setelah: dot delegasi taskStatusColor(normalizeTaskStatus(s)) dan label
// delegasi taskStatusLabel — satu sumber projectboard_data + task_status_colors.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '../..');
const src = readFileSync(resolve(ROOT, 'src/components/TeamStats.jsx'), 'utf8');

describe('guard 604: TeamStats satu sumber status task', () => {
  it('dot tidak lagi memanggil taskStatusColor dengan status mentah', () => {
    expect(src).not.toMatch(/taskStatusColor\(s\)/);
    expect(src).toMatch(/taskStatusColor\(normalizeTaskStatus\(s\)\)/);
  });

  it('delegasi normalizeTaskStatus terpasang (import + pemakaian)', () => {
    expect(src).toMatch(/import\s*\{[^}]*normalizeTaskStatus[^}]*\}\s*from\s*'\.\.\/scene\/parts\/kanban_spec\.js'/);
    // tidak ada pemakaian label mentah pada status task di Task Terkini
    expect(src).not.toMatch(/\{normalizeSecondary\(t\.status\)\}/);
    // siklus 612: delegasi penuh taskStatusLabel(normalizeTaskStatus(t.status))
    expect(src).not.toMatch(/taskStatusLabel\(t\.status\)/);
    expect(src).toMatch(/taskStatusLabel\(normalizeTaskStatus\(t\.status\)\)/);
  });

  it('paritas: label & warna satu sumber sama dengan komponen lain (import 373 tetap)', () => {
    expect(src).toMatch(/from '\.\.\/lib\/task_status_colors'/);
    expect(src).toMatch(/taskStatusLabel/);
    expect(src).toMatch(/taskStatusColor/);
  });
});
