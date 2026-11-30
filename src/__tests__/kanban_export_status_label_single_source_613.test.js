// Guard 613 — label status ekspor kanban satu sumber (paritas 604-612).
// buildTaskCsv/buildTaskJson memakai STATUS_LABELS[t.status] mentah:
// sinonim sah API ('completed'/'error'/'in_progress') menghasilkan
// Status_Label kosong karena peta hanya menerima kunci kanonik.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildTaskCsv, buildTaskJson } from '../lib/kanban_export.js';
import { TASK_STATUS_LABELS } from '../lib/task_status_colors.js';
import { normalizeTaskStatus } from '../scene/parts/projectboard_data.js';

const SRC = readFileSync(resolve(__dirname, '../lib/kanban_export.js'), 'utf8');

describe('guard 613: label status ekspor satu sumber', () => {
  it('anti-regresi: tidak ada STATUS_LABELS[t.status] mentah', () => {
    expect(SRC).not.toMatch(/STATUS_LABELS\[t\.status\]/);
  });

  it('delegasi exportedStatusLabel(normalizeTaskStatus(...))', () => {
    expect(SRC).toMatch(/function exportedStatusLabel/);
    expect(SRC).toMatch(/normalizeTaskStatus/);
    expect((SRC.match(/exportedStatusLabel\(t\.status\)/g) || []).length).toBe(2);
  });

  it('paritas sinonim API → label kanonik di CSV & JSON', () => {
    const task = { id: 1, title: 'T', status: 'completed', priority: 'high' };
    const csv = buildTaskCsv([task]);
    expect(csv).toContain(TASK_STATUS_LABELS.done); // 'Selesai'
    const json = buildTaskJson([task]);
    expect(json.tasks[0].status_label).toBe(TASK_STATUS_LABELS[normalizeTaskStatus('completed')]);
    expect(buildTaskCsv([{ ...task, status: 'error' }])).toContain(TASK_STATUS_LABELS.failed);
    expect(buildTaskJson([{ ...task, status: 'in_progress' }]).tasks[0].status_label).toBe(TASK_STATUS_LABELS.running);
  });
});
