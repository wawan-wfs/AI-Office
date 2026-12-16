// @vitest-environment jsdom
// Siklus 786: de-dup status di baris list TaskBoard — pasca-785 status badge
// berwarna ditambahkan, tapi teks '· status' polos di baris meta belum dihapus,
// sehingga status tampil GANDA. Kartu kanban hanya menampilkan status sekali
// sebagai badge; baris list kini sama (badge saja).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard.jsx'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

const TASK = (id, status) => ({
  id,
  title: `Tugas ${id}`,
  status,
  agent_id: 'alfa-01',
  created_at: '2026-12-16T08:00:00Z',
})

afterEach(cleanup)

describe('taskboard list row status dedup (siklus 786)', () => {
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

  it('status tampil tepat 1x sebagai badge berwarna, tanpa duplikat di baris meta', async () => {
    await openList([TASK('t1', 'pending')])
    const badges = screen.getAllByText('Antri')
    expect(badges.length).toBe(1)
    const badge = badges[0].closest('.kanban-status-badge')
    expect(badge).not.toBeNull()
    // baris meta tidak lagi memuat segmen '· <status>'
    const meta = badge.closest('.taskrow').querySelector('.note')
    expect(meta.textContent).not.toMatch(/·\s*Antri/)
    expect(meta.textContent).toContain('alfa-01')
  })

  it('status tak dikenal tetap tampil 1x (fallback label ternormalisasi)', async () => {
    await openList([TASK('t2', 'status_aneh')])
    const badges = document.querySelectorAll('.taskrow .kanban-status-badge')
    expect(badges.length).toBe(1)
    const meta = badges[0].closest('.taskrow').querySelector('.note')
    expect(meta.textContent).not.toMatch(/·\s*status_aneh/)
  })
})
