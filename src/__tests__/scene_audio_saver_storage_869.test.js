import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// Siklus 869 — guard: saver audio/ambience menulis localStorage nyata.
// Koreksi siklus 867: guard lama menganggap saveAudioVolume(null, …) "aman"
// (tulis eksplisit) — SALAH. Argumen null membuat saver return false TANPA
// menulis, jadi volume/ambience yang diubah user tidak pernah persist (pola
// sama dgn bug saver preset TaskBoard siklus 868). Semua saver kini
// (localStorage, …); loader tetap () membaca storage nyata.
const scene = readFileSync(resolve(__dirname, '../scene/OfficeScene.js'), 'utf8')
const app = readFileSync(resolve(__dirname, '../App.jsx'), 'utf8')
const modal = readFileSync(resolve(__dirname, '../components/SettingsModal.jsx'), 'utf8')
const spec = readFileSync(resolve(__dirname, '../scene/parts/sound_spec.js'), 'utf8')

describe('scene_audio_saver_storage_869', () => {
  it('saver scene & UI memakai localStorage, bukan null', () => {
    expect(scene).toMatch(/saveAudioVolume\(localStorage,/)
    expect(scene).toMatch(/saveAmbienceEnabled\(localStorage,/)
    expect(scene).toMatch(/saveAmbienceVolume\(localStorage,/)
    expect(app).toMatch(/saveAmbienceEnabled\(localStorage,/)
    expect(app).toMatch(/saveAmbienceVolume\(localStorage,/)
    expect(modal).toMatch(/saveAudioVolume\(localStorage,/)
    expect(modal).toMatch(/saveAmbienceEnabled\(localStorage,/)
    expect(modal).toMatch(/saveAmbienceVolume\(localStorage,/)
  })

  it('tidak ada sisa saver audio/ambience (null, …) di kode non-uji', () => {
    const strip = (s) => s.replace(/\/\/[^\n]*/g, '')
    for (const [name, src] of [['scene', scene], ['app', app], ['modal', modal]]) {
      const code = strip(src)
      expect(code, name).not.toMatch(/saveAudioVolume\(null,/)
      expect(code, name).not.toMatch(/saveAmbienceEnabled\(null,/)
      expect(code, name).not.toMatch(/saveAmbienceVolume\(null,/)
    }
  })

  it('saver tanpa storage tetap return false & tidak lempar (kontrak sound_spec)', () => {
    expect(spec).toMatch(/export function saveAudioVolume\(storage = \(typeof localStorage/)
    expect(spec).toMatch(/if \(!storage\) return false;/)
  })
})
