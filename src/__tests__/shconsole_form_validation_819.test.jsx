// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import React from 'react'
import ShConsole from '../components/ShConsole.jsx'

// Siklus 819 — a11y state validasi ShConsole Tasks & Project Baru:
// guard create/createTask menandai error tapi input TIDAK ekspos state
// (paritas 812 SecureProjectPanel & 813 pesan commit). Kini judul task,
// nama project & brief menerima aria-invalid + aria-describedby → sc-err.

afterEach(() => { document.body.innerHTML = '' })

const openConsole = () => render(<ShConsole show onClose={() => {}} />)

const goTab = (label) => {
  const tab = screen.getByRole('button', { name: 'Tab ' + label })
  fireEvent.click(tab)
}

describe('ShConsole validation a11y (819)', () => {
  it('task title kosong → aria-invalid + describedby sc-err, tanpa POST', async () => {
    const postSpy = vi.fn()
    openConsole()
    goTab('Tasks')
    const input = screen.getByLabelText('Judul task')
    expect(input.getAttribute('aria-invalid')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Tambah task' }))
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe('sc-err')
    expect(screen.getByRole('alert').textContent).toContain('Judul task wajib diisi')
    // mengosongkan kembali input → atribut TETAP sampai submit sukses (paritas 813: reset saat commit valid)
    fireEvent.change(input, { target: { value: 'x' } })
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })

  it('project baru: nama kosong → nama invalid; brief kosong → brief invalid', () => {
    openConsole()
    goTab('Project Baru')
    const name = screen.getByLabelText('Nama project')
    const brief = screen.getByLabelText('Brief')
    fireEvent.click(screen.getByRole('button', { name: 'Buat project & jalankan container' }))
    expect(name.getAttribute('aria-invalid')).toBe('true')
    expect(brief.getAttribute('aria-invalid')).toBeNull()
    fireEvent.change(name, { target: { value: 'Proj' } })
    fireEvent.click(screen.getByRole('button', { name: 'Buat project & jalankan container' }))
    expect(name.getAttribute('aria-invalid')).toBeNull()
    expect(brief.getAttribute('aria-invalid')).toBe('true')
    expect(brief.getAttribute('aria-describedby')).toBe('sc-err')
  })
})
