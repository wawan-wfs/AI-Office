// Siklus 589: sisa perbandingan status mentah dinormalisasi (paritas 586-588).
// 1) ShConsole: tombol 'Jalankan' hanya muncul untuk status mentah
//    'pending'/'failed'/'review' — sinonim sah ('Queued'/'ready'/'error'/'QA')
//    menyembunyikan tombol aksi padahal task bisa dijalankan.
// 2) running_tasks.buildRunningByAgent: hanya status mentah 'running' menimpa
//    entri agent — sinonim ('in_progress'/'working') membuat kartu agent tetap
//    menampilkan fallback 'mengerjakan' tanpa judul task.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { normalizeTaskStatus } from '../scene/parts/kanban_spec.js'
import { buildRunningByAgent } from '../scene/parts/running_tasks.js'

const shSrc = readFileSync(resolve(__dirname, '../components/ShConsole.jsx'), 'utf8')
const rtSrc = readFileSync(resolve(__dirname, '../scene/parts/running_tasks.js'), 'utf8')

describe('siklus 589 — normalisasi status ShConsole & running_tasks', () => {
  it('ShConsole: tombol Jalankan memakai normalizeTaskStatus, bukan status mentah', () => {
    expect(shSrc).toMatch(/normalizeTaskStatus\(t\.status\)/)
    expect(shSrc).toMatch(/import \{ normalizeTaskStatus \} from '\.\.\/scene\/parts\/projectboard_data'/)
    // tidak ada lagi perbandingan mentah t.status === di JSX
    expect(shSrc).not.toMatch(/t\.status === '/)
  })

  it('running_tasks: buildRunningByAgent memakai normalizeTaskStatus', () => {
    expect(rtSrc).toMatch(/normalizeTaskStatus\(t\.status\) !== 'running'/)
    expect(rtSrc).not.toMatch(/t\.status !== 'running'/)
  })

  it('paritas sinonim: buildRunningByAgent menghitung in_progress/working sebagai running', () => {
    const agents = { gw1: { running: 1 } }
    const tasks = [
      { id: 'a', title: 'Task A', agent_id: 'gw1', status: 'in_progress' },
      { id: 'b', title: 'Task B', agent_id: 'gw1', status: 'Working' },
    ]
    const by = buildRunningByAgent(agents, tasks)
    expect(by.gw1.id).toBe('b')
    expect(by.gw1.title).toBe('Task B')
    // status non-running tidak menimpa
    const by2 = buildRunningByAgent(agents, [{ id: 'c', title: 'C', agent_id: 'gw1', status: 'done' }])
    expect(by2.gw1.id).toBe('?')
  })

  it('paritas sinonim: normalizeTaskStatus memetakan sinonim tombol Jalankan', () => {
    for (const s of ['Queued', 'ready', 'todo']) expect(normalizeTaskStatus(s)).toBe('pending')
    expect(normalizeTaskStatus('error')).toBe('failed')
    expect(normalizeTaskStatus('QA')).toBe('review')
  })
})
