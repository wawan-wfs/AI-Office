// Siklus 863 — fokus keyboard tombol tambah preset task kustom:
// .task-preset-add-btn kini punya rule :focus-visible eksplisit selaras
// .div-preset-add-btn (outline 2px solid aksen + outline-offset 1px).
import { describe, test, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const css = readFileSync(resolve(__dirname, '../../src/index.css'), 'utf8');

function selectorBlock(sel) {
  const idx = css.indexOf(sel + ' {');
  if (idx === -1) throw new Error('selector tidak ditemukan: ' + sel);
  return css.slice(idx, css.indexOf('}', idx));
}

const body = block => block.slice(block.indexOf('{') + 1).replace(/\s+/g, ' ').trim();

describe('siklus 863 — task-preset-add-btn focus-visible', () => {
  test('base tanpa outline:none (fokus tidak dimatikan)', () => {
    expect(selectorBlock('.task-preset-add-btn')).not.toContain('outline: none');
  });

  test('focus-visible 2px solid var(--ix-38bdf8) + outline-offset', () => {
    const b = body(selectorBlock('.task-preset-add-btn:focus-visible'));
    expect(b).toContain('outline: 2px solid var(--ix-38bdf8)');
    expect(b).toContain('outline-offset: 1px');
  });

  test('parity body div-preset-add-btn:focus-visible', () => {
    const div = body(selectorBlock('.div-preset-add-btn:focus-visible'));
    const task = body(selectorBlock('.task-preset-add-btn:focus-visible'));
    expect(task).toBe(div);
  });
});
