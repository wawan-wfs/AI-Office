// Siklus 840 — WfsPanel mengekspos loading daftar agent sebagai subtree busy.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'

const here = typeof __dirname !== 'undefined' ? __dirname : dirname(fileURLToPath(import.meta.url))
const src = readFileSync(resolve(here, '../components/WfsPanel.jsx'), 'utf8')

describe('siklus 840 — WfsPanel container aria-busy', () => {
  it('container busy hanya saat daftar agent sedang dimuat', () => {
    expect(src).toMatch(/<div style=\{\{ padding: '8px 12px 0' \}\} aria-busy=\{loading \? 'true' : undefined\}>/)
    expect(src).toMatch(/loading && <div className="skeleton" role="status" aria-busy="true">Memuat agent…/)
  })
})
