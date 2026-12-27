// @vitest-environment jsdom
// Siklus 850: empty-state approval ShConsole diumumkan sebagai status.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const src = readFileSync(resolve(process.cwd(), 'src/components/ShConsole.jsx'), 'utf8')

describe('ShConsole approvals empty-state status (siklus 850)', () => {
  it('menandai pesan approval kosong sebagai status', () => {
    expect(src).toContain('{!approvalsLoading && approvals.length === 0 && <div role="status" style={{ color: MUTED_TEXT, fontSize: 13 }}>Tidak ada approval pending.</div>}')
  })

  it('tetap merender daftar approval dan tombol refresh', () => {
    expect(src).toContain('onClick={loadApprovals}')
    expect(src).toContain('approvals.map((a) => (')
  })
})
