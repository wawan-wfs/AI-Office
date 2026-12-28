// Siklus 805 — parity badge proyek: baris task ticker menampilkan nama proyek
// readabel (id numerik → nama via GET /projects; sudah nama → apa adanya;
// tanpa project → tanpa segmen; id tak dikenal → fallback nilai mentah).
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import Ticker from '../components/Ticker.jsx'
import React from 'react'

vi.mock('../lib/dialogA11y', () => ({
  useVisibilityPoll: (fn) => { React.useEffect(() => { fn() }) },
}))
vi.mock('../lib/api', () => ({
  api: vi.fn((path) => {
    if (path === 'tasks') return Promise.resolve({ tasks: [
      { id: '1', title: 'Task Satu', project: '6', status: 'done', agent_id: 'a1' },
      { id: '2', title: 'Task Dua', project: 'WFS Landing 3D Motion', status: 'running', agent_id: 'a1' },
      { id: '3', title: 'Task Tiga', project: '', status: 'pending' },
      { id: '4', title: 'Task Empat', project: '999', status: 'failed' },
    ] })
    if (path === 'agents') return Promise.resolve([{ id: 'a1', name: 'Agen Satu', status: 'Up' }])
    if (path === 'status') return Promise.resolve({ agents: [] })
    if (path === 'projects') return Promise.resolve({ projects: [{ id: 6, name: 'WFS Landing 3D Motion' }] })
    return Promise.resolve({})
  }),
}))
vi.mock('../scene/parts/agent_status.js', () => ({
  tickerPresenceSummary: () => null,
  sceneStateEqual: (a, b) => a === b,
  pollStateEqual: (a, b) => a === b,
  STATUS_HEX: {},
}))
vi.mock('../lib/uptime', () => ({ fmtUptime: () => '1 jam' }))
vi.mock('../scene/parts/kanban_spec.js', () => ({
  normalizeTaskStatus: (s) => String(s || '').toLowerCase(),
}))
vi.mock('../lib/ui_palette.js', () => ({ VIOLET_STATS: '#888', PURE_TEXT: '#fff' }))
vi.mock('../lib/task_status_colors.js', () => ({
  taskStatusColor: () => '#0f0',
  taskStatusLabel: (s) => ({ done: 'Selesai', running: 'Dikerjakan', pending: 'Menunggu', failed: 'Gagal' }[s] || s),
  TASK_STATUS_COLORS: { done: '#0f0', failed: '#f00' },
}))

const liveText = () => document.getElementById('ticker-live').textContent
const renderTicker = () => render(<Ticker conn={{ state: 'open' }} />)

describe('siklus 805 — ticker project label readabel', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('project id numerik → nama dari GET /projects', async () => {
    renderTicker()
    await waitFor(() => {
      expect(liveText()).toContain('Task Satu · WFS Landing 3D… [Selesai]')
    })
  })

  it('project sudah nama → apa adanya; tanpa project → tanpa segmen ·', async () => {
    renderTicker()
    await waitFor(() => {
      expect(liveText()).toContain('Task Dua · WFS Landing 3D…')
      expect(liveText()).toContain('Tanpa agen — Task Tiga [Menunggu]')
    })
  })

  it('id tak dikenal → fallback nilai mentah', async () => {
    renderTicker()
    await waitFor(() => {
      expect(liveText()).toContain('Task Empat · 999')
    })
  })
})
