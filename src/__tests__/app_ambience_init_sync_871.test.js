import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// Siklus 871 — guard paritas sinkronisasi state awal ambience saat scene
// (re)init. Bug: App.jsx hanya menyinkronkan muted & cyberpunk dari scene;
// ambienceEnabled & ambienceVolume tidak — UI App bisa drift dari state
// scene yang membaca localStorage nyata (pola drift siklus 866).
const src = readFileSync(resolve(__dirname, '../App.jsx'), 'utf8')

describe('app_ambience_init_sync_871', () => {
  it('setelah scene init, ambience enabled & volume ikut disinkronkan', () => {
    expect(src).toContain('sceneRef.current.isAmbienceEnabled) setAmbienceEnabled')
    expect(src).toContain('sceneRef.current.getAmbienceVolume) ')
    expect(src).toContain('setAmbienceVolume(v)')
  })

  it('sinkronisasi berada tepat di blok init scene (bukan di tempat lain)', () => {
    const block = src.slice(src.indexOf('setSceneReady(true)'), src.indexOf('window.__wfsSceneSelect'))
    expect(block).toContain('setAmbienceEnabled(!!sceneRef.current.isAmbienceEnabled())')
    expect(block).toContain('setAmbienceVolume(v)')
  })

  it('sinkronisasi mute lama tetap ada (tidak diregresi)', () => {
    expect(src).toContain('setMuted(!!sceneRef.current.isAudioMuted())')
  })
})
