// @vitest-environment jsdom
// Siklus 777: notice truncation task terbaru Ticker — slice(-8) memotong
// diam-diam saat total task > 8; notice eksplisit harus muncul.
import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, cleanup, waitFor } from '@testing-library/react'
import Ticker from '../components/Ticker'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

afterEach(() => { cleanup(); document.body.innerHTML = ''; vi.clearAllMocks() })

const mkTasks = n => Array.from({ length: n }, (_, i) => ({
  agent_id: 'a1', title: `task ${i}`, status: 'pending',
}))
const agents = [{ id: 'a1', name: 'BUDI' }]
const status = { mem_total_mb: 8000, mem_available_mb: 4200 }

const liveRegionText = () => {
  const r = document.querySelector('#ticker-live')
  return r ? r.textContent : ''
}

describe('Ticker truncation notice (siklus 777)', () => {
  it('shows notice when more than 8 tasks', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: mkTasks(11) }
      if (p === 'agents') return { agents }
      if (p === 'status') return status
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('11 task'))
    expect(liveRegionText()).toContain('Menampilkan 8 task terbaru dari 11')
  })

  it('shows no notice when 8 or fewer tasks', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: mkTasks(6) }
      if (p === 'agents') return { agents }
      if (p === 'status') return status
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('6 task'))
    expect(liveRegionText()).not.toContain('Menampilkan 8 task terbaru')
  })
})
