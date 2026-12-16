import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const dir = dirname(fileURLToPath(import.meta.url))
const src = readFileSync(join(dir, '..', 'components', 'ProjectPanel.jsx'), 'utf8')

describe('Siklus 801 — badge status readabel di baris Task terakhir ProjectPanel', () => {
  it('baris recent memakai .kanban-status-badge dengan label status (bukan hanya titik/centang)', () => {
    expect(src).toContain('className="kanban-status-badge"')
    expect(src).toMatch(/ST\[normSt\]\?\.\[0\]/)
  })
  it('fallback nilai mentah bila status tak dikenal', () => {
    expect(src).toMatch(/normalizeClipText\(x\.status\)/)
  })
})
