import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// Siklus 864 — guard sinkronisasi status rotasi otomatis di ActionMenu.
// Bug: menu ⚡ selalu tampil "Putar otomatis: OFF" saat pertama dibuka padahal
// kamera sedang auto-rotate (default scene ON di GPU sehat tanpa pref tersimpan).
const src = readFileSync(resolve(__dirname, '../components/ActionMenu.jsx'), 'utf8')
const prefs = readFileSync(resolve(__dirname, '../lib/storage_prefs.js'), 'utf8')

describe('actionmenu_rotate_sync_864', () => {
  it('rotOn awal mengikuti default scene satu sumber (siklus 865)', () => {
    expect(src).toContain('hasRotPref ? autoRotatePrefOn() : autorotNoPrefDefault()')
  })

  it('membaca pref tersimpan via hasStoredPref(PREF_AUTOROT_KEY)', () => {
    expect(src).toContain('hasStoredPref(PREF_AUTOROT_KEY)')
    expect(prefs).toContain('PREF_AUTOROT_KEY')
  })

  it('menyinkronkan rotOn dari scene sungguhan (isAutoRotate) saat mount', () => {
    expect(src).toContain('if (s && s.isAutoRotate) setRotOn(s.isAutoRotate())')
  })
})
