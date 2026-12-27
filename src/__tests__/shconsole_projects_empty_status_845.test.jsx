// @vitest-environment jsdom
// Siklus 845: empty-state Projects ShConsole diumumkan sebagai status.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const src = readFileSync(resolve(process.cwd(), 'src/components/ShConsole.jsx'), 'utf8')

describe('ShConsole Projects empty-state status (siklus 845)', () => {
  it('menandai pesan project kosong sebagai status', () => {
    expect(src).toContain('role="status" style={{ color: MUTED_TEXT }}>Belum ada project.')
  })

  it('tetap menyediakan jalur loading dan daftar project', () => {
    expect(src).toContain('if (!projects) return <p')
    expect(src).toContain('projects.map((p) =>')
  })
})
