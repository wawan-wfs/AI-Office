// Guard siklus 887 — piktograf tak lagi masuk nama aksesibel (aria-label) di ShConsole & AgentInspector.
// Pola siklus 885 diperluas: emoji di aria-label = dibaca ganda/mentah oleh screen reader;
// emoji visual dibungkus aria-hidden, aria-label berisi teks murni.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const SRC = join(process.cwd(), 'src', 'components')
const PIKTO = /[\u2190-\u21FF\u2300-\u23FF\u25A0-\u27BF\u2B00-\u2BFF\u{1F300}-\u{1FAFF}\u{FE0F}]/u

function readComponent(name) {
  return readFileSync(join(SRC, name), 'utf8')
}

describe('piktograf tidak ada di aria-label (887)', () => {
  it('ShConsole.jsx: tidak ada piktograf di dalam aria-label="..."', () => {
    const src = readComponent('ShConsole.jsx')
    const labels = [...src.matchAll(/aria-label=(?:"([^"]*)"|`([^`]*)`|\{`([^`]*)`\))/g)]
    expect(labels.length).toBeGreaterThan(5)
    for (const m of labels) {
      const v = m[1] ?? m[2] ?? m[3] ?? ''
      expect(v, `aria-label mengandung piktograf: ${v}`).not.toMatch(PIKTO)
    }
  })

  it('AgentInspector.jsx: tidak ada piktograf di dalam aria-label="..."', () => {
    const src = readComponent('AgentInspector.jsx')
    const labels = [...src.matchAll(/aria-label="([^"]*)"/g)]
    expect(labels.length).toBeGreaterThan(1)
    for (const m of labels) {
      expect(m[1], `aria-label mengandung piktograf: ${m[1]}`).not.toMatch(PIKTO)
    }
  })

  it('seluruh komponen: aria-label tak mengandung piktograf klasik (⬆ ⟳ ⏹ ▶ 🖥️)', () => {
    const klasik = /[\u2190-\u21FF\u25A0-\u27BF]|[\u{1F300}-\u{1FAFF}]/u
    for (const f of readdirSync(SRC)) {
      if (!f.endsWith('.jsx')) continue
      const src = readFileSync(join(SRC, f), 'utf8')
      for (const m of src.matchAll(/aria-label="([^"]*)"/g)) {
        expect(m[1], `${f}: ${m[1]}`).not.toMatch(klasik)
      }
    }
  })

  it('ShConsole: emoji visual (▶ ⟳ ⏹ ⬆ 📁 📄) dibungkus aria-hidden di JSX', () => {
    const src = readComponent('ShConsole.jsx')
    for (const em of ['⟳', '⏹', '▶', '⬆', '📁', '📄']) {
      for (const m of src.matchAll(new RegExp(`${em}`, 'g'))) {
        const idx = m.index
        const before = src.slice(Math.max(0, idx - 40), idx)
        expect(before, `emoji ${em} pada offset ${idx} tidak dalam aria-hidden`).toMatch(/aria-hidden="true">[a-z ]?$/i)
      }
    }
  })
})
