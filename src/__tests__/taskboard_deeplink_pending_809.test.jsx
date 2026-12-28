// @vitest-environment jsdom
// Siklus 809 — deep-link taskId tanpa tasks: event 'wfs-open-task-board'
// { taskId } dikirim ProjectPanel/AgentInspector SEBELUM list poll ramping
// selesai (tasks masih null) → dulu diam-diam diabaikan (papan terbuka, dialog
// detail TIDAK). Kini: (1) tasks null → id ditunda, diresolusi pasca list tiba;
// (2) task tak ada di list → stub minimal, detail modal tetap memuat dari
// GET /tasks/{id}; (3) task ada → dialog detail langsung terbuka.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard.jsx'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

const TASK = (id, extra = {}) => ({
  id,
  title: `Tugas ${id}`,
  status: 'running',
  agent_id: 'alfa-01',
  role: 'coder',
  ...extra,
})

describe('taskboard deep-link taskId tanpa tasks (siklus 809)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
    localStorage.clear()
  })
  afterEach(cleanup)

  function renderBoard() {
    render(<TaskBoard />)
  }

  it('tasks belum ada saat event → id ditunda, dialog detail terbuka pasca list tiba', async () => {
    let resolveTasks
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return new Promise(res => { resolveTasks = res })
      return Promise.resolve({ id: 'x9', title: 'Tugas x9', status: 'running', agent_id: 'alfa-01' })
    })
    renderBoard()
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Papan task' })).toBeTruthy())
    // deep-link saat tasks masih null
    act(() => { window.dispatchEvent(new CustomEvent('wfs-open-task-board', { detail: { taskId: 'x9', view: 'kanban' } })) })
    await waitFor(() => expect(screen.queryByText((_, el) => el?.textContent === '← Kembali')).toBeNull())
    // list tiba belakangan → pendingTaskId diresolusi
    await act(async () => { resolveTasks({ tasks: [TASK('x9')] }) })
    await waitFor(() => expect(screen.getByText((_, el) => el?.textContent === '← Kembali')).toBeTruthy())
    expect(screen.getByText(/Tugas x9/)).toBeTruthy()
  })

  it('task ada di list → dialog detail langsung terbuka (perilaku lama utuh)', async () => {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks: [TASK('k1')] })
      return Promise.resolve({ id: 'k1', review: 'QA ok' })
    })
    renderBoard()
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => expect(screen.getByText(/Tugas k1/)).toBeTruthy())
    act(() => { window.dispatchEvent(new CustomEvent('wfs-open-task-board', { detail: { taskId: 'k1', view: 'kanban' } })) })
    await waitFor(() => expect(screen.getByText((_, el) => el?.textContent === '← Kembali')).toBeTruthy())
  })

  it('taskId tidak ada di list → stub dialog detail, GET /tasks/{id} tetap dipanggil', async () => {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks: [TASK('k1')] })
      if (endpoint === 'tasks/zz9') return Promise.resolve({ id: 'zz9', title: 'Tugas zz9', status: 'done', agent_id: 'beta-02' })
      return Promise.resolve({})
    })
    renderBoard()
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => expect(screen.getByText(/Tugas k1/)).toBeTruthy())
    act(() => { window.dispatchEvent(new CustomEvent('wfs-open-task-board', { detail: { taskId: 'zz9', view: 'kanban' } })) })
    await waitFor(() => expect(screen.getByText((_, el) => el?.textContent === '← Kembali')).toBeTruthy())
    await waitFor(() => expect(screen.getByText(/zz9/)).toBeTruthy())
  })

  it('event open TANPA taskId tidak membuka dialog detail (tidak ada stub basi)', async () => {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks: [TASK('k1')] })
      return Promise.resolve({})
    })
    renderBoard()
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => expect(screen.getByText(/Tugas k1/)).toBeTruthy())
    act(() => { window.dispatchEvent(new CustomEvent('wfs-open-task-board', { detail: { view: 'kanban' } })) })
    await waitFor(() => expect(screen.queryByText((_, el) => el?.textContent === '← Kembali')).toBeNull())
  })
})
