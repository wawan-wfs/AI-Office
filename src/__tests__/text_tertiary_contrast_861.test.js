// Siklus 861 — kontras teks tersier: --text-tertiary dinaikkan dari alpha 0.55
// ke 0.62 (WCAG AA 4.5:1 → >=7:1 di latar gelap inti #0a1226).
import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')

describe('kontras --text-tertiary (siklus 861)', () => {
  it('token dasar memakai alpha 0.62', () => {
    expect(css).toContain('--text-tertiary: rgba(255, 255, 255, 0.62);')
    expect(css).not.toContain('--text-tertiary: rgba(255, 255, 255, 0.55);')
  })

  it('blok prefers-contrast tetap upgrade ke #c9cfde', () => {
    const pc = css.slice(css.indexOf('@media (prefers-contrast: more)'))
    expect(pc).toContain('--text-tertiary: #c9cfde')
  })

  it('nilai kontras terukur >= 7:1 di latar inti (kalkulasi luminansi WCAG)', () => {
    const lum = (c) => {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
    }
    const blend = (a, alpha, b) => a.map((x, i) => alpha * x + (1 - alpha) * b[i])
    const ratio = (c1, c2) => {
      const [l1, l2] = [lum(c1), lum(c2)].sort((a, b) => b - a)
      return (l1 + 0.05) / (l2 + 0.05)
    }
    const fg = blend([255, 255, 255], 0.62, [10, 18, 38]) // #0a1226
    expect(ratio(fg, [10, 18, 38])).toBeGreaterThanOrEqual(7)
    expect(ratio(fg, [16, 24, 46])).toBeGreaterThanOrEqual(6.5) // latar panel lebih terang
  })
})
