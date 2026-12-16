import { describe, it, expect } from 'vitest'
import { buildRunningByAgent } from '../scene/parts/running_tasks.js'

// Siklus 803 — badge status & proyek kartu task aktif inspektur (AgentInspector
// 802) membaca activeTask.status/activeTask.project; sumber tunggal data adalah
// buildRunningByAgent (pollRunning OfficeScene). Sebelum siklus ini field
// status/project DIBUANG di sini → badge blank/tak tampil dari poll live.

describe('siklus 803: status & project diteruskan ke map running per agent', () => {
  const AG = { fe1: { running: 1 }, be1: { running: 2 } }
  const tasks = [
    { agent_id: 'fe1', status: 'running', id: 7, title: 'T fe', project: '6' },
    { agent_id: 'be1', status: 'in_progress', id: 9, title: 'T be', project: 'WFS Landing 3D Motion' },
  ]

  it('status & project mentah ikut tersimpan pada entri task', () => {
    const m = buildRunningByAgent(AG, tasks)
    expect(m.fe1).toMatchObject({ id: 7, title: 'T fe', status: 'running', project: '6' })
    expect(m.be1).toMatchObject({ id: 9, status: 'in_progress', project: 'WFS Landing 3D Motion' })
  })

  it('entri fallback (task tak cocok) tetap tanpa status/project → inspektur fallback aman', () => {
    const m = buildRunningByAgent({ qa1: { running: 3 } }, [])
    expect(m.qa1).toEqual({ id: '?', title: 'mengerjakan', n: 3 })
    expect(m.qa1.status).toBeUndefined()
    expect(m.qa1.project).toBeUndefined()
  })

  it('respons {tasks:[...]} juga membawa status/project', () => {
    const m = buildRunningByAgent(AG, { tasks: [{ agent_id: 'fe1', status: 'running', id: 3, title: 'X', project: '12' }] })
    expect(m.fe1).toMatchObject({ id: 3, status: 'running', project: '12' })
  })
})
