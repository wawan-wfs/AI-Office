import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Siklus 891: teks panduan OverlayHelp bebas piktograf.
// Screen reader membaca langkah panduan apa adanya — emoji (🔍＋ 💬 ⚡ ＋ ⏸ ▶)
// di dalam kalimat dibaca mentah tanpa konteks tombol. Teks kini deskriptif murni;
// emoji visual tersisa di komponen ini (✕ tombol tutup) wajib aria-hidden.

const src = readFileSync(resolve(__dirname, '../components/OverlayHelp.jsx'), 'utf8')

const PIKTO = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{2190}-\u{21FF}]/u

describe('overlayhelp_pictograph_a11y_891', () => {
  it('teks langkah panduan (STEPS) tidak mengandung piktograf', () => {
    const texts = src.match(/text: '[^']*'/g) || []
    const bad = texts.filter((t) => PIKTO.test(t))
    expect(bad, `teks panduan berpiktograf: ${bad.join(' | ')}`).toEqual([])
  })

  it('emoji visual di JSX dibungkus <span aria-hidden>', () => {
    const lines = src.split('\n')
    const bad = []
    for (const l of lines) {
      if (!PIKTO.test(l) || l.trim().startsWith('//') || l.trim().startsWith('*')) continue
      const stripped = l.replace(/<span aria-hidden="true">[^<]*<\/span>/g, '')
      if (PIKTO.test(stripped) && !/aria-hidden/.test(stripped.split(PIKTO)[0])) bad.push(l.trim())
    }
    expect(bad, `emoji visual tanpa aria-hidden: ${bad.join(' | ')}`).toEqual([])
  })
})
