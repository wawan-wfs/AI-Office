// Siklus 895: emoji judul kartu ShConsole (🪵 Container Logs, 🌿 Git) & tombol
// Papan Kanban AgentInspector (📋) wajib aria-hidden; nama aksesibel bebas piktograf.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const PK = String.fromCodePoint(0x1fab5) + '\\ufe0f?' // 🪵
const HG = String.fromCodePoint(0x1f33f) + '\\ufe0f?' // 🌿
const CB = String.fromCodePoint(0x1f4cb) + '\\ufe0f?' // 📋

const sh = readFileSync(resolve(__dirname, '../components/ShConsole.jsx'), 'utf8')
const ai = readFileSync(resolve(__dirname, '../components/AgentInspector.jsx'), 'utf8')

describe('shconsole_titles_pictograph_a11y_895', () => {
  it('judul 🪵 Container Logs dan 🌿 Git dibungkus span aria-hidden', () => {
    expect(sh).toContain('<span aria-hidden="true">🪵</span> Container Logs')
    expect(sh).toContain('<span aria-hidden="true">🌿</span> Git')
  })
  it('tidak ada emoji judul kartu tanpa aria-hidden', () => {
    const bare = new RegExp(PK + '(?!\\s*<|\\s*`)')
    expect(bare.test(sh.replace(/<span aria-hidden="true">🪵<\/span>/g, ''))).toBe(false)
  })
})

describe('agentinspector_kanban_pictograph_a11y_895', () => {
  it('aria-label tombol Papan Kanban bebas emoji 📋', () => {
    for (const m of ai.matchAll(/aria-label=\{`([^`]*)`\}/g)) {
      expect(new RegExp(CB).test(m[1])).toBe(false)
    }
  })
  it('emoji 📋 visual dibungkus span aria-hidden', () => {
    expect(ai).toContain('<span aria-hidden="true">📋</span> Papan Kanban')
  })
})
