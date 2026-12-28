// @vitest-environment jsdom
// Siklus 794 — dialog detail TaskBoard: badge file & QA berwarna (parity kartu kanban/baris list)
// + Ulasan QA kini mengutamakan detail API (GET /tasks/{id}), konsisten dgn Brief/Hasil Agen.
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

describe('taskboard detail metadata badges (siklus 794)', () => {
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

  it('task dgn files+review menampilkan badge 📁 2 & 💬 QA di dialog detail', async () => {
    await openDetail(TASK('t1', 'done', { files: ['out/a.log', 'out/b.txt'], review: 'Looks good' }))
    const detailHost = screen.getByText((_, el) => el?.textContent === '← Kembali').parentElement
    expect(detailHost.querySelector('.kanban-file-badge').textContent).toContain('2')
    expect(detailHost.querySelector('.kanban-file-badge').getAttribute('title')).toContain('2 file dihasilkan')
    expect(detailHost.querySelector('.kanban-qa-badge').textContent).toContain('QA')
    expect(screen.getByText('Looks good')).toBeTruthy()
  })

  it('task polos tanpa file/review tidak merender blok Metadata', async () => {
    await openDetail(TASK('t2', 'pending'))
    expect(screen.queryByText('Metadata')).toBeNull()
    expect(screen.queryByText('Ulasan QA')).toBeNull()
  })

  it('Ulasan QA diutamakan dari detail API ketika tersedia', async () => {
    await openDetail(TASK('t3', 'review', { review: 'fallback-list' }), { id: 't3', prompt: 'brief', result: 'ok', review: 'REVIEW-DARI-API' })
    await waitFor(() => expect(screen.getByText('REVIEW-DARI-API')).toBeTruthy())
    expect(screen.queryByText('fallback-list')).toBeNull()
  })
})
