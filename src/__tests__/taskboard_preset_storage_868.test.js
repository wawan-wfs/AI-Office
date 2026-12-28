// Siklus 868 — preset task & divisi kustom TaskBoard persisten.
// Dulu: loadCustomPresets(null)/loadCustomDivPresets(null) di TaskBoard —
// argumen null MENIMPA default storage (localStorage), jadi loader selalu
// return [] dan saver saveCustom*(null,…) diam-diam gagal menulis (false).
// Preset kustom user hilang tiap remount. Pola bug siklus 864/867.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  loadCustomPresets, saveCustomPresets,
  loadCustomDivPresets, saveCustomDivPresets,
  CUSTOM_PRESET_STORAGE_KEY, CUSTOM_DIV_PRESET_STORAGE_KEY,
} from '../scene/parts/kanban_spec.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const tb = readFileSync(join(root, 'src', 'components', 'TaskBoard.jsx'), 'utf8')

describe('preset kustom TaskBoard persisten (868)', () => {
  it('loader TaskBoard membaca localStorage nyata (tanpa argumen null)', () => {
    expect(tb).toMatch(/useState\(\(\) => loadCustomPresets\(\)\)/)
    expect(tb).toMatch(/useState\(\(\) => loadCustomDivPresets\(\)\)/)
    expect(tb).not.toMatch(/loadCustomPresets\(null\)/)
    expect(tb).not.toMatch(/loadCustomDivPresets\(null\)/)
  })

  it('saver TaskBoard menulis ke localStorage eksplisit', () => {
    expect(tb).not.toMatch(/saveCustomPresets\(null,/)
    expect(tb).not.toMatch(/saveCustomDivPresets\(null,/)
    expect(tb).toMatch(/saveCustomPresets\(localStorage,/)
    expect(tb).toMatch(/saveCustomDivPresets\(localStorage,/)
  })

  it('kontrak loader/saver dengan storage nyata', () => {
    const store = new Map()
    const ls = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)) },
    }
    const preset = [{ key: 'k1', label: 'Bug', icon: '⚡', color: '#38bdf8', tags: ['x'], desc: 'd', isCustom: true }]
    const divPreset = [{ key: 'k2', label: 'Tim X', icon: '🏢', color: '#38bdf8', divisions: ['frontend'], desc: 'd', isCustom: true }]
    expect(saveCustomPresets(ls, preset)).toBe(true)
    expect(loadCustomPresets(ls)).toHaveLength(1)
    expect(saveCustomDivPresets(ls, divPreset)).toBe(true)
    expect(loadCustomDivPresets(ls)).toHaveLength(1)
    expect(CUSTOM_PRESET_STORAGE_KEY).toBeTruthy()
    expect(CUSTOM_DIV_PRESET_STORAGE_KEY).toBeTruthy()
  })
})
