// @vitest-environment jsdom
// Siklus 782: timestamp task kini tampil di baris list TaskBoard.
// Kartu kanban & detail task sudah menampilkan waktu; baris list belum →
// parity: baris dengan timestamp menampilkan formatTaskDate, tanpa timestamp
// tidak ada segmen waktu (tidak ada '—' palsu).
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
  ...extra,
})

afterEach(cleanup)

describe('taskboard list row timestamp (siklus 782)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
  })

  async function openList(tasks) {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks })
      return Promise.resolve({})
    })
    render(<TaskBoard />)
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => {
      expect(document.body.textContent).toContain(tasks[0].title)
    })
  }

  it('baris dengan created_at menampilkan waktu terformat', async () => {
    const t = TASK('t1', [])
    t.created_at = new Date().toISOString()
    await openList([t])
    expect(document.body.textContent).toContain('Hari ini, ')
  })

  it('baris tanpa timestamp tidak menampilkan segmen waktu', async () => {
    await openList([TASK('t2', [])])
    const rows = document.querySelectorAll('.taskrow')
    expect(rows.length).toBe(1)
    expect(rows[0].textContent).toContain('alfa-01')
    expect(rows[0].textContent).not.toContain('Hari ini')
    expect(rows[0].textContent).not.toContain('—')
  })
})
