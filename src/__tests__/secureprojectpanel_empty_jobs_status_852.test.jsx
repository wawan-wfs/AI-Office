// Siklus 852 — empty-state antrean SecureProjectPanel diumumkan sebagai status.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const src = readFileSync(resolve(process.cwd(), 'src/components/SecureProjectPanel.jsx'), 'utf8')

describe('SecureProjectPanel empty jobs state (siklus 852)', () => {
  it('empty jobs marker has status role', () => {
    expect(src).toContain('{jobs.length === 0 && <p role="status">Belum ada job pada proyek ini.</p>}')
  })

  it('keeps the queue heading and job rendering path', () => {
    expect(src).toContain('Job database ({jobs.length})')
    expect(src).toContain('jobs.slice(0, 20).map(job => (')
  })
})
