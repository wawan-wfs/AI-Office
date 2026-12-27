// @vitest-environment jsdom
// Siklus 847: empty-state Agents ShConsole diumumkan sebagai status.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const src = readFileSync(resolve(process.cwd(), 'src/components/ShConsole.jsx'), 'utf8')

describe('ShConsole Agents empty-state status (siklus 847)', () => {
  it('menandai pesan agent kosong sebagai status', () => {
    expect(src).toContain('agents.length === 0 && <div role="status" style={{ color: MUTED_TEXT, fontSize: 13 }}>Belum ada data agent.')
  })

  it('tetap merender daftar agent', () => {
    expect(src).toContain('agents.map((a) => (')
  })
})
