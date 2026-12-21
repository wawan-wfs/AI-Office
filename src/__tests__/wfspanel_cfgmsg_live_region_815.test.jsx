// Siklus 815: semantik live region pesan konfigurasi WfsPanel.
// cfgMsg kini objek { text, err } — sukses/progress → role=status (polite),
// gagal → role=alert (aria-live assertive) agar screen reader mengumumkan
// error segera, bukan pelan/terlewat. Paritas toast App.jsx (1050).
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import WfsPanel from '../components/WfsPanel.jsx'

vi.mock('../lib/api', () => ({
  api: vi.fn((path) => {
    if (path === 'agents') return Promise.resolve({ agents: [{ id: 1, name: 'Agen Satu', role: 'dev' }] })
    if (path === 'config/1') return Promise.resolve({ base: 'http://x', model: 'm', prompt: '', key_hint: '' })
    if (path === 'test') return Promise.reject(new Error('boom'))
    return Promise.resolve({ ok: true })
  }),
}))

async function openAgentAndRunTest() {
  const { container } = render(<WfsPanel />)
  // buka panel chat (tombol ibtn aria-label="Chat AI Team")
  const opener = await screen.findByLabelText('Chat AI Team', { selector: 'button' })
  fireEvent.click(opener)
  // pilih agent via select
  const sel = await screen.findByLabelText('Pilih agent')
  fireEvent.change(sel, { target: { value: '1' } })
  // buka tab konfigurasi lalu klik tombol Test
  fireEvent.click(screen.getByRole('tab', { name: /Model API/ }))
  const test = await waitFor(() => screen.findByText('Test'))
  fireEvent.click(test)
  return { container, test }
}

describe('wfspanel cfgMsg live region 815', () => {
  beforeEach(() => { cleanup(); vi.clearAllMocks() })

  it('pesan gagal test config memakai role=alert aria-live assertive', async () => {
    const { container } = await openAgentAndRunTest()
    const msg = await waitFor(() => container.querySelector('.note[role]'))
    expect(msg).toBeTruthy()
    expect(msg.getAttribute('role')).toBe('alert')
    expect(msg.getAttribute('aria-live')).toBe('assertive')
    expect(msg.textContent).toContain('boom')
  })

  it('pesan sukses memakai role=status aria-live polite', async () => {
    const { api } = await import('../lib/api')
    api.mockImplementation((path) => {
      if (path === 'agents') return Promise.resolve({ agents: [{ id: 1, name: 'Agen Satu', role: 'dev' }] })
      if (path === 'config/1') return Promise.resolve({ base: 'http://x', model: 'm', prompt: '', key_hint: '' })
      if (path === 'test') return Promise.resolve({ ok: true, models: 3 })
      return Promise.resolve({ ok: true })
    })
    const { container } = await openAgentAndRunTest()
    const msg = await waitFor(() => {
      const node = container.querySelector('.note[role]')
      if (!node || !node.textContent.includes('OK')) throw new Error('menunggu hasil test config')
      return node
    })
    expect(msg.getAttribute('role')).toBe('status')
    expect(msg.getAttribute('aria-live')).toBe('polite')
    expect(msg.textContent).toContain('OK')
  })
})
