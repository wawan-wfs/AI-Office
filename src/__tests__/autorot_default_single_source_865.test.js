import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// Siklus 865 — guard default auto-rotate scene SATU SUMBER.
// Siklus 864 memperbaiki bug "menu ⚡ selalu tampil OFF" dengan menebak default
// scene (selalu ON) di ActionMenu. Siklus 865 mengekstrak ekspresi default
// (ON kecuali GPU low-quality / prefers-reduced-motion) ke
// storage_prefs.autorotNoPrefDefault dan memakainya di ActionMenu SEKALIGUS
// OfficeScene — tidak ada lagi dua sumber kebenaran yang bisa drift.
const menu = readFileSync(resolve(__dirname, '../components/ActionMenu.jsx'), 'utf8')
const scene = readFileSync(resolve(__dirname, '../scene/OfficeScene.js'), 'utf8')
const prefs = readFileSync(resolve(__dirname, '../lib/storage_prefs.js'), 'utf8')

describe('autorot_default_single_source_865', () => {
  it('helper satu sumber ada di storage_prefs', () => {
    expect(prefs).toContain('export const autorotNoPrefDefault')
    expect(prefs).toContain('prefers-reduced-motion: reduce')
    expect(prefs).toContain('lowQuality === true')
  })

  it('ActionMenu memakai helper satu sumber (bukan tebakan true statis)', () => {
    expect(menu).toContain('autorotNoPrefDefault')
    expect(menu).toContain('hasRotPref ? autoRotatePrefOn() : autorotNoPrefDefault()')
    expect(menu).not.toContain(': true)')
  })

  it('OfficeScene memakai helper satu sumber untuk default autoRot', () => {
    expect(scene).toContain('autorotNoPrefDefault({lowQuality:__quality.low})')
    expect(scene).toContain('autorotNoPrefDefault({lowQuality:__quality.low});')
  })
})
