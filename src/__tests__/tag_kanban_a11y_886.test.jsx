import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'

// Guard siklus 886 — tag kanban interaktif (role="button") punya nama aksesibel.
// Dulu badge tag hanya punya `title` (tooltip hover) — screen reader membaca
// teks mentah "#tag" tanpa konteks aksi; kini aria-label deskriptif dan
// tanda "#" dibungkus aria-hidden agar tidak dibaca mentah.
const src = readFileSync('src/components/TaskBoard.jsx', 'utf8')

describe('tag kanban a11y (siklus 886)', () => {
  it('setiap tag interaktif punya aria-label "Filter task berdasarkan tag #..."', () => {
    // Kartu kanban & baris list memakai aria-label sebelum tag penutup '>'?
    // Pola teks paling andal: aria-label mengikuti onKeyDown pada span tag.
    const spans = src.match(/aria-label=\{`Filter task berdasarkan tag #\$\{normalizeClipText\(tg\.label\)\}`\}/g) || []
    // 2 span tag + 1 chip detail = 3
    expect(spans.length).toBe(3)
  })

  it('tanda "#" visual dibungkus aria-hidden (tidak dibaca mentah oleh AT)', () => {
    expect(src).toContain('<span aria-hidden="true">#</span>')
    // tidak ada lagi "#{tg.label}" telanjang di kedua cabang tag
    expect(src).not.toMatch(/>\s*#\{tg\.label\}/)
  })
})
