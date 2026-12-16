// Siklus 799 — badge proyek readabel di baris "Task terkini" Dashboard.
// Paritas TaskBoard 797/798: task.project bisa id numerik → nama dari GET /projects.
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import Dashboard from '../components/Dashboard.jsx'

vi.mock('../lib/api', () => ({ api: vi.fn() }))
import { api } from '../lib/api'

const PROJECTS = { projects: [{ id: 6, name: 'WFS Landing 3D Motion' }, { id: 3, name: 'dibantuin FINAL' }] }

function mockApi({ taskProject, withProjects = true } = {}) {
  api.mockImplementation((path) => {
    if (path === 'projects') return withProjects ? Promise.resolve(PROJECTS) : Promise.resolve({ projects: [] })
    if (path === 'tasks') return Promise.resolve({ tasks: [{ id: 42, title: 'Task Uji', status: 'running', agent_id: 'dev-1', project: taskProject }] })
    if (path === 'status') return Promise.resolve({ agents: 26 })
    return Promise.resolve({})
  })
}

async function openDash() {
  render(<Dashboard />)
  fireEvent(window, new Event('wfs-toggle-dashboard'))
  await vi.waitFor(() => expect(api).toHaveBeenCalledWith('projects', expect.anything()))
  await vi.waitFor(() => screen.getByText('Task Uji'))
}

beforeEach(() => { vi.clearAllMocks() })
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('Dashboard task project badge (799)', () => {
  it('project id numerik → badge nama dari GET /projects', async () => {
    mockApi({ taskProject: '6' })
    await openDash()
    expect(screen.getByTitle('Proyek: WFS Landing 3D Motion')).toBeTruthy()
    expect(screen.getByTitle('Proyek: WFS Landing 3D Motion').className).toContain('kanban-project-badge')
  })

  it('project sudah nama → badge apa adanya', async () => {
    mockApi({ taskProject: 'dibantuin FINAL' })
    await openDash()
    expect(screen.getByTitle('Proyek: dibantuin FINAL')).toBeTruthy()
  })

  it('tanpa project → tanpa badge', async () => {
    mockApi({ taskProject: undefined })
    await openDash()
    expect(screen.queryByTitle(/Proyek:/)).toBeNull()
  })

  it('id tak dikenal (map kosong) → fallback nilai mentah', async () => {
    mockApi({ taskProject: '99', withProjects: false })
    await openDash()
    expect(screen.getByTitle('Proyek: 99')).toBeTruthy()
  })
})
