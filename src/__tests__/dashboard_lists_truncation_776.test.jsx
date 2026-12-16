// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { api } from '../lib/api'
import Dashboard from '../components/Dashboard'
vi.mock('../lib/api', () => ({ api: vi.fn() }))
afterEach(() => { cleanup(); vi.resetAllMocks() })

const res = { load: '0.1', ram_mb: 100, containers: [] }

async function openDashWith(props) {
  api.mockImplementation(path => {
    if (path === 'dashboard/stats') return Promise.resolve({ tasks_total: 0, logs: props.logs || [] })
    if (path === 'tasks') return Promise.resolve({ tasks: props.tasks || null })
    if (path === 'projects') return Promise.resolve({ projects: props.projects || null })
    return Promise.resolve(props.res || res)
  })
  render(<Dashboard />)
  fireEvent.click(screen.getByRole('button', { name: 'Dashboard' }))
  await screen.findByText('Belum ada log.')
}

describe('Dashboard proyek/task/container truncation notices (siklus 776)', () => {
  it('shows notice when more than 6 projects', async () => {
    const projects = Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, name: `Proyek ${i}`, status: 'done' }))
    await openDashWith({ projects })
    expect(screen.getByRole('note').textContent).toContain('Menampilkan 6 proyek teratas dari 9')
    expect(document.querySelectorAll('.dash-row').length).toBe(6)
  })

  it('no project notice when 6 or fewer', async () => {
    await openDashWith({ projects: [{ id: 'p1', name: 'Solo', status: 'done' }] })
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('shows notice when more than 7 tasks', async () => {
    const tasks = Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, title: `Task ${i}`, status: 'done' }))
    await openDashWith({ tasks })
    expect(screen.getByRole('note').textContent).toContain('Menampilkan 7 task terbaru dari 10')
  })

  it('no task notice when 7 or fewer', async () => {
    await openDashWith({ tasks: [{ id: 't1', title: 'Satu', status: 'done' }] })
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('shows sandbox container notice when more than 8 match', async () => {
    const containers = Array.from({ length: 11 }, (_, i) => ({ name: `wfs-sandbox-${i}`, cpu: '1%', mem: '10MB' }))
    await openDashWith({ res: { load: '0.1', ram_mb: 100, containers } })
    expect(screen.getByRole('note').textContent).toContain('Menampilkan 8 container dari 11')
  })

  it('no container notice when 8 or fewer', async () => {
    const containers = Array.from({ length: 3 }, (_, i) => ({ name: `wfs-sandbox-${i}`, cpu: '1%', mem: '10MB' }))
    await openDashWith({ res: { load: '0.1', ram_mb: 100, containers } })
    expect(screen.queryByRole('note')).toBeNull()
  })
})
