import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

// Siklus 897 — guard pictograph a11y: simbol di TaskBoard (tombol Kembali ←,
// Filter Divisi 🔍, ikon prioritas detail), ShConsole (⚠ error & stream
// terputus), ActivityLog (✓ Tersalin) harus aria-hidden agar tidak masuk
// nama aksesibel screen reader.

const read = (...p) => fs.readFileSync(path.resolve(__dirname, '..', ...p), 'utf8')

describe('pictograph a11y siklus 897', () => {
  const tb = read('components', 'TaskBoard.jsx')
  const sc = read('components', 'ShConsole.jsx')
  const al = read('components', 'ActivityLog.jsx')

  it('TaskBoard: panah Kembali, 🔍 Filter Divisi, ikon prioritas detail dibungkus aria-hidden', () => {
    expect(tb).toContain('<span aria-hidden="true">← </span>Kembali')
    expect(tb).toContain('<span aria-hidden="true">🔍 </span>Filter Divisi')
    expect(tb).toMatch(/<span aria-hidden="true">\{getTaskPriorityInfo\(sel\.priority\)\.icon\} <\/span>/)
  })

  it('ShConsole: ⚠ pada role=alert dan status stream terputus dibungkus aria-hidden', () => {
    expect(sc).toMatch(/role="alert"><span aria-hidden="true">⚠ <\/span>\{err\}/)
    expect(sc).toContain('<span aria-hidden="true">⚠ </span>Stream log terputus')
  })

  it('ActivityLog: ✓ Tersalin dibungkus aria-hidden', () => {
    expect(al).toMatch(/<span aria-hidden="true">✓ <\/span>Tersalin/)
  })

  it('tidak ada lagi emoji/panah mentah pada baris JSX yang diubah', () => {
    expect(tb).not.toMatch(/>← Kembali</)
    expect(tb).not.toMatch(/>\s*🔍 Filter Divisi/)
    expect(sc).not.toMatch(/role="alert">⚠ /)
    expect(sc).not.toMatch(/>\s*⚠ Stream log terputus/)
    expect(al).not.toContain("'Tersalin ✓'")
  })
})
