// @vitest-environment jsdom
// Siklus 796 — dialog detail menampilkan 'Proyek: <nama>' saat task punya
// field project (ada di list & GET /tasks/{id}), dan tidak merender label
// 'Proyek:' saat field kosong — paritas metadata dgn Agent/Role/Waktu.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard.jsx'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

const TASK = (id, extra = {}) => ({
  id,
  title: `Tugas ${id}`,
  status: 'todo',
  agent_id: 'alfa-01',
  role: 'coder',
  ...extra,
})

describe('taskboard detail project (siklus 796)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
    localStorage.clear()
  })
  afterEach(cleanup)

  async function openDetail(task, detailRes = {}) {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks: [task] })
      return Promise.resolve(detailRes)
    })
    render(<TaskBoard />)
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => expect(document.body.textContent).toContain(task.title))
    fireEvent.click(screen.getByRole('button', { name: new RegExp(task.title) }))
    await waitFor(() => expect(screen.getByText((_, el) => el?.textContent === '← Kembali')).toBeTruthy())
  }

  it('menampilkan Proyek di dialog detail saat task.project ada', async () => {
    await openDetail(TASK(1, { project: 'proj-demo' }))
    expect(document.body.textContent).toContain('Proyek:')
    expect(document.body.textContent).toContain('proj-demo')
  })

  it('tidak merender label Proyek saat task.project kosong', async () => {
    await openDetail(TASK(2))
    expect(document.body.textContent).not.toContain('Proyek:')
  })
})
