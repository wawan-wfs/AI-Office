// Siklus 802 — badge status & proyek readabel di kartu task aktif AgentInspector.
// Paritas TaskBoard 797/798 + Dashboard 799 + TeamStats 800 + ProjectPanel 801:
// task.project bisa id numerik → nama dari GET /projects; status mentah
// ('done') → label readabel satu sumber task_status_colors; fallback nilai
// mentah, tak pernah blank; tanpa project → tanpa badge proyek.
// @vitest-environment jsdom
import React from 'react'
import { render, screen, waitFor, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AgentInspector from '../components/AgentInspector'

const PROJECTS = { projects: [{ id: 6, name: 'WFS Landing 3D Motion' }, { id: 3, name: 'dibantuin FINAL' }] }

const AGENT = { name: 'Test Agent', role: 'Dev', floor: '1' }

function setupInspector({ project, status = 'running', withProjects = true } = {}) {
  const fetchMock = vi.fn((url) => {
    const body = url.endsWith('/projects') ? (withProjects ? PROJECTS : { projects: [] }) : {}
    return Promise.resolve({ ok: true, json: async () => body })
  })
  vi.stubGlobal('fetch', fetchMock)
  window.__wfsAgentIdList = [{ name: 'Test Agent', id: '42' }]
  window.__wfsRunningTasks = { byAgent: { '42': { id: '77', title: 'Task Aktif 77', status, project } } }
  render(<AgentInspector agent={AGENT} onClose={() => {}} />)
}

beforeEach(() => { vi.stubGlobal('fetch', vi.fn()); localStorage.clear() })
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
  delete window.__wfsAgentIdList
  delete window.__wfsRunningTasks
})

describe('agent inspector active task badges (siklus 802)', () => {
  it('project id numerik → badge nama dari GET /projects + label status readabel', async () => {
    setupInspector({ project: '6', status: 'done' })
    expect(screen.getByText(/Mengerjakan Task #77/)).toBeTruthy()
    const badge = await screen.findByTitle('Proyek: WFS Landing 3D Motion')
    expect(badge.className).toContain('kanban-project-badge')
    const st = screen.getByTestId('agent-active-task-status')
    expect(st.className).toContain('kanban-status-badge')
    expect(st.textContent).toContain('Selesai')
  })

  it('project sudah nama → badge apa adanya; id tak dikenal → fallback nilai mentah', async () => {
    setupInspector({ project: 'dibantuin FINAL', status: 'running' })
    expect(await screen.findByTitle('Proyek: dibantuin FINAL')).toBeTruthy()
    cleanup()
    setupInspector({ project: '99', withProjects: false })
    expect(await screen.findByTitle('Proyek: 99')).toBeTruthy()
  })

  it('tanpa project → tanpa badge proyek; status tetap berlabel (tidak blank)', async () => {
    setupInspector({ project: undefined, status: 'review' })
    await waitFor(() => expect(screen.getByText(/Mengerjakan Task #77/)).toBeTruthy())
    expect(screen.queryByTitle(/Proyek:/)).toBeNull()
    const st = screen.getByTestId('agent-active-task-status')
    expect(st.className).toContain('kanban-status-badge')
    expect(st.textContent.length).toBeGreaterThan(0)
  })
})
