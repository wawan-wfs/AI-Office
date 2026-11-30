// Guard siklus 612: label status task TeamStats satu sumber (paritas 604/605/609/610).
// Sinonim sah API ('completed'/'error'/'in_progress') harus melewati
// normalizeTaskStatus -> taskStatusLabel, bukan tampil mentah.
import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const src = readFileSync(new URL('../components/TeamStats.jsx', import.meta.url), 'utf8')

describe('guard 612: label status task TeamStats satu sumber', () => {
  it('anti-regresi: tidak ada taskStatusLabel(t.status) tanpa normalizeTaskStatus', () => {
    expect(src).not.toMatch(/taskStatusLabel\(t\.status\)/)
  })

  it('delegasi: taskStatusLabel(normalizeTaskStatus(...)) + import satu sumber', () => {
    expect(src).toMatch(/taskStatusLabel\(normalizeTaskStatus\(/)
    expect(src).toMatch(/import \{[^}]*taskStatusLabel[^}]*\} from '\.\.\/lib\/task_status_colors'/)
  })

  it('paritas sinonim API via normalizeTaskStatus', async () => {
    const { normalizeTaskStatus } = await import('../scene/parts/projectboard_data.js')
    const { taskStatusLabel } = await import('../lib/task_status_colors.js')
    for (const syn of ['completed', 'error', 'in_progress', 'finished', 'active']) {
      const label = taskStatusLabel(normalizeTaskStatus(syn))
      expect(label).toBeTypeOf('string')
      expect(label.length).toBeGreaterThan(0)
    }
    // warna kanonik juga non-null untuk sinonim
    const { taskStatusColor } = await import('../lib/task_status_colors.js')
    expect(taskStatusColor(normalizeTaskStatus('completed'))).toBe(taskStatusColor('done'))
  })
})
