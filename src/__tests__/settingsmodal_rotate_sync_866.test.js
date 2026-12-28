import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// Siklus 866 — guard konsistensi rotOn SettingsModal dengan sumber scene.
// Bug: modal Pengaturan mulai dengan "Putar otomatis: OFF" saat pertama dibuka
// tanpa pref tersimpan (autoRotatePrefOn hanya true bila pref '1'), padahal
// scene default-nya ON di GPU sehat — drift pola yang sama dengan bug
// ActionMenu siklus 864, kini memakai satu sumber autorotNoPrefDefault.
const src = readFileSync(resolve(__dirname, '../components/SettingsModal.jsx'), 'utf8')
const prefs = readFileSync(resolve(__dirname, '../lib/storage_prefs.js'), 'utf8')

describe('settingsmodal_rotate_sync_866', () => {
  it('rotOn awal mengikuti default scene satu sumber', () => {
    expect(src).toContain('hasRotPref ? autoRotatePrefOn : autorotNoPrefDefault')
    expect(src).toContain('hasStoredPref(PREF_AUTOROT_KEY)')
    expect(src).toContain('autorotNoPrefDefault')
  })

  it('tetap menyinkronkan dari scene sungguhan saat modal dibuka', () => {
    expect(src).toContain('setRotOn(v => (v === s.isAutoRotate() ? v : s.isAutoRotate()))')
  })

  it('autorotNoPrefDefault tersedia di storage_prefs (sumber tunggal)', () => {
    expect(prefs).toContain('export const autorotNoPrefDefault')
  })
})
