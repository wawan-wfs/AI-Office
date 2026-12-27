// Siklus 839 — TaskBoard menandai container panel saat fetch awal.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'

const here = typeof __dirname !== 'undefined' ? __dirname : dirname(fileURLToPath(import.meta.url))
const src = readFileSync(resolve(here, '../components/TaskBoard.jsx'), 'utf8')

describe('siklus 839 — TaskBoard container aria-busy', () => {
  it('panel busy hanya selama fetch awal tanpa error', () => {
    expect(src).toMatch(/id="task-board"[\s\S]*?aria-busy=\{!tasks && !err \? 'true' : undefined\}/)
  })
})
