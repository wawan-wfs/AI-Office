// @vitest-environment jsdom
// Guard siklus 855 — badge metadata kanban (file/QA/+N tag) punya nama aksesibel.
// Dulu badge hanya punya `title` (tooltip hover) — screen reader membaca
// "📁 3" / "+2" tanpa konteks; emoji & angka juga dibaca mentah.
// Kini setiap badge punya aria-label deskriptif & ikon dibungkus aria-hidden.
import React from 'react'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard'

afterEach(cleanup)

// Buka panel task via event global (pola lintasan nyata App).
const openBoard = () => {
  render(<TaskBoard />)
  window.dispatchEvent(new CustomEvent('wfs-open-task-board', { detail: {} }))
}

describe('kanban badge metadata — nama aksesibel (siklus 855)', () => {
  it('badge file memakai aria-label "N file dihasilkan" dan emoji tersembunyi dari AT', () => {
    // Verifikasi kontrak via sumber (render kartu butuh data API penuh —
    // guard ini mengunci pola markup di TaskBoard.jsx).
    const src = require('fs').readFileSync('src/components/TaskBoard.jsx', 'utf8')
    const fileBadges = src.match(/className="kanban-file-badge"[^>]*/g) || []
    expect(fileBadges.length).toBeGreaterThanOrEqual(3)
    fileBadges.forEach(b => {
      expect(b).toContain('aria-label=')
      expect(b).toContain('file dihasilkan')
    })
    // Emoji ikon dibungkus aria-hidden (tidak dibaca mentah "folder emoji")
    expect(src).toContain('<span aria-hidden="true">📁</span>')
  })

  it('badge QA memakai aria-label "Ada ulasan QA"', () => {
    const src = require('fs').readFileSync('src/components/TaskBoard.jsx', 'utf8')
    const qaBadges = src.match(/className="kanban-qa-badge"[^>]*/g) || []
    expect(qaBadges.length).toBeGreaterThanOrEqual(3)
    qaBadges.forEach(b => {
      expect(b).toContain('aria-label="Ada ulasan QA"')
    })
    expect(src).toContain('<span aria-hidden="true">💬</span>')
  })

  it('badge +N tag memakai aria-label berisi daftar tag tersembunyi', () => {
    const src = require('fs').readFileSync('src/components/TaskBoard.jsx', 'utf8')
    const moreBadges = src.match(/className="kanban-tag-badge-more"[\s\S]{0,400}?>\s*<span aria-hidden/g) || []
    expect(moreBadges.length).toBe(2)
    expect(src).toContain('tag lagi:')
    expect(src).toMatch(/aria-label=\{`\+\$\{badges\.tags\.length - 2\} tag lagi/)
    expect(src).toMatch(/aria-label=\{`\+\$\{rowBadges\.tags\.length - 3\} tag lagi/)
  })

  it('komponen tetap render tanpa crash (smoke)', () => {
    render(<TaskBoard />)
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    expect(document.body.textContent.length).toBeGreaterThan(0)
  })
})
