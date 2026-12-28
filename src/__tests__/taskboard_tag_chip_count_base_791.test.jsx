// @vitest-environment jsdom
// Siklus 791: jumlah di chip tag TaskBoard dihitung dari BASIS filter aktif
// (q pencarian, status, rentang tanggal, divisi) TANPA dimensi tag itu sendiri.
// Dulu tagCloud hanya memperhitungkan divisi: saat pencarian aktif, angka chip
// tetap global padahal hasil terlihat lebih sedikit, dan tag tanpa kecocokan
// tetap tampil di strip. Kini angka chip cocok dgn hasil yang terlihat dan tag
// tanpa kecocokan menghilang dari strip.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard.jsx'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

const TASKS = [
  { id: 't1', title: 'Deploy pipeline Docker', status: 'pending', agent_id: 'alfa-01', role: 'backend', priority: 'urgent', created_at: new Date().toISOString(), tags: ['docker', 'ci'] },
  { id: 't2', title: 'Docker compose refactor', status: 'done', agent_id: 'alfa-01', role: 'backend', priority: 'high', created_at: new Date().toISOString(), tags: ['docker'] },
  { id: 't3', title: 'Audit keamanan gateway', status: 'running', agent_id: 'bravo-02', role: 'security', priority: 'high', created_at: new Date().toISOString(), tags: ['security'] },
]

afterEach(cleanup)

describe('taskboard tag chip count basis filter aktif (siklus 791)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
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

  it('tanpa filter angka chip global; saat pencarian angka mengikuti basis', async () => {
    await openList(TASKS)
    const strip = screen.getByRole('group', { name: 'Filter berdasarkan tag task' })
    expect(strip.textContent).toContain('Docker')
    expect(strip.textContent).toContain('2')

    // pencarian 'Docker' → t1 + t2 cocok (punya tag docker); 'Security' tak ada di hasil
    const input = screen.getByLabelText('Cari task')
    fireEvent.change(input, { target: { value: 'Docker' } })
    await waitFor(() => {
      expect(screen.queryByText('Audit keamanan gateway')).toBeNull()
    })
    expect(strip.textContent).toContain('1')
    expect(strip.textContent).not.toContain('Security')
  })

  it('pencarian tanpa hasil: chip tag tak tampil (hanya label + Semua)', async () => {
    await openList(TASKS)
    const input = screen.getByLabelText('Cari task')
    fireEvent.change(input, { target: { value: 'zzz-tidak-ada' } })
    await waitFor(() => {
      expect(screen.queryByText('Deploy pipeline Docker')).toBeNull()
    })
    expect(screen.queryByText('Docker')).toBeNull()
    expect(screen.queryByText('Security')).toBeNull()
  })

  it('rentang waktu Hari Ini: angka chip tag mengikuti basis tanggal', async () => {
    await openList(TASKS)
    const select = screen.getByLabelText('Rentang waktu task')
    fireEvent.change(select, { target: { value: 'today' } })
    await waitFor(() => {
      expect(screen.queryByText('Docker compose refactor')).toBeNull()
    })
    const strip = screen.getByRole('group', { name: 'Filter berdasarkan tag task' })
    expect(strip.textContent).toContain('2') // t1 (Docker) + t3 (Security) hari ini
    expect(screen.getAllByText('Security').length).toBeGreaterThan(0)
  })
})
