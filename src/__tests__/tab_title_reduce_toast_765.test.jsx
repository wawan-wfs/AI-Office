// Siklus 765 — fokus visual dua permukaan kecil yang sering terlewat:
// 1) toast di bawah dock memakai `animation: fadeUp ... both` — di pengguna
//    prefers-reduced-motion blok konsolidasi menaikkan duration ke .001ms &
//    delay ke 0s; keyframe fadeUp berakhir di opacity 1 sehingga toast tetap
//    TERLIHAT. Guard regresi: blok konsolidasi wajib mempertahankan
//    `animation-delay: 0s !important` (764) dan keyframe fadeUp wajib
//    berakhir opacity 1 — tanpa ini toast bisa tersembunyi permanen.
// 2) judul tab dinamis (App.jsx): satu sumber, satu baris, berakhiran
//    '— WFS Project HQ', tanpa karakter kontrol/newline (anti-poisoning).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('siklus 765 — toast reduce-motion & judul tab', () => {
  it('toast berakhir terlihat di reduce-motion (fadeUp → opacity 1, delay 0)', () => {
    const css = readFileSync(join(root, 'index.css'), 'utf8');
    const toastRule = css.match(/\.toast\s*\{[^}]*\}/);
    expect(toastRule).toBeTruthy();
    expect(toastRule[0]).toContain('fadeUp');
    // blok konsolidasi reduced-motion wajib menaikkan delay ke 0s agar
    // fill-mode backwards tidak memegang frame `from` (opacity 0).
    expect(css).toContain('animation-delay: 0s !important');
    // keyframe fadeUp: frame akhir opacity 1 — toast berakhir TERLIHAT.
    const kf = css.match(/@keyframes fadeUp\s*\{[\s\S]*?\n\}/);
    expect(kf).toBeTruthy();
    expect(kf[0]).toMatch(/to\s*\{\s*opacity:\s*1/);
  });

  it('judul tab dinamis satu baris dan berakhiran nama base', () => {
    const app = readFileSync(join(root, 'App.jsx'), 'utf8');
    const line = app.split('\n').find((l) => l.includes('document.title ='));
    expect(line).toBeTruthy();
    expect(line).toContain('${base}'); // satu sumber base, tanpa string duplikat
    const baseLine = app.split('\n').find((l) => l.includes("const base = 'WFS Project HQ'"));
    expect(baseLine).toBeTruthy();
    expect(line.includes('\\n')).toBe(false);
  });
});
