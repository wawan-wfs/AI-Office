// @vitest-environment jsdom
// Siklus 774: guard — daftar kontainer HOST TeamStats menampilkan slice(0, 9)
// tanpa pemberitahuan saat total kontainer > 9 (paritas notice truncation 773).
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TeamStats from '../components/TeamStats'

const mkContainers = (n) => Array.from({ length: n }, (_, i) => ({
  name: 'wfs-agent-sbx-' + i,
  cpu: '1%',
  mem: '10MB',
}))

function setupPanel(containers) {
  const fetchMock = vi.fn((url) => {
    const body = url.endsWith('/tasks') ? { tasks: [] }
      : url.endsWith('/resources') ? { load: '0.1', ram_mb: 100, containers }
      : {}
    return Promise.resolve({ ok: true, json: async () => body })
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<TeamStats />)
  fireEvent.click(screen.getByRole('button', { name: /Statistik tim/i }))
}

describe('teamstats host containers truncation notice (siklus 774)', () => {
  beforeEach(() => { vi.stubGlobal('fetch', vi.fn()); localStorage.clear() })
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear() })

  it('shows explicit note when containers are truncated (>9)', async () => {
    setupPanel(mkContainers(12))
    await waitFor(() => expect(screen.getByText(/HOST:/)).toBeTruthy())
    const note = screen.getByRole('note')
    expect(note.textContent).toContain('Menampilkan 9 dari 12 kontainer')
    // hanya 9 baris kontainer dirender (baris + note)
    const rows = screen.getAllByText(/sbx-\d+/)
    expect(rows.length).toBeLessThanOrEqual(9)
  })

  it('shows no note when containers fit (<=9)', async () => {
    setupPanel(mkContainers(7))
    await waitFor(() => expect(screen.getByText(/HOST:/)).toBeTruthy())
    expect(screen.queryByRole('note')).toBeNull()
  })
})
