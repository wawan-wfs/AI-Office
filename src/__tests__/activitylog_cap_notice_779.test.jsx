// @vitest-environment jsdom
// Siklus 779 — guard notice cap log aktivitas (ACTIVITY_LOG_MAX = 50).
// Pola audit truncation 772-778: saat log mencapai cap 50, entri lebih lama
// dibuang diam-diam dari localStorage oleh saveActivityLog; dialog kini
// menampilkan notice eksplisit. Tanpa notice saat ≤ cap.
import { render, screen, cleanup } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import ActivityLog from '../components/ActivityLog.jsx'

afterEach(cleanup)

const mkItems = (n) => Array.from({ length: n }, (_, i) => ({
  id: `t-${i + 1}`,
  status: 'done',
  label: 'Selesai',
  title: `Task ${i + 1}`,
  t: 1700000000000 + i,
}))

describe('ActivityLog notice cap 50 (siklus 779)', () => {
  it('menampilkan notice saat log mencapai 50 entri', () => {
    render(<ActivityLog show items={mkItems(50)} onClose={() => {}} onClear={() => {}} />)
    const note = screen.getByRole('note')
    expect(note.textContent).toContain('Menampilkan 50 perubahan terbaru')
    expect(screen.getAllByRole('listitem').length).toBe(50)
  })

  it('tanpa notice saat log di bawah cap', () => {
    render(<ActivityLog show items={mkItems(12)} onClose={() => {}} onClear={() => {}} />)
    expect(screen.queryByRole('note')).toBeNull()
    expect(screen.getAllByRole('listitem').length).toBe(12)
  })
})
