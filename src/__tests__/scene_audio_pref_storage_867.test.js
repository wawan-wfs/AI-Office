import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// Siklus 867 — guard: pref audio/ambience scene dibaca dari localStorage nyata.
// Bug: OfficeScene memuat audioVolume/ambienceEnabled/ambienceVolume via
// load*(null) — argumen null MENONAKTIFKAN pembacaan storage (return default),
// jadi volume & ambience yang disimpan user hilang tiap scene (re)init dan UI
// (SettingsModal/HUD) tampil nilai default — drift pola bug siklus 864.
const scene = readFileSync(resolve(__dirname, '../scene/OfficeScene.js'), 'utf8')
const spec = readFileSync(resolve(__dirname, '../scene/parts/sound_spec.js'), 'utf8')

describe('scene_audio_pref_storage_867', () => {
  it('scene memuat volume & ambience dari storage nyata (tanpa argumen null)', () => {
    expect(scene).toContain('let audioVolume=loadAudioVolume()')
    expect(scene).toContain('let ambienceEnabled=loadAmbienceEnabled()')
    expect(scene).toContain('let ambienceVolume=loadAmbienceVolume()')
    // tidak ada lagi pemanggil loader audio/ambience dengan null di scene
    // (pengecualian baris komentar Siklus 867 — strip komentar dulu)
    const code = scene.replace(/\/\/[^\n]*/g, '')
    expect(code).not.toMatch(/loadAudioVolume\(null\)/)
    expect(code).not.toMatch(/loadAmbience(Enabled|Volume)\(null\)/)
  })

  it('saver menulis localStorage nyata (koreksi siklus 867 → 869)', () => {
    expect(scene).toMatch(/saveAudioVolume\(localStorage,/)
    expect(scene).toMatch(/saveAmbienceEnabled\(localStorage,/)
    expect(scene).toMatch(/saveAmbienceVolume\(localStorage,/)
  })

  it('load* tanpa storage tetap return default (kontrak sound_spec)', () => {
    expect(spec).toMatch(/export function loadAudioVolume\(storage = \(typeof localStorage/)
    expect(spec).toMatch(/if \(!storage\) return DEFAULT_/)
  })
})
