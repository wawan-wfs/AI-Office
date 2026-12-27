// Siklus 844 — empty-state sandbox agent diumumkan sebagai status.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const src = readFileSync(resolve(process.cwd(), 'src/components/ProjectPanel.jsx'), 'utf8')

describe('ProjectPanel empty sandbox state (siklus 844)', () => {
  it('empty agent marker has status role', () => {
    expect(src).toContain('<span className="note" role="status">Tidak ada agent aktif</span>')
  })
})
