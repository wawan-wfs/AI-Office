// @vitest-environment jsdom
// Siklus 783: parity badge baris list TaskBoard dengan kartu kanban.
// Kartu kanban menampilkan badge role (General/Coder/...), jumlah file 📁
// dan QA 💬; baris list hanya menampilkan tags → parity: baris kini
// menampilkan role badge + 📁 (saat fileCount > 0) + 💬 QA (saat ada review).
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

afterEach(cleanup)

describe('taskboard list row badges (siklus 783)', () => {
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

  function rowOf(tasks) {
    const rows = document.querySelectorAll('.taskrow')
    expect(rows.length).toBe(tasks.length)
    return rows[0]
  }

  it('baris dengan role, files & review menampilkan ketiga badge', async () => {
    const t = TASK('t1', { files: ['a.txt', 'b.txt'], review: 'hasil QA ada' })
    await openList([t])
    const row = rowOf([t])
    const roleBadge = row.querySelector('.kanban-role-badge')
    expect(roleBadge).not.toBeNull()
    expect(roleBadge.textContent).not.toBe('')
    const fileBadge = row.querySelector('.kanban-file-badge')
    expect(fileBadge).not.toBeNull()
    expect(fileBadge.textContent).toContain('2')
    const qaBadge = row.querySelector('.kanban-qa-badge')
    expect(qaBadge).not.toBeNull()
    expect(qaBadge.textContent).toContain('QA')
  })

  it('baris tanpa files & review tidak menampilkan badge file/QA (role tetap ada)', async () => {
    await openList([TASK('t2', {})])
    const row = rowOf([TASK('t2', {})])
    expect(row.querySelector('.kanban-role-badge')).not.toBeNull()
    expect(row.querySelector('.kanban-file-badge')).toBeNull()
    expect(row.querySelector('.kanban-qa-badge')).toBeNull()
  })
})
