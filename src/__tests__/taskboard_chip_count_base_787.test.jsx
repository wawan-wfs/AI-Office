// @vitest-environment jsdom
// Siklus 787: angka chip filter status TaskBoard kini dihitung dari BASIS filter
// aktif (pencarian q, tag, rentang tanggal, divisi) TANPA filter status itu
// sendiri. Dulu count(s) hanya memperhitungkan divisi — saat pencarian aktif,
// chip 'Semua 17' tetap menampilkan angka global padahal list hanya berisi
// hasil pencarian (mis. 2), membuat angka chip tidak cocok dgn list yang terlihat.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard.jsx'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

const TASK = (id, title, status) => ({
  id,
  title,
  status,
  agent_id: 'alfa-01',
  role: 'backend',
  created_at: '2026-12-16T08:00:00Z',
})

const TASKS = [
  TASK('t1', 'Deploy pipeline Docker', 'pending'),
  TASK('t2', 'Docker compose refactor', 'done'),
  TASK('t3', 'Audit keamanan gateway', 'running'),
  TASK('t4', 'Cleanup log basi', 'failed'),
]

afterEach(cleanup)

describe('taskboard chip filter count basis filter aktif (siklus 787)', () => {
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
      expect(document.body.textContent).toContain('Deploy pipeline Docker')
    })
  }

  function chip(label) {
    // Chip filter status memakai className 'btn'; chip divisi 'div-chip' —
    // jangan sampai tertukar dgn chip 'Semua' divisi yang teksnya sama.
    return screen.getAllByRole('button').find((b) =>
      b.className.includes('btn') && b.textContent.trim().startsWith(label)
    )
  }

  function chipCount(label) {
    const b = chip(label)
    if (!b) return -1
    return Number((b.textContent.trim().match(/(\d+)\s*$/) || [])[1])
  }

  it('tanpa filter: angka chip = jumlah global per status', async () => {
    await openList(TASKS)
    expect(chipCount('Semua')).toBe(4)
    expect(chipCount('Antri')).toBe(1)
    expect(chipCount('Selesai')).toBe(1)
  })

  it('dengan pencarian aktif: angka chip mengikuti basis hasil pencarian, bukan global', async () => {
    await openList(TASKS)
    const input = screen.getByLabelText('Cari task')
    fireEvent.change(input, { target: { value: 'Docker' } })

    // hanya 2 task berjudul Docker (t1 pending, t2 done)
    await waitFor(() => {
      expect(screen.queryByText('Audit keamanan gateway')).toBeNull()
    })
    expect(chipCount('Semua')).toBe(2)
    expect(chipCount('Antri')).toBe(1)
    expect(chipCount('Selesai')).toBe(1)
    expect(chipCount('Gagal')).toBe(0)
  })

  it('pencarian tanpa hasil: semua chip 0 dan pesan kosong tampil', async () => {
    await openList(TASKS)
    const input = screen.getByLabelText('Cari task')
    fireEvent.change(input, { target: { value: 'zzz-tidak-ada' } })
    await waitFor(() => {
      expect(screen.queryByText('Deploy pipeline Docker')).toBeNull()
    })
    expect(chipCount('Semua')).toBe(0)
    expect(chipCount('Antri')).toBe(0)
    expect(document.body.textContent).toContain('Tidak ada task yang cocok.')
  })
})
