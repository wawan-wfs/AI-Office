// @vitest-environment jsdom
// Siklus 797 — 'Proyek:' di dialog detail kini membaca detail API juga
// (list poll ramping bisa tanpa project, GET /tasks/{id} memuatnya) dan
// project berupa id numerik di-resolve ke nama via GET /projects.
// Fallback aman: id tak dikenal → nilai mentah; project kosong → tanpa label.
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

describe('taskboard detail project label (siklus 797)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
    localStorage.clear()
  })
  afterEach(cleanup)

  async function openDetail(task, detailRes = {}, projectRes = { projects: [] }) {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks: [task] })
      if (endpoint === 'projects') return Promise.resolve(projectRes)
      return Promise.resolve(detailRes)
    })
    render(<TaskBoard />)
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => expect(document.body.textContent).toContain(task.title))
    fireEvent.click(screen.getByRole('button', { name: new RegExp(task.title) }))
    await waitFor(() => expect(screen.getByText((_, el) => el?.textContent === '← Kembali')).toBeTruthy())
  }

  it('project id numerik di-resolve ke nama dari GET /projects', async () => {
    await openDetail(TASK(1, { project: '6' }), { id: 1 }, { projects: [{ id: 6, name: 'WFS Landing 3D Motion' }] })
    await waitFor(() => expect(document.body.textContent).toContain('WFS Landing 3D Motion'))
    expect(document.body.textContent).toContain('Proyek:')
  })

  it('project id tak dikenal → fallback nilai mentah, label tetap ada', async () => {
    await openDetail(TASK(2, { project: '99' }), { id: 2 }, { projects: [{ id: 6, name: 'Lain' }] })
    await waitFor(() => expect(document.body.textContent).toContain('Proyek:'))
    expect(document.body.textContent).toContain('99')
  })

  it('list ramping tanpa project + detail API berisi project → label muncul', async () => {
    await openDetail(TASK(3), { id: 3, project: 'proj-demo' })
    await waitFor(() => expect(document.body.textContent).toContain('Proyek:'))
    expect(document.body.textContent).toContain('proj-demo')
  })

  it('project kosong di list & detail → tanpa label Proyek', async () => {
    await openDetail(TASK(4), { id: 4, project: null })
    await waitFor(() => {
      // beri kesempatan fetch projects selesai
      return expect(document.body.textContent).not.toContain('Proyek:')
    })
  })
})
