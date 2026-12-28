// Guard siklus 889 — teks <option> dropdown bebas piktograf/emoji.
// Screen reader membaca isi option secara mentah; emoji di DATE_RANGE_PRESETS
// (📅 ☀️ ⏮️ 🗓️ 📆 ⚙️) dan SORT_OPTIONS (🕒 ⏳ ✏️ 🔥 🔤 👤) tidak boleh
// lagi masuk teks option di TaskBoard.jsx.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, '..', 'components', 'TaskBoard.jsx'), 'utf8');

// Ekstrak seluruh blok map() yang merender <option> (rentang waktu & urutan).
const optionBlocks = src.match(/\{(?:DATE_RANGE_PRESETS|SORT_OPTIONS)\.map\(opt => \(?[\s\S]*?\)\)\}/g) || [];

const PICTOGRAPH = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{2934}\u{2935}]/u;

describe('option_pictograph_a11y_889', () => {
  it('dua blok map option ditemukan di TaskBoard', () => {
    expect(optionBlocks.length).toBe(2);
  });

  it('teks option tidak menyisipkan opt.icon (piktograf) — hanya shortLabel/label + angka', () => {
    for (const block of optionBlocks) {
      // Hanya boleh merender properti non-ikon di TEKS option: shortLabel, label, dateStats.
      const body = block.replace(/<option[\s\S]*?>/, '<option>');
      expect(body).not.toMatch(/\bopt\.icon\b/);
      // Teks literal JSX di dalam blok bebas emoji.
      const literals = body.match(/>\s*[^<{}]*\s*</g) || [];
      for (const lit of literals) expect(lit).not.toMatch(PICTOGRAPH);
    }
  });
});
