// Siklus 752: displayName FloorNavigator SATU SUMBER labelName — 'WAHYU FS'
// dulu dirender 'Wahyu Fs' (NAME_CASE manual + toLowerCase sendiri, akronim
// 'FS' tidak di-upcase) → drift vs nameplate 3D/AgentInspector ('Wahyu FS').
import { describe, it, expect } from 'vitest'
import { labelName } from '../scene/parts/label_spec.js'
import { readFileSync } from 'node:fs'

describe('floor navigator display name satu sumber (752)', () => {
  it('WAHYU FS → Wahyu FS (akronim FS utuh)', () => {
    expect(labelName('WAHYU FS')).toBe('Wahyu FS')
  })
  it('komponen FloorNavigator tanpa NAME_CASE manual & memakai labelName', () => {
    const src = readFileSync(new URL('../components/FloorNavigator.jsx', import.meta.url), 'utf8')
    expect(src).not.toContain('const NAME_CASE')
    expect(src).toContain('labelName(')
  })
})
