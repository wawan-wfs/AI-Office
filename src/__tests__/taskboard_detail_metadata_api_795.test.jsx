// @vitest-environment jsdom
// Siklus 795 — dialog detail: badge 📁/💬 QA kini juga membaca detail API
// (GET /tasks/{id}) — list poll ramping bisa tanpa files/review padahal
// detail memuatnya; badge tak boleh hilang hanya karena list ramping.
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

describe('taskboard detail metadata from API (siklus 795)', () => {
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

  it('list tanpa files/review tapi detail API memuat → badge tetap tampil', async () => {
    await openDetail(TASK('t1', 'done'), { id: 't1', files: ['out/x.log', 'out/y.log'], review: 'QA ok' })
    const detailHost = screen.getByText((_, el) => el?.textContent === '← Kembali').parentElement
    expect(detailHost.querySelector('.kanban-file-badge').textContent).toContain('2')
    expect(detailHost.querySelector('.kanban-qa-badge').textContent).toContain('QA')
    expect(screen.getByText('QA ok')).toBeTruthy()
  })

  it('detail kosong (files/review null) tetap fallback ke data list', async () => {
    await openDetail(TASK('t2', 'review', { files: ['a.txt'], review: 'list-review' }), { id: 't2', files: null, review: null })
    const detailHost = screen.getByText((_, el) => el?.textContent === '← Kembali').parentElement
    expect(detailHost.querySelector('.kanban-file-badge').textContent).toContain('1')
    expect(detailHost.querySelector('.kanban-qa-badge')).toBeTruthy()
    expect(screen.getByText('list-review')).toBeTruthy()
  })

  it('detail maupun list tanpa file/review → blok Metadata tak dirender', async () => {
    await openDetail(TASK('t3', 'pending'), { id: 't3' })
    expect(screen.queryByText('Metadata')).toBeNull()
    expect(document.querySelector('.kanban-file-badge')).toBeNull()
    expect(document.querySelector('.kanban-qa-badge')).toBeNull()
  })
})
