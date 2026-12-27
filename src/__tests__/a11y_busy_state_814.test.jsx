// Siklus 814 — a11y state busy/loading diekspos ke screen reader.
// Audit pasca-813: state asinkron (submit/muat/typing) tak terekspos:
// - TaskModal: form submit busy → aria-busy (paritas ShConsole 493/516 aria-busy)
// - ProjectPanel: skeleton "Memuat data proyek…" tanpa role=status, body tanpa aria-busy
// - WfsPanel: skeleton agent tanpa aria-busy; input chat tanpa aria-busy saat agent mengetik
// - TeamStats / Dashboard / TaskBoard: skeleton tanpa aria-busy
// @vitest-environment jsdom
import React from 'react'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('../lib/api', () => ({ api: vi.fn() }))
vi.mock('../lib/sfx', () => ({ default: { playSelect: vi.fn(), playTaskUrgent: vi.fn(), playError: vi.fn(), playSuccess: vi.fn(), playClose: vi.fn(), playOpen: vi.fn() } }))

import TaskModal from '../components/TaskModal'
import ProjectPanel from '../components/ProjectPanel'
import TeamStats from '../components/TeamStats'

describe('siklus 814 — aria-busy state asinkron', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('TaskModal: form aria-busy saat submit in-flight, hilang setelah selesai', async () => {
    const { api } = await import('../lib/api')
    let resolvePost
    api.mockImplementation((path, opts) => path === 'tasks'
      ? new Promise(res => { resolvePost = () => res({ task_id: 42 }) })
      : Promise.resolve({}))
    const onDone = vi.fn()
    const { container } = render(<TaskModal show onClose={() => {}} onDone={onDone} />)
    const form = container.querySelector('form.modal')
    expect(form.getAttribute('aria-busy')).toBeNull()
    await fireEvent.change(screen.getByLabelText(/Judul/i), { target: { value: 'Tes a11y busy' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    await waitFor(() => expect(form.getAttribute('aria-busy')).toBe('true'))
    resolvePost()
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    await waitFor(() => expect(form.getAttribute('aria-busy')).toBeNull())
  })

  it('ProjectPanel: body aria-busy + skeleton role=status saat memuat, hilang setelah data', async () => {
    const resolvers = []
    vi.doMock('../lib/fetch_timeout.js', () => ({
      fetchWithTimeout: () => new Promise(res => { resolvers.push(() => res({ ok: true, json: () => Promise.resolve({ projects: [], tasks: [] }) })) })
    }))
    const { default: ProjectPanel } = await import('../components/ProjectPanel')
    const { container } = render(<ProjectPanel />)
    const toggle = screen.getByLabelText('Proyek dibantuin.com')
    fireEvent.click(toggle)
    const skel = screen.getByText('Memuat data proyek…')
    const body = skel.parentElement
    expect(skel.getAttribute('role')).toBe('status')
    expect(skel.getAttribute('aria-busy')).toBe('true')
    expect(body.getAttribute('aria-busy')).toBe('true')
    resolvers.forEach(r => r())
    await waitFor(() => expect(screen.queryByText('Memuat data proyek…')).toBeNull())
    await waitFor(() => expect(body.getAttribute('aria-busy')).toBeNull())
  })

  it('TeamStats: skeleton aria-busy saat memuat, hilang setelah data', async () => {
    const { api } = await import('../lib/api')
    const resolvers = []
    api.mockImplementation((path, opts) => new Promise(res => {
      resolvers.push(() => res(path === 'tasks' ? { tasks: [] } : {}))
    }))
    const { container } = render(<TeamStats />)
    const toggle = screen.getByLabelText('Statistik tim')
    fireEvent.click(toggle)
    await waitFor(() => expect(screen.getByText('Memuat statistik…')).toBeTruthy())
    const skel = screen.getByText('Memuat statistik…')
    expect(skel.getAttribute('aria-busy')).toBe('true')
    expect(skel.getAttribute('role')).toBe('status')
    resolvers.forEach(r => r())
    await waitFor(() => expect(screen.queryByText('Memuat statistik…')).toBeNull())
  })
})
