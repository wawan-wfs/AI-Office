// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { api } from '../lib/api'
import Dashboard from '../components/Dashboard'
vi.mock('../lib/api', () => ({ api: vi.fn() }))
afterEach(() => { cleanup(); vi.resetAllMocks() })

const res = { load: '0.1', ram_mb: 100, containers: [] }

async function openDashWith(logs) {
  api.mockImplementation(path => {
    if (path === 'dashboard/stats') return Promise.resolve({ tasks_total: 0, logs })
    if (path === 'tasks') return Promise.resolve({ tasks: [] })
    if (path === 'projects') return Promise.resolve({ projects: [] })
    return Promise.resolve(res)
  })
  render(<Dashboard />)
  fireEvent.click(screen.getByRole('button', { name: 'Dashboard' }))
  await screen.findByText(logs.length === 0 ? 'Belum ada log.' : (logs[0].message))
}

const mkLogs = n => Array.from({ length: n }, (_, i) => ({ id: `l${i}`, timestamp: 1700000000 + i, message: `log ${i}` }))

describe('Dashboard log truncation notice (siklus 775)', () => {
  it('shows notice when more than 8 logs, max 8 rows', async () => {
    await openDashWith(mkLogs(11))
    expect(screen.getByRole('note').textContent).toContain('Menampilkan 8 log terbaru dari 11')
    expect(document.querySelectorAll('.dash-log-row').length).toBe(8)
  })

  it('shows no notice when 8 or fewer logs', async () => {
    await openDashWith(mkLogs(6))
    expect(screen.queryByRole('note')).toBeNull()
    expect(document.querySelectorAll('.dash-log-row').length).toBe(6)
  })
})
