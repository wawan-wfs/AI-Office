// @vitest-environment jsdom
// Siklus 848: empty-state ActivityLog diumumkan sebagai status.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const src = readFileSync(resolve(process.cwd(), 'src/components/ActivityLog.jsx'), 'utf8')

describe('ActivityLog empty-state status (siklus 848)', () => {
  it('pesan log kosong memiliki role status', () => {
    expect(src).toContain('<p role="status">Belum ada perubahan status task sejak log dipantau.</p>')
  })

  it('tetap mempertahankan jalur daftar saat item tersedia', () => {
    expect(src).toContain('{items.length === 0')
    expect(src).toContain('<ul style={{ listStyle: \'none\'')
  })
})
