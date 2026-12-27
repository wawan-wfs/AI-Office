// @vitest-environment jsdom
// Siklus 849: empty-state workspace ShConsole diumumkan sebagai status.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const src = readFileSync(resolve(process.cwd(), 'src/components/ShConsole.jsx'), 'utf8')

describe('ShConsole workspace empty-state status (siklus 849)', () => {
  it('pesan folder kosong memiliki role status', () => {
    expect(src).toContain('{entries.length === 0 && <div role="status" style={{ color: MUTED_TEXT, fontSize: 13 }}>(folder kosong)</div>}')
  })

  it('empty-state tetap berada pada jalur render entries', () => {
    expect(src).toContain('entries.map((en) => {')
    expect(src).toContain('loadWsFiles(wsId, \'\')')
  })
})
