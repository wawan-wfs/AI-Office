// @vitest-environment jsdom
// Siklus 851: busy-state approval ShConsole diumumkan selama fetch.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const src = readFileSync(resolve(process.cwd(), 'src/components/ShConsole.jsx'), 'utf8')

describe('ShConsole approvals busy-state (siklus 851)', () => {
  it('menandai container dan tombol saat approval dimuat', () => {
    expect(src).toContain('<div style={STYLE.card} aria-busy={approvalsLoading ? \'true\' : undefined}>')
    expect(src).toContain('disabled={approvalsLoading} aria-busy={approvalsLoading}')
    expect(src).toContain('{approvalsLoading && <div role="status"')
  })

  it('menghindari empty-state palsu saat fetch masih berjalan', () => {
    expect(src).toContain('{!approvalsLoading && approvals.length === 0 && <div role="status"')
    expect(src).toContain('finally { if (guardTab(\'approvals\', rid)) setApprovalsLoading(false) }')
  })
})
