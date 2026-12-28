// Siklus 885: span .sr-only berisi emoji/piktograf duplikat aria-label (semantik ganda
// — screen reader baca emoji plus label) diganti aria-hidden, bukan sr-only.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const walk = (dir) => readdirSync(dir).flatMap(f => {
  const p = join(dir, f)
  if (statSync(p).isDirectory()) return f === '__tests__' ? [] : walk(p)
  return p.endsWith('.jsx') ? [p] : []
})

const files = walk('src')
const PICTO = /[\u2190-\u21FF\u2300-\u27BF\u2B00-\u2BFF\uFE0F]|[\u{1F000}-\u{1FAFF}]/u

describe('sr-only tidak berisi piktograf (siklus 885)', () => {
  it('tidak ada span.sr-only berisi emoji/piktograf', () => {
    const hits = []
    for (const f of files) {
      const s = readFileSync(f, 'utf8')
      for (const m of s.matchAll(/sr-only">([^<]*)</g)) {
        if (PICTO.test(m[1])) hits.push(`${f}: ${m[1]}`)
      }
    }
    expect(hits, hits.join('\n')).toEqual([])
  })
  it('semua piktograf di dalam span sumber harus aria-hidden', () => {
    const bad = []
    for (const f of files) {
      const s = readFileSync(f, 'utf8')
      for (const m of s.matchAll(/<span( class="[^"]*")?( aria-hidden="true")?>([^<]*)<\/span>/g)) {
        const [_, cls, ah, txt] = m
        const only = txt.trim()
        if (!ah && only && PICTO.test(only) && /^[\s\S]{0,3}$/.test(only) && ![...only].some(c => /\p{L}|\p{N}/u.test(c)) && !(cls || '').includes('ic')) bad.push(`${f}: ${txt}`)
      }
    }
    // hanya target spesifik kita: ✕ ＋ ▶ ⏸ dkk kini aria-hidden — tidak ada regresi token klasik
    for (const tok of ['✕', '＋', '▶', '⏸', '🏠', '📷']) {
      for (const f of files) {
        const s = readFileSync(f, 'utf8')
        if (new RegExp(`<span class="sr-only">${tok}`).test(s)) bad.push(`${f}: sr-only ${tok}`)
      }
    }
    expect(bad, bad.join('\n')).toEqual([])
  })
})
