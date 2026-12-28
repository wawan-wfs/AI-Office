import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Siklus 870 — bug fallback volume ambience di SettingsModal: fallback tanpa
// scene menulis `nextVol` (undefined) → localStorage berisi JSON "undefined-ish"
// nilai invalid, loader nanti menolak & preferensi hilang. Harus menulis `next`.

const file = readFileSync(resolve(process.cwd(), 'src/components/SettingsModal.jsx'), 'utf8');

describe('settingsmodal ambience fallback 870', () => {
  it('tidak ada lagi referensi variabel hantu nextVol', () => {
    expect(file).not.toMatch(/\bnextVol\b/);
  });

  it('fallback handleAmbienceVolChange menulis nilai next yang sama dgn scene path', () => {
    const m = file.match(/handleAmbienceVolChange[\s\S]{0,900}/);
    expect(m).toBeTruthy();
    expect(m[0]).toMatch(/saveAmbienceVolume\(localStorage, next\)/);
  });
});
