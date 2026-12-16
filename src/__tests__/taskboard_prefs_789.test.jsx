// @vitest-environment jsdom
// Siklus 789 — persistensi preferensi papan task (viewMode & sortBy) ke
// localStorage. Dulu setiap remount papan selalu reset ke 'list' + 'newest':
// pilihan pengguna (Kanban / sort 'Baru Diubah') hilang tiap sesi.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard.jsx'
import { api } from '../lib/api'
import {
  TASKBOARD_PREFS_STORAGE_KEY,
  loadTaskBoardPrefs,
  saveTaskBoardPrefs,
} from '../scene/parts/kanban_spec.js'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

const TASKS = [
  { id: 't1', title: 'Deploy pipeline Docker', status: 'pending', agent_id: 'alfa-01', role: 'backend', created_at: '2026-12-16T08:00:00Z' },
  { id: 't2', title: 'Audit keamanan gateway', status: 'running', agent_id: 'beta-02', role: 'backend', created_at: '2026-12-16T07:00:00Z' },
]

afterEach(cleanup)

describe('taskboard prefs persist (siklus 789)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    document.body.innerHTML = ''
  })

  async function openBoard() {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks: TASKS })
      return Promise.resolve({})
    })
    render(<TaskBoard />)
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => {
      expect(document.body.textContent).toContain('Deploy pipeline Docker')
    })
  }

  it('ganti viewMode ke Kanban → tersimpan di localStorage', async () => {
    await openBoard()
    fireEvent.click(screen.getByRole('button', { name: 'Tampilan Papan Kolom' }))
    await waitFor(() => {
      expect(loadTaskBoardPrefs().viewMode).toBe('kanban')
    })
  })

  it('ganti sortBy → tersimpan; remount memulihkan keduanya (bukan reset ke list/newest)', async () => {
    await openBoard()
    const sort = screen.getByLabelText('Urutkan task')
    fireEvent.change(sort, { target: { value: 'updated' } })
    fireEvent.click(screen.getByRole('button', { name: 'Tampilan Papan Kolom' }))
    await waitFor(() => {
      expect(loadTaskBoardPrefs()).toEqual({ viewMode: 'kanban', sortBy: 'updated' })
    })

    // Remount penuh — preferensi dipulihkan
    cleanup()
    document.body.innerHTML = ''
    render(<TaskBoard />)
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => {
      expect(document.body.textContent).toContain('Deploy pipeline Docker')
    })
    expect(screen.getByLabelText('Urutkan task').value).toBe('updated')
    expect(screen.getByRole('button', { name: 'Tampilan Papan Kolom' }).className).toContain('active')
  })

  it('tanpa interaksi: localStorage tidak ditulis oleh mount/render awal', async () => {
    await openBoard()
    expect(localStorage.getItem(TASKBOARD_PREFS_STORAGE_KEY)).toBeNull()
  })
})

describe('taskboard prefs helpers satu sumber (siklus 789)', () => {
  beforeEach(() => { localStorage.clear() })

  it('saveTaskBoardPrefs menolak nilai tak valid (poison) & menyimpan yang sah', () => {
    expect(saveTaskBoardPrefs(localStorage, { viewMode: 'kanban', sortBy: 'updated' })).toBe(true)
    expect(loadTaskBoardPrefs()).toEqual({ viewMode: 'kanban', sortBy: 'updated' })

    localStorage.setItem(TASKBOARD_PREFS_STORAGE_KEY, JSON.stringify({ viewMode: 'grid', sortBy: 'hack<>' }))
    expect(loadTaskBoardPrefs()).toEqual({ viewMode: null, sortBy: null })

    localStorage.setItem(TASKBOARD_PREFS_STORAGE_KEY, 'bukan-json{{{')
    expect(loadTaskBoardPrefs()).toEqual({ viewMode: null, sortBy: null })
  })

  it('tanpa storage / storage kosong: fallback aman tanpa throw', () => {
    expect(loadTaskBoardPrefs(null)).toEqual({ viewMode: null, sortBy: null })
    expect(saveTaskBoardPrefs(null, { viewMode: 'kanban' })).toBe(false)
    expect(loadTaskBoardPrefs()).toEqual({ viewMode: null, sortBy: null })
  })
})
