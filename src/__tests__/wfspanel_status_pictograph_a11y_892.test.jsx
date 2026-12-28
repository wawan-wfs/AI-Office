import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Siklus 892: piktograf dibersihkan dari pesan status dinamis WfsPanel.
// String status (cfgMsg, log chat) bebas emoji; emoji visual di JSX wajib aria-hidden.

const src = readFileSync(resolve(__dirname, '../components/WfsPanel.jsx'), 'utf8')

const PIKTO = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{2190}-\u{21FF}]/u

describe('wfspanel_status_pictograph_a11y_892', () => {
  it('string setCfgMsg / pushLog bebas piktograf', () => {
    const strings = src.match(/text: [^,}]+/g) || []
    const bad = strings.filter((s) => PIKTO.test(s))
    expect(bad, `string status berpiktograf: ${bad.join(' | ')}`).toEqual([])
  })

  it('setiap emoji visual langsung setelah tag dibungkus <span aria-hidden>', () => {
    const lines = src.split('\n')
    const bad = []
    for (const [i, l] of lines.entries()) {
      if (!PIKTO.test(l) || l.trim().startsWith('//') || l.trim().startsWith('*')) continue
      const stripped = l.replace(/<span aria-hidden="true">[^<]*<\/span>/g, '')
      if (PIKTO.test(stripped) && !/aria-hidden/.test(stripped.split(PIKTO)[0])) bad.push(l.trim())
    }
    expect(bad, `emoji visual tanpa aria-hidden: ${bad.join(' | ')}`).toEqual([])
  })
})
