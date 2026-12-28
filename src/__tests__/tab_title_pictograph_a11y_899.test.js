import { it, describe, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(process.cwd(), 'src');
const app = readFileSync(join(root, 'App.jsx'), 'utf8');

const PICTO = /[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2460}-\u{24FF}\u{25A0}-\u{25FF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/u;

describe('tab title pictograph a11y 899', () => {
  it('prefiks judul tab dinamis bebas piktograf (teks deskriptif)', () => {
    const line = app.split('\n').find((l) => l.includes("const m = { busy:"));
    expect(line).toBeTruthy();
    expect(PICTO.test(line)).toBe(false);
    // prefiks deskriptif, bukan simbol mentah
    expect(line).toContain('[Aktif]');
    expect(line).toContain('[Koneksi lambat]');
  });

  it('guard visual: judul tab tak boleh kembali memakai simbol mentah di seluruh mappa', () => {
    const block = app.slice(app.indexOf('judul tab dinamis'), app.indexOf('Siklus 147'));
    expect(block).toContain('document.title');
    expect(PICTO.test(block)).toBe(false);
  });
});
