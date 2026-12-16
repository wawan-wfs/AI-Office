// Siklus 800 — badge proyek readabel di baris "Task Terkini" TeamStats.
// Paritas TaskBoard 797/798 + Dashboard 799: task.project bisa id numerik →
// nama dari GET /projects; tanpa project → tanpa badge; id tak dikenal → fallback.
// @vitest-environment jsdom
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TeamStats from '../components/TeamStats'

const PROJECTS = { projects: [{ id: 6, name: 'WFS Landing 3D Motion' }, { id: 3, name: 'dibantuin FINAL' }] }

function setupPanel(tasks, { withProjects = true } = {}) {
  const fetchMock = vi.fn((url) => {
    const body = url.endsWith('/tasks') ? { tasks }
      : url.endsWith('/projects') ? (withProjects ? PROJECTS : { projects: [] })
      : url.endsWith('/resources') ? { load: '0.1', ram_mb: 100, containers: [] }
      : {}
    return Promise.resolve({ ok: true, json: async () => body })
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<TeamStats />)
  fireEvent.click(screen.getByRole('button', { name: /Statistik tim/i }))
}

const mkTask = (id, project) => ({
  id, title: 'Task ' + id, status: 'running', agent_id: 'agent-a', files: [], project,
})

beforeEach(() => { vi.stubGlobal('fetch', vi.fn()); localStorage.clear() })
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear() })

describe('teamstats task project badge (siklus 800)', () => {
  it('project id numerik → badge nama dari GET /projects', async () => {
    setupPanel([mkTask('42', '6')])
    await waitFor(() => expect(screen.getByText(/Task Terkini/)).toBeTruthy())
    const badge = await screen.findByTitle('Proyek: WFS Landing 3D Motion')
    expect(badge.className).toContain('kanban-project-badge')
  })

  it('project sudah nama → badge apa adanya', async () => {
    setupPanel([mkTask('43', 'dibantuin FINAL')])
    await waitFor(() => expect(screen.getByText(/Task Terkini/)).toBeTruthy())
    expect(await screen.findByTitle('Proyek: dibantuin FINAL')).toBeTruthy()
  })

  it('tanpa project → tanpa badge', async () => {
    setupPanel([mkTask('44', undefined)])
    await waitFor(() => expect(screen.getByText(/Task Terkini/)).toBeTruthy())
    await waitFor(() => expect(screen.getByText(/agent-a/)).toBeTruthy())
    expect(screen.queryByTitle(/Proyek:/)).toBeNull()
  })

  it('id tak dikenal (map kosong) → fallback nilai mentah', async () => {
    setupPanel([mkTask('45', '99')], { withProjects: false })
    await waitFor(() => expect(screen.getByText(/Task Terkini/)).toBeTruthy())
    expect(await screen.findByTitle('Proyek: 99')).toBeTruthy()
  })
})
