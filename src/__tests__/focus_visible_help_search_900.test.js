// Siklus 900 — guard fokus keyboard input pencarian shortcut OverlayHelp.
// Bug: .help-shortcut-search memakai outline:none yang meng-override global
// :focus-visible (spesifisitas + urutan file), dan :focus hanya border/bg —
// pengguna keyboard tak melihat indikator fokus di field pencarian bantuan.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(join(here, '../index.css'), 'utf8')

describe('focus_visible_help_search_900', () => {
  it('rule .help-shortcut-search:focus-visible dengan outline eksplisit ada', () => {
    expect(css).toMatch(/\.help-shortcut-search:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--teal\)/)
  })

  it('blok dasar .help-shortcut-search tidak lagi outline:none', () => {
    const m = css.match(/\.help-shortcut-search\s*\{([^}]*)\}/)
    expect(m).toBeTruthy()
    expect(m[1]).not.toContain('outline: none')
  })
})
