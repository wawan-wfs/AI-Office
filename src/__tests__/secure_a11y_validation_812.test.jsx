// @vitest-environment jsdom
import React from 'react'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import SecureProjectPanel from '../components/SecureProjectPanel'

const h = (Comp, props = {}) => React.createElement(Comp, props)

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const openPanel = () => {
  render(h(SecureProjectPanel))
  fireEvent.click(screen.getByRole('button', { name: /Buka kontrol proyek/i }))
}

describe('secure panel a11y validation state (siklus 812)', () => {
  it('project ID tak valid → input project aria-invalid + alert describedby, token tidak', () => {
    openPanel()
    fireEvent.change(screen.getByLabelText('Bearer token operator'), { target: { value: 'X'.repeat(43) } })
    fireEvent.click(screen.getByRole('button', { name: /Muat data nyata/i }))
    const proj = screen.getByLabelText('Project ID terautentikasi')
    expect(proj.getAttribute('aria-invalid')).toBe('true')
    expect(proj.getAttribute('aria-describedby')).toBe('wfs-secure-err')
    const tok = screen.getByLabelText('Bearer token operator')
    expect(tok.getAttribute('aria-invalid')).toBeNull()
    expect(screen.getByRole('alert').id).toBe('wfs-secure-err')
    expect(screen.getByRole('alert').textContent).toContain('bearer token')
  })

  it('token pendek → input token aria-invalid, project tidak', () => {
    openPanel()
    fireEvent.change(screen.getByLabelText('Project ID terautentikasi'), { target: { value: 'alpha' } })
    fireEvent.click(screen.getByRole('button', { name: /Muat data nyata/i }))
    const tok = screen.getByLabelText('Bearer token operator')
    expect(tok.getAttribute('aria-invalid')).toBe('true')
    expect(tok.getAttribute('aria-describedby')).toBe('wfs-secure-err')
    expect(screen.getByLabelText('Project ID terautentikasi').getAttribute('aria-invalid')).toBeNull()
  })

  it('judul brief terlalu pendek → judul aria-invalid, instruksi tidak', () => {
    const request = vi.fn()
    vi.stubGlobal('fetch', request)
    openPanel()
    fireEvent.change(screen.getByLabelText('Project ID terautentikasi'), { target: { value: 'alpha' } })
    fireEvent.change(screen.getByLabelText('Bearer token operator'), { target: { value: 'X'.repeat(43) } })
    fireEvent.change(screen.getByLabelText('Judul brief coding'), { target: { value: 'ab' } })
    fireEvent.change(screen.getByLabelText('Instruksi brief coding'), { target: { value: 'x'.repeat(40) } })
    fireEvent.click(screen.getByRole('button', { name: /Buat task & antrekan/i }))
    expect(screen.getByLabelText('Judul brief coding').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByLabelText('Instruksi brief coding').getAttribute('aria-invalid')).toBeNull()
    expect(request).not.toHaveBeenCalled()
  })

  it('task ID bukan angka saat enqueue → input aria-invalid (guard tetap, tak ada fetch)', async () => {
    const request = vi.fn(async () => ({ ok: true, json: async () => ({ jobs: [], events: [] }) }))
    vi.stubGlobal('fetch', request)
    openPanel()
    fireEvent.change(screen.getByLabelText('Project ID terautentikasi'), { target: { value: 'alpha' } })
    fireEvent.change(screen.getByLabelText('Bearer token operator'), { target: { value: 'X'.repeat(43) } })
    fireEvent.click(screen.getByRole('button', { name: /Muat data nyata/i }))
    await waitFor(() => screen.getByLabelText('Task ID numerik'))
    fireEvent.change(screen.getByLabelText('Task ID numerik'), { target: { value: 'abc' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enqueue' }))
    expect(screen.getByLabelText('Task ID numerik').getAttribute('aria-invalid')).toBe('true')
    expect(request).toHaveBeenCalledTimes(3) // refresh jobs/budget/events saja — enqueue diblokir guard
  })
})
