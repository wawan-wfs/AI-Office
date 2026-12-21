// @vitest-environment jsdom
// Siklus 790: angka di dropdown rentang waktu (dateStats) & tombol 🔥 urgent
// (priorityBreakdown) kini dihitung dari BASIS filter aktif (pencarian q,
// tag, divisi) TANPA dimensi yang diwakili kontrol itu sendiri. Dulu keduanya
// dihitung dari seluruh tasks — saat pencarian aktif, opsi 'Hari Ini (4)'
// tetap menampilkan angka global padahal hasil terlihat hanya 2, dan tombol
// 🔥 menampilkan jumlah urgent global yang tidak ada di hasil pencarian.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard.jsx'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

function iso(offsetHours) {
  return new Date(Date.now() + offsetHours * 3600 * 1000).toISOString()
}

// Jangkar tengah hari ini: hasil uji tidak flaky bila dijalankan dini hari
// (dulu iso(-2) bisa jatuh kemarin saat run sekitar 00:00-02:00).
function isoToday(offsetHours) {
  const noon = new Date()
  noon.setHours(12, 0, 0, 0)
  return new Date(noon.getTime() + offsetHours * 3600 * 1000).toISOString()
}

const TASKS = [
  { id: 't1', title: 'Deploy pipeline Docker', status: 'pending', agent_id: 'alfa-01', role: 'backend', priority: 'urgent', created_at: isoToday(0) },
  { id: 't2', title: 'Docker compose refactor', status: 'done', agent_id: 'alfa-01', role: 'backend', priority: 'urgent', created_at: isoToday(-48) },
  { id: 't3', title: 'Audit keamanan gateway', status: 'running', agent_id: 'bravo-02', role: 'security', priority: 'high', created_at: isoToday(-2) },
  { id: 't4', title: 'Cleanup log basi', status: 'failed', agent_id: 'bravo-02', role: 'security', priority: 'normal', created_at: isoToday(-72) },
]

afterEach(cleanup)

describe('taskboard date/urgent stat basis filter aktif (siklus 790)', () => {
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

  it('dropdown rentang waktu: tanpa filter angka global; dengan pencarian angka mengikuti basis', async () => {
    await openList(TASKS)
    const select = screen.getByLabelText('Rentang waktu task')
    // tanpa filter: 'Semua (4)', 'Hari Ini' = t1 + t3 = 2
    expect(select.textContent).toContain('Semua (4)')
    expect(select.textContent).toContain('Hari Ini (2)')

    // pencarian 'Docker' → hanya t1 (hari ini) + t2 (48 jam lalu)
    const input = screen.getByLabelText('Cari task')
    fireEvent.change(input, { target: { value: 'Docker' } })
    await waitFor(() => {
      expect(screen.queryByText('Audit keamanan gateway')).toBeNull()
    })
    expect(select.textContent).toContain('Semua (2)')
    expect(select.textContent).toContain('Hari Ini (1)')
  })

  it('pencarian tanpa hasil: semua angka dropdown 0', async () => {
    await openList(TASKS)
    const input = screen.getByLabelText('Cari task')
    fireEvent.change(input, { target: { value: 'zzz-tidak-ada' } })
    await waitFor(() => {
      expect(screen.queryByText('Deploy pipeline Docker')).toBeNull()
    })
    const select = screen.getByLabelText('Rentang waktu task')
    expect(select.textContent).toContain('Semua (0)')
    expect(select.textContent).toContain('Hari Ini (0)')
  })

  it('tombol 🔥 urgent: tanpa filter = jumlah urgent global; dengan pencarian = urgent di hasil', async () => {
    await openList(TASKS)
    const btn = () => screen.getByRole('button', { name: /Filter prioritas urgent/ })
    expect(btn().textContent).toContain('2') // t1 + t2 urgent global

    const input = screen.getByLabelText('Cari task')
    fireEvent.change(input, { target: { value: 'Docker' } })
    await waitFor(() => {
      expect(screen.queryByText('Audit keamanan gateway')).toBeNull()
    })
    // hasil 'Docker' = t1 (urgent, hari ini) + t2 (urgent) → tetap 2
    expect(btn().textContent).toContain('2')

    fireEvent.change(input, { target: { value: 'Audit' } })
    await waitFor(() => {
      expect(screen.queryByText('Deploy pipeline Docker')).toBeNull()
    })
    // hasil 'Audit' hanya t3 (high) → tombol 🔥 tidak tampil (0 urgent)
    expect(screen.queryByRole('button', { name: /Filter prioritas urgent/ })).toBeNull()
  })
})
