// Siklus 586 — status filter/count dinormalisasi (normalizeTaskStatus).
// Bug nyata: filterTasks membandingkan t.status === filter mentah & count tab
// TaskBoard t.status === s — bentuk sah API 'Done'/'completed'/'in_progress'
// tidak terhitung/tak lolos filter, INKONSISTEN dgn computeSprintMetrics yang
// sudah dinormalisasi (tab bisa "0 done" sementara metrik bilang 5 done).
import { describe, it, expect } from 'vitest';
import { filterTasks, computeSprintMetrics } from '../scene/parts/kanban_spec.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SRC = resolve(__dirname, '..');

describe('filterTasks — status ternormalisasi', () => {
  const tasks = [
    { id: 1, status: 'Done' },        // kapital — dulu tidak lolos filter 'done'
    { id: 2, status: 'completed' },   // sinonim — dulu tidak lolos
    { id: 3, status: 'in_progress' }, // sinonim running
    { id: 4, status: 'done' },
  ];
  it("filter 'done' menangkap Done/completed/done", () => {
    expect(filterTasks(tasks, { filter: 'done' }).map(t => t.id).sort()).toEqual([1, 2, 4]);
  });
  it("filter 'running' menangkap in_progress", () => {
    expect(filterTasks(tasks, { filter: 'running' }).map(t => t.id)).toEqual([3]);
  });
  it('filter all tetap semua', () => {
    expect(filterTasks(tasks, { filter: 'all' })).toHaveLength(4);
  });
  it('metrik & filter konsisten utk status sinonim', () => {
    const m = computeSprintMetrics(tasks);
    expect(m.done).toBe(3);
    expect(filterTasks(tasks, { filter: 'done' })).toHaveLength(m.done);
  });
});

describe('anti-regresi — tanpa perbandingan status mentah', () => {
  it('kanban_spec.filterTasks tanpa t.status === filter', () => {
    const src = readFileSync(resolve(SRC, 'scene/parts/kanban_spec.js'), 'utf8');
    expect(src).not.toMatch(/t\.status === filter/);
    expect(src).toMatch(/normalizeTaskStatus\(t\.status\) === filter/);
  });
  it('TaskBoard count tanpa t.status === s', () => {
    const src = readFileSync(resolve(SRC, 'components/TaskBoard.jsx'), 'utf8');
    expect(src).not.toMatch(/t\.status === s\b/);
    expect(src).toMatch(/normalizeTaskStatus\(t\.status\) === s/);
  });
});
