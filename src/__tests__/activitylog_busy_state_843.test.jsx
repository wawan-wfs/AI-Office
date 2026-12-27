// @vitest-environment jsdom
// Siklus 843: dialog ActivityLog menandai fetch project map sebagai busy.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const src = readFileSync(resolve(process.cwd(), 'src/components/ActivityLog.jsx'), 'utf8')

describe('ActivityLog aria-busy saat memuat project map (siklus 843)', () => {
  it('dialog busy hanya selama projectNames belum tersedia', () => {
    expect(src).toContain("aria-busy={projectNames === null ? 'true' : undefined}")
  })

  it('busy tidak mengganti role dialog atau alur fetch', () => {
    expect(src).toContain('role="dialog"')
    expect(src).toContain("if (!show || projectNames) return")
    expect(src).toContain("api('projects')")
  })
})
