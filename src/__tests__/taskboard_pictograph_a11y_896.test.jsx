// Siklus 896 — a11y TaskBoard: emoji/piktograf tidak masuk nama aksesibel.
// Tombol "🔥 urgent", tombol fokus 🎯 (detail & kartu kanban), dan panah ↗
// wajib dibungkus aria-hidden karena aria-label/title sudah deskriptif.
import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const src = readFileSync(new URL('../components/TaskBoard.jsx', import.meta.url), 'utf8')
// komentar JS dikecualikan
const code = src.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')

const hiddenWrapped = (ch) => new RegExp(`<span aria-hidden="true">\\s*${ch}\\s*</span>`)

describe('taskboard_pictograph_a11y_896', () => {
  it('emoji 🔥 tombol urgent dibungkus aria-hidden', () => {
    expect(hiddenWrapped('🔥').test(code)).toBe(true)
    // tidak ada 🔥 yang tampil di luar span aria-hidden (JSX children)
    const withoutHidden = code.replace(/<span aria-hidden="true">\s*🔥\s*<\/span>/g, '')
    expect(withoutHidden.includes('🔥')).toBe(false)
  })

  it('emoji 🎯 tombol fokus dibungkus aria-hidden (semua kemunculan JSX)', () => {
    const withoutHidden = code.replace(/<span aria-hidden="true">\s*🎯\s*<\/span>/g, '')
    expect(withoutHidden.includes('🎯')).toBe(false)
    expect(hiddenWrapped('🎯').test(code)).toBe(true)
  })

  it('panah ↗ tombol fokus dibungkus aria-hidden', () => {
    const withoutHidden = code.replace(/<span aria-hidden="true">\s*↗\s*<\/span>/g, '')
    expect(withoutHidden.includes('↗')).toBe(false)
  })

  it('aria-label tombol urgent bebas piktograf', () => {
    expect(code.includes('aria-label={`Filter prioritas urgent (${priorityBreakdown.urgent} task)`}')).toBe(true)
    expect(/aria-label=\{?`?[^`"]*🔥/.test(code)).toBe(false)
  })
})
