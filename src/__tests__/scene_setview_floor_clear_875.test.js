import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'

// Siklus 875: setView('l1'/'l2'/'l3') wajib paritas dgn focusFloor/focusTeam —
// membatalkan seleksi agen & membersihkan sph.__saved. Dulu hanya cabang
// iso/front/top yang membersihkan (fix parsial siklus 3215): shortcut lantai
// App.jsx (setView('lN')) & fallback handleFloorSelect meninggalkan cincin
// seleksi menyala + __saved yatim di sudut kamera lantai baru.
const here = fileURLToPath(new URL('.', import.meta.url))
const OS_SRC = resolve(here, '../../src/scene/OfficeScene.js')
const src = readFileSync(OS_SRC, 'utf8')

// Ambil blok setView sampai akhir cabang lantai (siklus 876: cabang
// iso/front/top kedua & restore __saved mati sudah dihapus).
const m = src.match(/setView: \(name\) => \{[\s\S]*?if\(name==='l3'\|\|name==='floor3'\)\{[^\n]*\}/)
const setViewBody = m ? m[0] : ''

describe('setView lantai membersihkan seleksi & __saved (siklus 875)', () => {
  it('blok setView ditemukan di OfficeScene.js', () => {
    expect(setViewBody).not.toBe('')
  })

  it('pembatalan seleksi agen terjadi SEBELUM cabang lantai l1/l2/l3', () => {
    const clear = 'if(selectedIdx!==-1){selectedIdx=-1;applySelected();if(onSelectAgent)onSelectAgent(null);}'
    const idxClear = setViewBody.indexOf(clear)
    const idxFloor = setViewBody.indexOf("if(name==='l1'||name==='floor1')")
    expect(idxClear).toBeGreaterThanOrEqual(0)
    expect(idxFloor).toBeGreaterThan(idxClear)
  })

  it('sph.__saved dibersihkan untuk jalur lantai (delete sebelum cabang l1)', () => {
    const idxDel = setViewBody.indexOf('delete sph.__saved;')
    const idxFloor = setViewBody.indexOf("if(name==='l1'||name==='floor1')")
    expect(idxDel).toBeGreaterThanOrEqual(0)
    expect(idxFloor).toBeGreaterThan(idxDel)
  })

  it('fokus agen (focusAgentRoot) TETAP membuat snapshot __saved via saveCam', () => {
    // Jalur fokus agen tidak boleh kehilangan saveCam — clear hanya milik setView.
    expect(src).toContain('saveCam(sph);')
  })
})
