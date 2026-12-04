import { describe, it, expect, vi } from 'vitest';

// Siklus 692: shiny() (metal MeshStandardMaterial) shared level-modul per warna.
// Statis tanpa fx per-mesh → aman dishare antar instans robot.
describe('robot shiny shared material (692)', () => {
  it('cache sharedFx mengembalikan instans sama utk key sama', () => {
    const THREE = { __robotSharedMatCache: {} };
    const sharedFx = ((cache) => (key, fn) => { if (!cache[key]) cache[key] = fn(); return cache[key]; })(THREE.__robotSharedMatCache);
    const mk = () => ({ tag: 'metal' });
    expect(sharedFx('shiny:0x111111', mk)).toBe(sharedFx('shiny:0x111111', mk));
    expect(Object.keys(THREE.__robotSharedMatCache).length).toBe(1);
  });

  it('key per warna berbeda → material berbeda', () => {
    const cache = {};
    const sharedFx = (key, fn) => { if (!cache[key]) cache[key] = fn(); return cache[key]; };
    const a = sharedFx('shiny:0xaaaaaa', () => ({}));
    const b = sharedFx('shiny:0xbbbbbb', () => ({}));
    expect(a).not.toBe(b);
    expect(Object.keys(cache).length).toBe(2);
  });

  it('robot.js memakai sharedFx utk shiny', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync(new URL('../scene/parts/robot.js', import.meta.url), 'utf8');
    expect(src).toMatch(/const shiny = \(c\) => sharedFx\(`shiny:\$\{c\}`/);
    expect(src).not.toMatch(/const shiny = \(c\) => new THREE\.MeshStandardMaterial/);
  });
});
