// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import ShConsole from '../components/ShConsole.jsx'

// Siklus 804 — badge proyek readabel di baris Tasks ShConsole (paritas 797/799/800):
// id numerik → nama via GET /projects; nama apa adanya; id tak dikenal → fallback;
// tanpa project → tanpa badge.

const PROJECTS = [{ id: 6, name: 'WFS Landing 3D Motion', description: 'd', status: 'running' }]
const TASKS = [
  { id: '11', title: 'Task A', status: 'done', project: '6', role: 'dev', agent_id: 'a1' },
  { id: '12', title: 'Task B', status: 'done', project: 'WFS Landing 3D Motion', role: 'dev', agent_id: 'a1' },
  { id: '13', title: 'Task C', status: 'done', project: '999', role: 'dev', agent_id: 'a1' },
  { id: '14', title: 'Task D', status: 'done', role: 'dev', agent_id: 'a1' },
]

function stubFetch() {
  return vi.stubGlobal('fetch', vi.fn(async (url) => {
    const u = String(url)
    if (u.includes('/wfs-api/tasks')) return { ok: true, json: async () => ({ tasks: TASKS }) }
    if (u.includes('/wfs-api/projects')) return { ok: true, json: async () => ({ projects: PROJECTS }) }
    return { ok: true, json: async () => ({}) }
  }))
}

async function openTasksTab() {
  stubFetch()
  render(<ShConsole show onClose={() => {}} />)
  fireEvent.click(screen.getByRole('button', { name: 'Tab Tasks' }))
  await waitFor(() => expect(screen.getByText(/Task A/)).toBeTruthy())
}

afterEach(cleanup)

describe('ShConsole tasks project badge (804)', () => {
  it('id numerik → nama proyek dari GET /projects', async () => {
    await openTasksTab()
    expect(screen.getAllByText('WFS Landing 3D Motion', { selector: '.kanban-project-badge' }).length).toBeGreaterThanOrEqual(1)
  })

  it('nama proyek apa adanya + id tak dikenal → fallback nilai mentah', async () => {
    await openTasksTab()
    expect(screen.getByText('999', { selector: '.kanban-project-badge' })).toBeTruthy()
    expect(screen.getAllByText('WFS Landing 3D Motion').length).toBeGreaterThanOrEqual(1)
  })

  it('tanpa project → tanpa badge proyek pada baris itu', async () => {
    await openTasksTab()
    const row = screen.getByText(/Task D/).closest('div')
    expect(row.querySelector('.kanban-project-badge')).toBeNull()
  })
})
