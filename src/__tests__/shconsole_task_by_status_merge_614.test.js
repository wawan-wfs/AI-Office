// Siklus 614 — kartu "Task per status" ShConsole Overview: kunci
// task_by_status digabung per status kanonik. Tanpa merge, sinonim sah API
// ('done' & 'completed' & 'Done') tampil sebagai beberapa baris berlabel
// sama ("Selesai" dua kali) dengan hitungan terpecah.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { normalizeTaskStatus } from '../scene/parts/projectboard_data.js'
import { taskStatusLabel } from '../lib/task_status_colors.js'

const src = readFileSync(join(__dirname, '..', 'components', 'ShConsole.jsx'), 'utf8')

describe('shconsole task_by_status merge 614', () => {
  it('anti-regresi: render tidak lagi mengiterasi task_by_status mentah per kunci', () => {
    expect(src).not.toMatch(/Object\.entries\(typeof ov\.task_by_status/)
    expect(src).toContain('mergedTaskByStatus')
  })

  it('delegasi satu sumber: merge memakai normalizeTaskStatus + taskStatusLabel', () => {
    expect(src).toMatch(/normalizeTaskStatus\(k\)/)
    expect(src).toMatch(/taskStatusLabel\(k\)/)
  })

  it('paritas: sinonim digabung — {done:2, completed:3, Done:1} → satu baris Selesai=6', () => {
    const by = { done: 2, completed: 3, Done: 1, 'in_progress': 4, running: 5 }
    const acc = new Map()
    Object.entries(by).forEach(([k, v]) => {
      const q = Number(v)
      if (!Number.isFinite(q)) return
      const key = normalizeTaskStatus(k) || k
      acc.set(key, (acc.get(key) || 0) + q)
    })
    const rows = [...acc.entries()]
    expect(rows.length).toBe(2)
    const selesai = rows.find(([k]) => k === 'done')
    const jalan = rows.find(([k]) => k === 'running')
    expect(selesai[1]).toBe(6)
    expect(jalan[1]).toBe(9)
    expect(taskStatusLabel('done')).toBe('Selesai')
    expect(taskStatusLabel('running')).toBe('Jalan')
  })
})
