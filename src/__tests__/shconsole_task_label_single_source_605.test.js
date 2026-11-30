import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test, expect } from 'vitest';
const root = process.cwd();
const src = readFileSync(join(root, 'src/components/ShConsole.jsx'), 'utf8');

describe('guard 605: label status task ShConsole satu sumber', () => {
  test('tidak ada tag status task mentah normalizeSecondary(t.status)', () => {
    expect(src).not.toMatch(/STYLE\.tag\}>\{normalizeSecondary\(t\.status\)\}/);
  });
  test('tag status delegasi taskStatusLabel(normalizeTaskStatus(...))', () => {
    expect(src).toMatch(/taskStatusLabel\(normalizeTaskStatus\(t\.status\)\) \|\| normalizeSecondary\(t\.status\)/);
  });
  test('import task_status_colors ada (satu sumber 373)', () => {
    expect(src).toMatch(/import \{[^}]*taskStatusLabel[^}]*\} from '\.\.\/lib\/task_status_colors'/);
  });
  test('paritas sinonim: completed/error menghasilkan label kanonik sama dgn done/failed', async () => {
    const m = await import('../lib/task_status_colors.js');
    const n = (await import('../scene/parts/projectboard_data.js')).normalizeTaskStatus;
    expect(m.taskStatusLabel(n('completed'))).toBe(m.taskStatusLabel('done'));
    expect(m.taskStatusLabel(n('error'))).toBe(m.taskStatusLabel('failed'));
  });
});
