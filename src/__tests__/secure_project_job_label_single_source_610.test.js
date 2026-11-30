// Siklus 610 — guard satu sumber label status job SecureProjectPanel.
// Panel secure menampilkan status job mentah normalizeSecondary(job.status);
// sinonim sah API ('completed'/'error'/'in_progress') harus melalui
// normalizeTaskStatus + taskStatusLabel (satu sumber task_status_colors 373).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { normalizeTaskStatus } from '../scene/parts/projectboard_data.js'
import { taskStatusLabel } from '../lib/task_status_colors.js'

const src = readFileSync(resolve(__dirname, '../components/SecureProjectPanel.jsx'), 'utf8')

describe('guard 610: label status job SecureProjectPanel satu sumber', () => {
  it('tidak menampilkan status job mentah normalizeSecondary(job.status)', () => {
    expect(src).not.toMatch(/\{\s*normalizeSecondary\(job\.status\)\s*\}/)
  })

  it('delegasi taskStatusLabel(normalizeTaskStatus(job.status)) + import satu sumber', () => {
    expect(src).toMatch(/taskStatusLabel\(normalizeTaskStatus\(job\.status\)\)\s*\|\|\s*normalizeSecondary\(job\.status\)/)
    expect(src).toMatch(/import\s*\{\s*taskStatusLabel\s*\}\s*from\s*['"][^'"]*task_status_colors\.js['"]/)
  })

  it('paritas sinonim API: normalizeTaskStatus + taskStatusLabel memetakan sinonim ke label kanonik', () => {
    for (const [raw, expected] of [
      ['done', 'Selesai'],
      ['completed', 'Selesai'],
      ['finished', 'Selesai'],
      ['success', 'Selesai'],
      ['failed', 'Gagal'],
      ['error', 'Gagal'],
      ['in_progress', 'Jalan'],
      ['running', 'Jalan'],
      ['pending', 'Antri'],
    ]) {
      expect(taskStatusLabel(normalizeTaskStatus(raw))).toBe(expected)
    }
    // fail-open: status tak dikenal → normalizeTaskStatus memetakan ke
    // 'pending' (default aman) → label kanonik 'Antri', bukan crash/mentah
    expect(taskStatusLabel(normalizeTaskStatus('weird_status'))).toBe('Antri')
  })
})
