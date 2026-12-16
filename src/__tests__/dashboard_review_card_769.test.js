import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const dir = path.dirname(fileURLToPath(import.meta.url))
const dash = readFileSync(path.join(dir, '..', 'components', 'Dashboard.jsx'), 'utf8')

// Siklus 769 — kartu 'Task direview' di Dashboard: paritas status review
// (TeamStats/WfsPanel/Ticker 768 sudah menampilkan status review, dashboard
// sebelumnya melewatkannya).
describe('Siklus 769 — Dashboard kartu task direview', () => {
  it('byStatus membawa review dari computeStatusCounts', () => {
    expect(dash).toMatch(/review:\s*statusCounts\.review/)
  })

  it('kartu Task direview tampil dengan warna review & nilai ternormalisasi', () => {
    expect(dash).toMatch(/card\('Task direview',\s*normalizeClipText\(/)
    expect(dash).toMatch(/Task direview.*TASK_STATUS_COLORS\.review/s)
  })

  it('tasks null → fallback "—", bukan NaN/None', () => {
    expect(dash).toMatch(/tasks \? \(byStatus\.review \|\| 0\) : '—'/)
  })
})
