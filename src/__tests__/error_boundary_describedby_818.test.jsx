// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import React from 'react'
import ErrorBoundary from '../components/ErrorBoundary.jsx'

// Siklus 818 — a11y detail error ErrorBoundary: container alert kini
// aria-describedby="eb-msg" (paritas dialog lain: aria-describedby ke
// blok pesan). Sebelumnya <pre id="eb-msg"> ada tapi TIDAK dirujuk —
// screen reader hanya membaca judul, detail error teknis terlewat.

function Bomb({ msg }) {
  React.useEffect(() => { throw new Error(msg) }, [msg])
  return <div>ok</div>
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('ErrorBoundary a11y describedby (818)', () => {
  it('alert boundary memiliki aria-describedby="eb-msg"', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<ErrorBoundary><Bomb msg="boom-818" /></ErrorBoundary>)
    const alert = screen.getByRole('alert')
    expect(alert.getAttribute('aria-describedby')).toBe('eb-msg')
    const pre = document.getElementById('eb-msg')
    expect(pre).toBeTruthy()
    expect(pre.textContent).toContain('boom-818')
  })

  it('tanpa error → boundary tidak dirender, tidak ada eb-msg aktif', () => {
    // bersihkan sisa DOM dari kasus sebelumnya (eb-msg adalah id global)
    document.querySelectorAll('#eb-msg, .error-boundary').forEach(el => el.remove())
    render(<ErrorBoundary><div>halaman normal-818</div></ErrorBoundary>)
    expect(document.querySelector('.error-boundary')).toBeNull()
    expect(screen.getByText('halaman normal-818')).toBeTruthy()
  })
})
