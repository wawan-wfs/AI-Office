import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { taskStatusLabel } from '../lib/task_status_colors'
import { normalizeTaskStatus } from '../scene/parts/kanban_spec'

// Siklus 609: label status proyek & task Dashboard satu sumber taskStatusLabel (373)
const src = readFileSync(resolve(__dirname, '../components/Dashboard.jsx'), 'utf8')

describe('guard 609 — Dashboard status label satu sumber', () => {
  it('tidak lagi menampilkan status mentah di baris proyek/task', () => {
    expect(src).not.toMatch(/\{normalizeSecondary\(p\.status\)\}/)
    expect(src).not.toMatch(/normalizeSecondary\(t\.agent_id\) \|\| normalizeSecondary\(t\.status\)/)
    expect(src).not.toMatch(/status \$\{normalizeSecondary\(t\.status\)\}/)
  })

  it('delegasi taskStatusLabel dengan fallback fail-open', () => {
    expect(src).toMatch(/taskStatusLabel\(normalizeTaskStatus\(p\.status\)\) \|\| normalizeSecondary\(p\.status\)/)
    expect(src).toMatch(/taskStatusLabel\(normalizeTaskStatus\(t\.status\)\) \|\| normalizeSecondary\(t\.status\)/)
    expect(src).toMatch(/import \{ taskStatusColor, taskStatusLabel, TASK_STATUS_COLORS \}/)
  })

  it('paritas sinonim API — label kanonik 373', () => {
    expect(taskStatusLabel('done')).toBe('Selesai')
    expect(taskStatusLabel(normalizeTaskStatus('completed'))).toBe('Selesai')
    expect(taskStatusLabel('running')).toBe('Jalan')
    expect(taskStatusLabel('failed')).toBe('Gagal')
    expect(taskStatusLabel(normalizeTaskStatus('error'))).toBe('Gagal')
    expect(taskStatusLabel('entah')).toBe(null) // fail-open
  })
})
