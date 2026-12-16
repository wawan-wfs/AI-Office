// @vitest-environment jsdom
// Siklus 773: guard — daftar "Task Terkini" TeamStats menampilkan slice(-8)
// tanpa pemberitahuan saat total task > 8; task lebih lama hilang diam-diam.
// Paritas pola notice truncation siklus 772 (SecureProjectPanel).
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TeamStats from '../components/TeamStats'

function setupPanel(tasks) {
  const fetchMock = vi.fn((url) => {
    const body = url.endsWith('/tasks') ? { tasks }
      : url.endsWith('/resources') ? { load: '0.1', ram_mb: 100, containers: [] }
      : {}
    return Promise.resolve({ ok: true, json: async () => body })
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<TeamStats />)
  fireEvent.click(screen.getByRole('button', { name: /Statistik tim/i }))
}

const mkTasks = (n) => Array.from({ length: n }, (_, i) => ({
  id: 't-' + String(i).padStart(2, '0'),
  title: 'Task ' + i,
  status: 'done',
  agent_id: 'agent-a',
  files: [],
}))

describe('teamstats recent tasks truncation notice (siklus 773)', () => {
  beforeEach(() => { vi.stubGlobal('fetch', vi.fn()); localStorage.clear() })
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear() })

  it('shows explicit note when tasks list is truncated (>8)', async () => {
    setupPanel(mkTasks(11))
    await waitFor(() => expect(screen.getByText(/Task Terkini/)).toBeTruthy())
    const note = screen.getByRole('note')
    expect(note.textContent).toContain('Menampilkan 8 task terbaru dari 11')
    // hanya 8 baris task dirender
    expect(screen.getAllByText(/#t-\d+/).length).toBeLessThanOrEqual(8)
  })

  it('shows no note when tasks fit (<=8)', async () => {
    setupPanel(mkTasks(6))
    await waitFor(() => expect(screen.getByText(/Task Terkini/)).toBeTruthy())
    expect(screen.queryByRole('note')).toBeNull()
  })
})
