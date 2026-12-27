// @vitest-environment jsdom
// Siklus 846: empty-state Tasks ShConsole diumumkan sebagai status.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const src = readFileSync(resolve(process.cwd(), 'src/components/ShConsole.jsx'), 'utf8')

describe('ShConsole Tasks empty-state status (siklus 846)', () => {
  it('menandai pesan task kosong sebagai status', () => {
    expect(src).toContain('tasks.length === 0 && <div role="status" style={{ color: MUTED_TEXT, fontSize: 13 }}>Belum ada task.')
  })

  it('tetap merender task dan filter project', () => {
    expect(src).toContain('projects.map((p) => <option')
    expect(src).toContain('tasks.map((t) => (')
  })
})
