// Siklus 810 — deep-link task dari baris "Task terkini" Dashboard.
// Regresi pasca-809: klik baris task di Dashboard hanya memanggil
// onOpenBoard() tanpa taskId → papan kanban terbuka TANPA dialog detail,
// berbeda dari ProjectPanel/AgentInspector/TeamStats yang mengirim taskId.
// Kini baris task meneruskan { taskId }, App menyertakan taskId di detail
// event (tetap tanpa taskId untuk tombol "Buka papan task" umum).
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import Dashboard from '../components/Dashboard.jsx'
import { taskBoardGateReset } from '../lib/taskboard_gate.js'

const TASKS = [
  { id: 7, title: 'Task dashboard', status: 'running', agent_id: 'DEV-01' },
]

function setup({ capture }) {
  const utils = render(<Dashboard onOpenBoard={(opt) => capture(opt)} />)
  fireEvent.click(screen.getByRole('button', { name: 'Dashboard' }))
  return utils
}

beforeEach(() => { taskBoardGateReset() })
afterEach(() => { cleanup(); taskBoardGateReset() })

async function mountWithTasks(capture) {
  const fetchMock = vi.fn(async (url) => {
    const u = String(url)
    if (u.includes('/tasks')) return { ok: true, json: async () => ({ tasks: TASKS }) }
    return { ok: true, json: async () => ({}) }
  })
  vi.stubGlobal('fetch', fetchMock)
  const utils = setup({ capture })
  // tunggu task list termuat (muncul baris task)
  await screen.findByText('Task dashboard')
  return utils
}

describe('Dashboard deep-link taskId (siklus 810)', () => {
  it('klik baris task meneruskan taskId ke onOpenBoard', async () => {
    const captured = []
    await mountWithTasks((opt) => captured.push(opt))
    fireEvent.click(screen.getByRole('button', { name: /Task 7: Task dashboard/ }))
    expect(captured.length).toBe(1)
    expect(captured[0]).toEqual({ taskId: 7 })
  })

  it('onOpenBoard tanpa klik baris task (undefined) tetap sah — tombol umum', async () => {
    const captured = []
    await mountWithTasks((opt) => captured.push(opt))
    fireEvent.click(screen.getByRole('button', { name: 'Buka papan task' }))
    expect(captured.length).toBe(1)
    expect(captured[0]).toBeUndefined()
  })

  it('pola detail App: taskId di detail event bila opt.taskId ada, tanpa opt → tanpa taskId', () => {
    const buildDetail = (opt) => ({ view: 'kanban', ...(opt && opt.taskId != null ? { taskId: opt.taskId } : {}) })
    expect(buildDetail({ taskId: 7 })).toEqual({ view: 'kanban', taskId: 7 })
    expect(buildDetail(undefined)).toEqual({ view: 'kanban' })
    expect(buildDetail({})).toEqual({ view: 'kanban' })
  })
})
