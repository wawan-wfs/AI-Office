import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

// Kontrak: token alpha pemisah presence = 0.45 (siklus 862)
test('ticker-presence-sep alpha 0.45 (862)', () => {
  assert.match(css, /\.ticker \.ticker-presence-sep \{ color: rgba\(255, 255, 255, 0\.45\); margin: 0 1px; \}/);
});

// Tidak ada lagi alpha 0.28 pada pemisah
test('tidak ada sisa alpha 0.28 pada presence-sep (862)', () => {
  assert.ok(!/ticker-presence-sep[^}]*0\.28/.test(css));
});

// Kalkulasi WCAG: rgba a pada komposit bg ticker vs bg komposit ≥ 4.5:1
test('kontras WCAG presence-sep >= 4.5:1 (862)', () => {
  const mix = (fgA, fg, bg) => fgA * fg + (1 - fgA) * bg;
  const bg = [0.65 * 6 + 0.35 * 10, 0.65 * 12 + 0.35 * 18, 0.65 * 24 + 0.35 * 38];
  const fg = bg.map(c => mix(0.45, 255, c));
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a);
  const ratio = (l1 + 0.05) / (l2 + 0.05);
  assert.ok(ratio >= 4.5, `kontras ${ratio.toFixed(2)} < 4.5`);
});
