// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import ShConsole from '../components/ShConsole.jsx'

// Siklus 817: tabbar konsol kini role=toolbar dgn label; tombol tab
// mempertahankan pola aria-pressed (konsisten TaskBoard 1656, QuickToolbar
// 87) — role=tab tanpa tablist/tabpanel terpisah tidak valid ARIA.

function mount() {
  return render(<ShConsole show onClose={() => {}} />)
}

const attr = (el, a) => el?.getAttribute(a)

beforeEach(() => { vi.clearAllMocks() })
afterEach(() => { cleanup() })

describe('ShConsole tabbar a11y (817)', () => {
  it('tabbar = role=toolbar dengan label', () => {
    mount()
    expect(attr(screen.getByLabelText('Navigasi tab konsol'), 'role')).toBe('toolbar')
  })

  it('7 tab button + aria-pressed sesuai tab aktif', () => {
    mount()
    const tabs = ['Overview', 'Projects', 'Tasks', 'Agents', 'Workspace', 'Approvals'].map(l => screen.getByRole('button', { name: 'Tab ' + l }))
    expect(tabs.length).toBe(6)
    expect(screen.getByRole('button', { name: 'Tab Project Baru' })).toBeTruthy()
    expect(attr(screen.getByRole('button', { name: 'Tab Overview' }), 'aria-pressed')).toBe('true')
    expect(attr(screen.getByRole('button', { name: 'Tab Workspace' }), 'aria-pressed')).toBe('false')
  })

  it('klik tab Workspace → aria-pressed pindah', () => {
    mount()
    const ws = screen.getByRole('button', { name: 'Tab Workspace' })
    fireEvent.click(ws)
    expect(attr(ws, 'aria-pressed')).toBe('true')
    expect(attr(screen.getByRole('button', { name: 'Tab Overview' }), 'aria-pressed')).toBe('false')
  })

  it('toolbar tanpa role=tab sisa', () => {
    mount()
    expect(screen.queryAllByRole('tab').length).toBe(0)
  })
})
