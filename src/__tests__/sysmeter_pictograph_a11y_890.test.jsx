import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Siklus 890: piktograf dibersihkan dari nama aksesibel SysMeter.
// Emoji visual di JSX wajib dibungkus aria-hidden; aria-label wajib teks murni.

const src = readFileSync(resolve(__dirname, '../components/SysMeter.jsx'), 'utf8')

const PIKTO = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{2190}-\u{21FF}]/u

describe('sysmeter_pictograph_a11y_890', () => {
  it('aria-label tidak mengandung piktograf', () => {
    const labels = src.match(/aria-label=\{?[`"'][^`"']*[`"']/g) || []
    const bad = labels.filter((l) => PIKTO.test(l))
    expect(bad, `aria-label berpiktograf: ${bad.join(' | ')}`).toEqual([])
  })

  it('setiap emoji visual langsung setelah tag dibungkus <span aria-hidden>', () => {
    // emoji yang muncul di teks JSX harus didahului aria-hidden span pembuka pada baris sama
    const lines = src.split('\n')
    const bad = []
    for (const [i, l] of lines.entries()) {
      if (!PIKTO.test(l) || l.trim().startsWith('//') || l.trim().startsWith('*')) continue
      // abaikan emoji yang sudah di dalam span aria-hidden
      const stripped = l.replace(/<span aria-hidden="true">[^<]*<\/span>/g, '')
      if (PIKTO.test(stripped) && !/aria-hidden/.test(stripped.split(PIKTO)[0])) bad.push(l.trim())
    }
    expect(bad, `emoji visual tanpa aria-hidden: ${bad.join(' | ')}`).toEqual([])
  })
})
