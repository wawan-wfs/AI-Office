// @vitest-environment jsdom
// Siklus 784: agent_id di baris list TaskBoard kini klikabel (parity dengan
// kanban-card-agent-btn) — klik fokus kamera 3D ke meja agen; tanpa agent_id
// tetap 'unassigned' teks polos.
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

describe('taskboard list row agent focus (siklus 784)', () => {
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

  it('agent_id di baris list klikabel → __focusAgent dipanggil', async () => {
    const calls = []
    window.__focusAgent = (id) => calls.push(id)
    await openList([TASK('t1')])
    const rows = document.querySelectorAll('.taskrow')
    expect(rows.length).toBe(1)
    const btn = rows[0].querySelector('.kanban-card-agent-btn')
    expect(btn).not.toBeNull()
    expect(btn.getAttribute('aria-label')).toBe('Fokus kamera 3D ke agen alfa-01')
    fireEvent.click(btn)
    expect(calls).toEqual(['alfa-01'])
    delete window.__focusAgent
  })

  it('tanpa agent_id → teks unassigned, tanpa tombol agen', async () => {
    await openList([TASK('t2', { agent_id: null })])
    const rows = document.querySelectorAll('.taskrow')
    expect(rows.length).toBe(1)
    expect(rows[0].querySelector('.kanban-card-agent-btn')).toBeNull()
    expect(rows[0].textContent).toContain('unassigned')
  })
})
