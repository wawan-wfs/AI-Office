// @vitest-environment jsdom
import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import OverlayHelp from '../components/OverlayHelp.jsx'
afterEach(() => { cleanup(); document.body.innerHTML = '' })
describe('help search Escape parity (siklus 747)', () => {
  it('Escape di input dengan query terisi: hapus query, dialog tetap terbuka', () => {
    const onClose = vi.fn()
    render(React.createElement(OverlayHelp, { show: true, onClose }))
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole('button', { name: 'Berikutnya →' }))
    const inp = screen.getByLabelText('Cari shortcut')
    fireEvent.change(inp, { target: { value: 'kamera' } })
    fireEvent.keyDown(inp, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
    expect(inp.value).toBe('')
    // daftar kembali penuh (kartu registri tampil lagi)
    expect(screen.getByRole('region', { name: 'Daftar shortcut keyboard' })).toBeTruthy()
  })
  it('Escape di input kosong: perilaku lama — dialog tertutup', () => {
    const onClose = vi.fn()
    render(React.createElement(OverlayHelp, { show: true, onClose }))
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole('button', { name: 'Berikutnya →' }))
    const inp = screen.getByLabelText('Cari shortcut')
    fireEvent.keyDown(inp, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
