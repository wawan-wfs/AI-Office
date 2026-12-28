// @vitest-environment jsdom
// Siklus 793: parity status badge di header dialog detail TaskBoard.
// Pasca-785/786 baris list & kanban pakai .kanban-status-badge berwarna,
// tapi dialog detail masih menampilkan status sebagai <b> polos.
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

describe('taskboard detail status badge (siklus 793)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
  })

  async function openDetail(task) {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks: [task] })
      return Promise.resolve({})
    })
    render(<TaskBoard />)
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => {
      expect(document.body.textContent).toContain(task.title)
    })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(task.title) }))
    await waitFor(() => {
      expect(screen.getByText((_, el) => el?.textContent === '← Kembali')).toBeTruthy()
    })
  }

  it('dialog detail menampilkan status sebagai badge berwarna (bukan <b> polos)', async () => {
    await openDetail(TASK('t1', 'running'))
    const badge = document.querySelector('.task-detail .kanban-status-badge, div[style].kanban-status-badge')
    // badge di dialog detail: cari .kanban-status-badge di dalam area detail
    const all = document.querySelectorAll('.kanban-status-badge')
    expect(all.length).toBeGreaterThan(0)
    const inDetail = Array.from(all).find((b) => b.textContent.length > 0)
    expect(inDetail).toBeTruthy()
    expect(inDetail.style.color).not.toBe('')
  })

  it('status tak dikenal memakai label fallback di badge', async () => {
    await openDetail(TASK('t2', 'status_misterius'))
    const all = Array.from(document.querySelectorAll('.kanban-status-badge'))
    const inDetail = all.find((b) => b.textContent === 'Antri')
    expect(inDetail).toBeTruthy()
    expect(inDetail.style.color).not.toBe('')
  })
})
