// Siklus 582 — guard React key terakhir dari field NAME data API (paritas 575/576):
// c.name/a.name objek bentuk sah API → key '[object Object]' duplikat →
// DOM swap/render aneh tanpa error. Kini ternormalisasi via normalizeClipText
// dengan prefix (c-/a-) mencegah benturan dgn key lain.
// Key internal yang AMAN (tidak diuji di sini): s.key/col.key/opt.key/team.key/
// preset.key (kategori literal), tag/k/icon/label (string statis), t.id
// OverlayHelp (kategori internal), a.id WfsPanel (id meta agen statis).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const read = (f) => readFileSync(new URL('../..' + f, import.meta.url), 'utf8')

describe('React key dari field name data API ternormalisasi (582)', () => {
  it('Dashboard: key container dari c.name ternormalisasi', () => {
    const src = read('/src/components/Dashboard.jsx')
    expect(src).not.toMatch(/key=\{c\.name\}/)
    expect(src).toContain('key={`c-${normalizeClipText(c.name)}`}')
  })

  it('TeamStats: key container dari c.name ternormalisasi', () => {
    const src = read('/src/components/TeamStats.jsx')
    expect(src).not.toMatch(/key=\{c\.name\}/)
    expect(src).toContain('key={`c-${normalizeClipText(c.name)}`}')
  })

  it('ProjectPanel: key sandbox agent dari a.name ternormalisasi', () => {
    const src = read('/src/components/ProjectPanel.jsx')
    expect(src).not.toMatch(/key=\{a\.name\}/)
    expect(src).toContain('key={`a-${normalizeClipText(a.name)}`}')
  })

  it('anti-regresi: tidak ada lagi key={x.name} mentah di komponen mana pun', () => {
    const files = [
      '/src/components/Dashboard.jsx',
      '/src/components/TeamStats.jsx',
      '/src/components/ProjectPanel.jsx',
    ]
    for (const f of files) {
      expect(read(f), `${f} masih memakai key={x.name} mentah`).not.toMatch(/key=\{\w+\.name\}/)
    }
  })
})
