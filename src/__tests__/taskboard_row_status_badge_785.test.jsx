// @vitest-environment jsdom
// Siklus 785: parity status badge baris list TaskBoard dengan kartu kanban.
// Kartu kanban menampilkan status badge berwarna (.kanban-status-badge);
// baris list hanya menampilkan status sebagai teks '·' polos → parity:
// baris kini menampilkan status badge berwarna sama seperti kanban.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard.jsx'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

const TASK = (id, status, extra = {}) => ({
  id,
  title: `Tugas ${id}`,
  status,
  agent_id: 'alfa-01',
  role: 'coder',
  ...extra,
})

afterEach(cleanup)

describe('taskboard list row status badge (siklus 785)', () => {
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

  function rowOf() {
    const rows = document.querySelectorAll('.taskrow')
    expect(rows.length).toBeGreaterThan(0)
    return rows[0]
  }

  it('baris pending menampilkan status badge dgn teks status & warna non-default', async () => {
    const t = TASK('t1', 'pending')
    await openList([t])
    const row = rowOf()
    const badge = row.querySelector('.kanban-status-badge')
    expect(badge).not.toBeNull()
    expect(badge.textContent).not.toBe('')
    expect(badge.style.color).not.toBe('')
    expect(badge.style.color).not.toBe('rgb(136, 153, 166)')
  })

  it('status tak dikenal memakai warna fallback UNKNOWN_STROKE', async () => {
    const t = TASK('t2', 'status_misterius')
    await openList([t])
    const row = rowOf()
    const badge = row.querySelector('.kanban-status-badge')
    expect(badge).not.toBeNull()
    expect(badge.textContent).toBe('Antri')
    expect(badge.style.color).not.toBe('')
  })

  it('baris kini memiliki badge role + status sekaligus', async () => {
    const t = TASK('t3', 'running')
    await openList([t])
    const row = rowOf()
    expect(row.querySelector('.kanban-role-badge')).not.toBeNull()
    expect(row.querySelector('.kanban-status-badge')).not.toBeNull()
  })
})
