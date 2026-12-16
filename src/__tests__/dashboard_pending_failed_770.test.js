import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const dir = path.dirname(fileURLToPath(import.meta.url))
const dash = readFileSync(path.join(dir, '..', 'components', 'Dashboard.jsx'), 'utf8')

// Siklus 770 — kartu 'Task antri' (pending) & 'Task gagal' (failed) di
// Dashboard: paritas status pending/failed (Ticker 768/TeamStats/WfsPanel
// sudah menampilkannya, dashboard sebelumnya melewatkannya).
describe('Siklus 770 — Dashboard kartu task antri & gagal', () => {
  it('byStatus membawa pending & failed dari computeStatusCounts', () => {
    expect(dash).toMatch(/pending:\s*statusCounts\.pending/)
    expect(dash).toMatch(/failed:\s*statusCounts\.failed/)
  })

  it('kartu Task antri & Task gagal tampil dgn warna status masing-masing', () => {
    expect(dash).toMatch(/card\('Task antri',[\s\S]*?TASK_STATUS_COLORS\.pending\)/)
    expect(dash).toMatch(/card\('Task gagal',[\s\S]*?TASK_STATUS_COLORS\.failed\)/)
  })

  it('tasks null → fallback "—", bukan NaN/None', () => {
    expect(dash).toMatch(/tasks \? \(byStatus\.pending \|\| 0\) : '—'/)
    expect(dash).toMatch(/tasks \? \(byStatus\.failed \|\| 0\) : '—'/)
  })
})
