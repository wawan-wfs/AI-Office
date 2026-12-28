// Siklus 872: neon pref TIDAK boleh dihapus saat scene init
// Regresi: blok `clearNeonPref(); cyberpunkMode=false;` (sisa commit 4e17450,
// diganti nama clearNeonPref di siklus 347) menghapus wfs_neon user SETIAP
// refresh & memaksa mode terang — persis bug yang sudah difix di siklus 59.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(process.cwd(), 'src')
const scene = readFileSync(join(root, 'scene/OfficeScene.js'), 'utf8')

describe('siklus 872 — neon pref tidak dihapus saat scene init', () => {
  it('OfficeScene tidak memanggil clearNeonPref (blok hapus-pref hilang permanen)', () => {
    expect(scene.includes('clearNeonPref')).toBe(false)
  })

  it('OfficeScene tidak me-reset cyberpunkMode = false di module scope', () => {
    expect(scene.includes('cyberpunkMode = false')).toBe(false)
    expect(scene.includes('cyberpunkMode=false')).toBe(false)
  })

  it('neon tersimpan diterapkan saat init (if (cyberpunkMode) __neon.toggle())', () => {
    expect(scene.includes('let cyberpunkMode = neonPrefOn()')).toBe(true)
    expect(scene.includes('if (cyberpunkMode) __neon.toggle()')).toBe(true)
  })
})
