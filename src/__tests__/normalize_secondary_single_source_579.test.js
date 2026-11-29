// Siklus 579 — guard konsolidasi satu sumber normalizeSecondary.
// Sebelumnya didefinisikan ulang identik 5× di komponen; kini SATU SUMBER
// di src/lib/normalize_secondary.js. Tes: perilaku normalisasi + anti-regresi
// (tak ada lagi definisi lokal di komponen).
import { describe, it, expect } from 'vitest'
import { normalizeSecondary } from '../lib/normalize_secondary.js'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const componentsDir = join(process.cwd(), 'src', 'components')

describe('normalizeSecondary satu sumber (579)', () => {
  it('perilaku: null/undefined/"" → "", string/angka/boolean utuh, objek → JSON', () => {
    expect(normalizeSecondary(null)).toBe('')
    expect(normalizeSecondary(undefined)).toBe('')
    expect(normalizeSecondary('')).toBe('')
    expect(normalizeSecondary('ok')).toBe('ok')
    expect(normalizeSecondary(42)).toBe('42')
    expect(normalizeSecondary(true)).toBe('true')
    expect(normalizeSecondary({ a: 1 })).toBe('{"a":1}')
    expect(normalizeSecondary(['x', 1])).toBe('["x",1]')
  })

  it('anti-regresi: tidak ada komponen lagi yang mendefinisikan normalizeSecondary lokal', () => {
    const offenders = readdirSync(componentsDir)
      .filter((f) => /\.(jsx|js)$/.test(f))
      .filter((f) => {
        const src = readFileSync(join(componentsDir, f), 'utf8')
        return /(?:const|function)\s+normalizeSecondary\b/.test(src)
      })
    expect(offenders).toEqual([])
  })

  it('semua konsumen mengimpor dari lib satu sumber', () => {
    const consumers = readdirSync(componentsDir)
      .filter((f) => /\.(jsx|js)$/.test(f))
      .filter((f) => readFileSync(join(componentsDir, f), 'utf8').includes('normalizeSecondary'))
    expect(consumers.length).toBeGreaterThan(0)
    for (const f of consumers) {
      const src = readFileSync(join(componentsDir, f), 'utf8')
      expect(src).toMatch(/from '\.\.\/lib\/normalize_secondary/)
    }
  })
})
