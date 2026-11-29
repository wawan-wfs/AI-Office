import { describe, it, expect } from 'vitest';
import {
  CUSTOM_PRESET_STORAGE_KEY,
  CUSTOM_DIV_PRESET_STORAGE_KEY,
  loadCustomPresets,
  loadCustomDivPresets,
  saveCustomPresets,
  saveCustomDivPresets,
} from '../scene/parts/kanban_spec.js';

// Siklus 585 — guard dedup key gerbang persistensi preset kanban.
// Storage dengan key duplikat / entri rusak tidak boleh lolos mentah:
// key duplikat → React key ganda & getTagPreset/getDivisionPreset ambigu.

function fakeStorage(initial) {
  const store = new Map(Object.entries(initial || {}));
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
}

describe('preset storage gate dedup (585)', () => {
  it('loadCustomPresets membuang key duplikat (first wins) & entri rusak', () => {
    const raw = JSON.stringify([
      { key: 'custom-a', label: 'A1', tags: ['x'], icon: '🏷️', color: '#ff0000' },
      { key: 'custom-a', label: 'A2', tags: ['y'], icon: '🏷️', color: '#00ff00' },
      { key: 'custom-b', label: 'B', tags: ['z'], icon: '🏷️', color: '#0000ff' },
      null,
      { label: 'no tags' },
    ]);
    const out = loadCustomPresets(fakeStorage({ [CUSTOM_PRESET_STORAGE_KEY]: raw }));
    expect(out.map((p) => p.key)).toEqual(['custom-a', 'custom-b']);
    expect(out[0].tags).toEqual(['x']);
  });

  it('saveCustomPresets menulis hasil dedup', () => {
    const s = fakeStorage();
    saveCustomPresets(s, [
      { key: 'custom-a', label: 'A1', tags: ['x'] },
      { key: 'custom-a', label: 'A2', tags: ['y'] },
      { key: 'custom-b', label: 'B', tags: ['z'] },
    ]);
    const out = loadCustomPresets(s);
    expect(out.map((p) => p.key)).toEqual(['custom-a', 'custom-b']);
  });

  it('loadCustomDivPresets membuang key duplikat & entri rusak', () => {
    const raw = JSON.stringify([
      { key: 'div-x', label: 'X1', divisions: ['fe-dev'], icon: '🏢', color: '#ff0000' },
      { key: 'div-x', label: 'X2', divisions: ['be-api'], icon: '🏢', color: '#00ff00' },
      { key: 'div-y', label: 'Y', divisions: ['qa'], icon: '🏢', color: '#0000ff' },
      'garbage-string',
      {},
    ]);
    const out = loadCustomDivPresets(fakeStorage({ [CUSTOM_DIV_PRESET_STORAGE_KEY]: raw }));
    expect(out.map((p) => p.key)).toEqual(['div-x', 'div-y']);
    expect(out[0].divisions).toEqual(['fe-dev']);
  });

  it('saveCustomDivPresets menulis hasil dedup', () => {
    const s = fakeStorage();
    saveCustomDivPresets(s, [
      { key: 'div-x', label: 'X1', divisions: ['fe-dev'] },
      { key: 'div-x', label: 'X2', divisions: ['be-api'] },
      { key: 'div-y', label: 'Y', divisions: ['qa'] },
    ]);
    const out = loadCustomDivPresets(s);
    expect(out.map((p) => p.key)).toEqual(['div-x', 'div-y']);
  });
});
