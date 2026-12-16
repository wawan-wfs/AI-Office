// @vitest-environment jsdom
// Siklus 772: guard — saat jobs > 20, daftar terpotong HARUS diberi tahu
// eksplisit (role=note), bukan baris menghilang diam-diam.
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SecureProjectPanel from '../components/SecureProjectPanel'

const TOKEN = 'x'.repeat(43)

function setupPanel(jobs) {
  const fetchMock = vi.fn((url) => {
    const body = url.endsWith('/jobs') ? { jobs }
      : url.endsWith('/budget') ? { approved: true, cap_microusd: 1000, remaining_microusd: 300 }
      : { events: [] }
    return Promise.resolve({ ok: true, json: async () => body })
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<SecureProjectPanel />)
  fireEvent.click(screen.getByRole('button', { name: /Buka kontrol proyek/i }))
  fireEvent.change(screen.getByLabelText('Project ID terautentikasi'), { target: { value: 'alpha' } })
  fireEvent.change(screen.getByLabelText('Bearer token operator'), { target: { value: TOKEN } })
  fireEvent.click(screen.getByRole('button', { name: /Muat data nyata/i }))
}

const mkJobs = (n) => Array.from({ length: n }, (_, i) => ({ id: 'job-' + i, role: 'backend', status: 'queued' }))

describe('secure jobs truncation notice (siklus 772)', () => {
  beforeEach(() => { vi.stubGlobal('fetch', vi.fn()); localStorage.clear() })
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear() })

  it('shows explicit note when jobs list is truncated (>20)', async () => {
    setupPanel(mkJobs(25))
    await waitFor(() => expect(screen.getByText(/Job database \(25\)/)).toBeTruthy())
    const note = screen.getByRole('note')
    expect(note.textContent).toContain('Menampilkan 20 dari 25 job')
    // hanya 20 baris job dirender
    expect(screen.getAllByText(/job-\d+/).length).toBeLessThanOrEqual(20)
  })

  it('shows no note when jobs fit (<=20)', async () => {
    setupPanel(mkJobs(12))
    await waitFor(() => expect(screen.getByText(/Job database \(12\)/)).toBeTruthy())
    expect(screen.queryByRole('note')).toBeNull()
  })
})
