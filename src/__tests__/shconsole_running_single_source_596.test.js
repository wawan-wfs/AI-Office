// Siklus 596 — "Subtask jalan" ShConsole satu sumber.
// Backend (wfs_sh_console.py) kini menormalisasi task_by_status ke kanonik
// (mirror normalizeTaskStatus). Frontend delegasi: hitung dari entri
// task_by_status yang ternormalisasi = 'running', bukan field mentah
// running_subtasks — sinonim sah ('in_progress'/'working') ikut terhitung
// dan kunci status mentah tak lagi tampil sebagai baris.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { normalizeTaskStatus } from '../scene/parts/projectboard_data'

const root = join(__dirname, '..', '..')
const src = readFileSync(join(root, 'src', 'components', 'ShConsole.jsx'), 'utf8')
const py = readFileSync(join(root, 'backend_live', 'wfs_sh_console.py'), 'utf8')

describe('shconsole running subtasks single source (596)', () => {
  it('frontend tidak lagi membaca running_subtasks mentah', () => {
    expect(src.includes('running_subtasks')).toBe(false)
    expect(src).toContain('runningSubtasks')
    expect(src).toContain("normalizeTaskStatus(k) === 'running'")
  })

  it('backend menormalisasi task_by_status & running_subtasks dari bucket', () => {
    expect(py).toContain('_merged')
    expect(py).toContain('"running_subtasks": task_by.get("running", 0)')
    // mirror sinonim kanban_spec (projectboard_data)
    expect(py).toContain('"in_progress"')
    expect(py).toContain('"error"')
    // SQL mentah 'running' tak lagi ada
    expect(py.includes("WHERE status = 'running'")).toBe(false)
  })

  it('hitungan delegasi menggulung sinonim ke running', () => {
    const by = { in_progress: 2, working: 1, done: 3, queued: 5 }
    let n = 0
    Object.entries(by).forEach(([k, v]) => {
      if (normalizeTaskStatus(k) === 'running') n += v
    })
    expect(n).toBe(3)
  })
})
