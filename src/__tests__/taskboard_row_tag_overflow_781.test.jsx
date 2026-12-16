// @vitest-environment jsdom
// Siklus 781: guard "+N" tag lebih di baris list TaskBoard (parity dgn kartu kanban).
// Baris list menampilkan maks 3 tag; sisanya harus tampil "+N" dgn title berisi
// tag tersembunyi (pola sama dgn kartu kanban yang membatasi 2 tag).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TaskBoard from '../components/TaskBoard.jsx'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

const TASK = (id, tags) => ({
  id,
  title: `Tugas ${id}`,
  status: 'pending',
  agent_id: 'alfa-01',
  tags,
})

afterEach(cleanup)

describe('taskboard list row tag overflow (siklus 781)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
  })

  async function openList(tasks) {
    api.mockImplementation((endpoint) => {
      if (endpoint === 'tasks') return Promise.resolve({ tasks })
      return Promise.resolve({})
    })
    render(<TaskBoard />)
    fireEvent.click(screen.getByRole('button', { name: 'Papan task' }))
    await waitFor(() => {
      expect(document.body.textContent).toContain(tasks[0].title)
    })
  }

  it('5 tag di baris list → maks 3 badge tag + indikator +2', async () => {
    await openList([TASK('t1', ['api', 'bug', 'ui', 'dok', 'infra'])])
    expect(screen.getAllByText('#API').length).toBeGreaterThan(0)
    expect(screen.getByText('+2'))
    expect(screen.getByTitle('#Dok, #Infra'))
    expect(screen.queryByText('#Dok')).toBeNull()
    expect(screen.queryByText('#Infra')).toBeNull()
  })

  it('3 tag atau kurang → tanpa indikator +N', async () => {
    await openList([TASK('t2', ['api', 'bug', 'ui'])])
    expect(screen.queryByText(/^\+\d+$/)).toBeNull()
  })
})
