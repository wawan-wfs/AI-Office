// @vitest-environment jsdom
// Siklus 792: dialog detail TaskBoard kini menampilkan blok Hasil Agen dengan
// status keberhasilan task. Dulu detail selalu merender "Hasil Agen" polos —
// task gagal tampil seolah sukses tanpa pembeda visual, padahal kanban card
// punya kolom Gagal + warna status merah.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard.jsx'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

const TASKS = [
  { id: 'ok1', title: 'Deploy pipeline Docker', status: 'done', agent_id: 'alfa-01', role: 'backend', created_at: new Date().toISOString(), result: 'build sukses' },
  { id: 'fail1', title: 'Audit keamanan gateway', status: 'failed', agent_id: 'bravo-02', role: 'security', created_at: new Date().toISOString(), result: 'probe gagal: timeout' },
]

afterEach(cleanup)

describe('taskboard result status visual (siklus 792)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    document.body.innerHTML = ''
  })

  async function openDetail(task) {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks: [task] })
      if (endpoint === `tasks/${task.id}`) return Promise.resolve({ task })
      return Promise.resolve({})
    })
    render(<TaskBoard />)
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => {
      expect(document.body.textContent).toContain(task.title)
    })
    fireEvent.click([...document.querySelectorAll('.taskrow')].find(r => r.textContent.includes(task.title)))
    await waitFor(() => {
      expect(document.body.textContent).toContain('← Kembali')
    })
  }

  it('task selesai: blok hasil berstatus keberhasilan (bukan gagal)', async () => {
    await openDetail(TASKS[0])
    expect(document.body.textContent.replace(/\s+/g, ' ')).toContain('Hasil Agen — Berhasil')
    expect(screen.queryByText('Hasil Agen — Gagal')).toBeNull()
    expect(document.body.textContent).toContain('build sukses')
  })

  it('task gagal: blok hasil berstatus gagal dgn warna merah status', async () => {
    await openDetail(TASKS[1])
    expect(document.body.textContent.replace(/\s+/g, ' ')).toContain('Hasil Agen — Gagal')
    expect(screen.queryByText('Hasil Agen — Berhasil')).toBeNull()
    expect(document.body.textContent).toContain('probe gagal: timeout')
  })

  it('task tanpa hasil: tidak ada blok Hasil Agen palsu', async () => {
    await openDetail({ ...TASKS[0], id: 'nores', result: undefined })
    expect(screen.queryByText(/Hasil Agen/)).toBeNull()
  })
})
