// @vitest-environment jsdom
// Siklus 798 — kartu kanban & baris list menampilkan badge proyek readabel (parity dialog detail 796/797).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard.jsx'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

const TASK = (id, extra = {}) => ({
  id,
  title: `Tugas ${id}`,
  status: 'pending',
  agent_id: 'alfa-01',
  role: 'coder',
  ...extra,
})

describe('taskboard project badge on cards/list (siklus 798)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
    localStorage.clear()
  })
  afterEach(cleanup)

  function setup(task) {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks: [task] })
      if (endpoint === 'projects') return Promise.resolve({ projects: [{ id: 6, name: 'WFS Landing 3D Motion' }] })
      return Promise.resolve({})
    })
    render(<TaskBoard />)
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
  }

  it('kartu kanban: project id numerik → badge nama proyek', async () => {
    setup(TASK('t1', { project: '6' }))
    await waitFor(() => expect(document.body.textContent).toContain('Tugas t1'))
    const card = screen.getByRole('button', { name: /Tugas t1/ })
    const badge = card.querySelector('.kanban-project-badge')
    expect(badge).toBeTruthy()
    expect(badge.textContent).toContain('WFS Landing 3D Motion')
  })

  it('baris list: project sudah nama → badge apa adanya', async () => {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks: [TASK('t2', { project: 'Landing Baru' })] })
      if (endpoint === 'projects') return Promise.resolve({ projects: [] })
      return Promise.resolve({})
    })
    render(<TaskBoard />)
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    const toggle = screen.queryByRole('button', { name: /Tampilan daftar|Daftar|List/i })
    if (toggle) fireEvent.click(toggle)
    await waitFor(() => expect(document.body.textContent).toContain('Tugas t2'))
    const row = screen.getByRole('button', { name: /Tugas t2/ })
    const badge = row.querySelector('.kanban-project-badge')
    expect(badge).toBeTruthy()
    expect(badge.textContent).toContain('Landing Baru')
  })

  it('tanpa project → tanpa badge', async () => {
    setup(TASK('t3'))
    await waitFor(() => expect(document.body.textContent).toContain('Tugas t3'))
    const card = screen.getByRole('button', { name: /Tugas t3/ })
    expect(card.querySelector('.kanban-project-badge')).toBeNull()
  })

  it('id tak dikenal → fallback nilai mentah', async () => {
    setup(TASK('t4', { project: '99' }))
    await waitFor(() => expect(document.body.textContent).toContain('Tugas t4'))
    const card = screen.getByRole('button', { name: /Tugas t4/ })
    const badge = card.querySelector('.kanban-project-badge')
    expect(badge.textContent).toContain('99')
  })
})
