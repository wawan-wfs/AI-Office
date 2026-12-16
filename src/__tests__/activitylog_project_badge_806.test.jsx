// @vitest-environment jsdom
// Siklus 806 — badge proyek readabel di baris Log Aktivitas (paritas 797-805).
// Field task.project bisa id numerik ('6'); nama readabel dari GET /projects.
import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import ActivityLog from '../components/ActivityLog.jsx'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const item = (id, extra = {}) => ({ t: '10.00', id, status: 'done', label: 'selesai', title: 'Task ' + id, ...extra })

describe('ActivityLog badge proyek (806)', () => {
  it('id numerik → nama proyek dari GET /projects; nama apa adanya', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (String(url).includes('/wfs-api/projects')) return { ok: true, json: async () => ({ projects: [{ id: 6, name: 'WFS Landing 3D Motion' }] }) }
      return { ok: true, json: async () => ({}) }
    }))
    const { act } = await import('@testing-library/react')
    render(<ActivityLog show items={[item(1, { project: '6' }), item(2, { project: 'WFS Landing 3D Motion' })]} onClose={() => {}} onClear={() => {}} />)
    await act(async () => { await Promise.resolve() })
    expect(screen.getAllByText('WFS Landing 3D Motion', { selector: '.kanban-project-badge' }).length).toBe(2)
  })

  it('id tak dikenal → fallback nilai mentah; tanpa project → tanpa badge', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ projects: [] }) })))
    const { act } = await import('@testing-library/react')
    render(<ActivityLog show items={[item(3, { project: '999' }), item(4)]} onClose={() => {}} onClear={() => {}} />)
    await act(async () => { await Promise.resolve() })
    expect(screen.getByText('999', { selector: '.kanban-project-badge' })).toBeTruthy()
    const row = screen.getByText(/Task 4/).closest('li')
    expect(row.querySelector('.kanban-project-badge')).toBeNull()
  })
})
