// Siklus 594 — guard satu sumber validasi drop kanban.
// canDropTaskInColumn (kanban_drag) membandingkan status mentah dgn peta
// STATUS_TO_KANBAN_COL sempit: sinonim sah API ('Done', 'working', 'error')
// jatuh ke kolom 'todo' sehingga drop ke kolom yang sama diterima di handleDrop
// lalu diblokir diam-diam di handleMoveTask (curCol === targetColKey).
// TaskBoard kini delegasi ke canMoveTaskToColumn (kanban_spec →
// getKanbanColumnKey → normalizeTaskStatus, satu sumber dgn 586-591).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { canMoveTaskToColumn } from '../scene/parts/kanban_spec'

const ROOT = resolve(__dirname, '..')
const tb = readFileSync(resolve(ROOT, 'components/TaskBoard.jsx'), 'utf8')

describe('siklus 594 — drop kanban satu sumber', () => {
  it('TaskBoard tidak lagi memanggil canDropTaskInColumn', () => {
    expect(tb.includes('canDropTaskInColumn')).toBe(false)
  })

  it('TaskBoard delegasi ke canMoveTaskToColumn', () => {
    expect(tb).toMatch(/canMoveTaskToColumn\(task, targetColKey\)/)
  })

  it('canMoveTaskToColumn tahan sinonim sah: kolom asal terdeteksi benar', () => {
    expect(canMoveTaskToColumn({ id: 1, status: 'Done' }, 'done')).toBe(false)
    expect(canMoveTaskToColumn({ id: 1, status: 'in_progress' }, 'running')).toBe(false)
    expect(canMoveTaskToColumn({ id: 1, status: 'error' }, 'review')).toBe(false)
    expect(canMoveTaskToColumn({ id: 1, status: 'Done' }, 'pending')).toBe(true)
    expect(canMoveTaskToColumn({ id: 1, status: 'working' }, 'review')).toBe(true)
    expect(canMoveTaskToColumn(null, 'done')).toBe(false)
  })
})
