// Siklus 831 — empty-state Dashboard diumumkan sebagai status.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

const src = readFileSync(resolve(__dirname, '../components/Dashboard.jsx'), 'utf8')

describe('siklus 831 — Dashboard empty-state role=status', () => {
  it('empat empty-state utama memiliki role status', () => {
    expect(src).toMatch(/projects\?\.length === 0 && <div className="skeleton" role="status">Belum ada proyek\./)
    expect(src).toMatch(/tasks\?\.length === 0 && <div className="skeleton" role="status">Belum ada task\./)
    expect(src).toMatch(/res && \(res\.containers \|\| \[\]\)\.length === 0 && <div className="skeleton" role="status">Tidak ada container\./)
    expect(src).toMatch(/Array\.isArray\(stats\.logs\).*length === 0 && <div className="skeleton" role="status">Belum ada log\./)
  })
})
