// Siklus 894: emoji 🖥 di baris HOST Dashboard & TeamStats wajib aria-hidden (nama aksesibel bebas piktograf)
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const PK = String.fromCodePoint(0x1f5a5) + '\ufe0f?' // 🖥 (variation selector opsional)
const files = [
  resolve(__dirname, '../components/Dashboard.jsx'),
  resolve(__dirname, '../components/TeamStats.jsx'),
]

describe('hostline_pictograph_a11y_894', () => {
  for (const f of files) {
    const src = readFileSync(f, 'utf8')
    it(`${f.split('/').pop()}: emoji host dibungkus aria-hidden`, () => {
      expect(src).toMatch(new RegExp(`<span aria-hidden="true">\\s*${PK}\\s*</span>`))
      // tidak ada emoji host yang tidak dibungkus aria-hidden
      const bare = src.replace(new RegExp(`<span aria-hidden="true">\\s*${PK}\\s*</span>`, 'g'), '')
      expect(bare).not.toMatch(new RegExp(PK))
    })
  }
})
