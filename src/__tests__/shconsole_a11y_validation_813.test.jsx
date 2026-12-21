// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import ShConsole from '../components/ShConsole'

// Siklus 813: a11y state validasi field pesan commit Workspace (paritas
// SecureProjectPanel 812 & TaskModal 85). Guard commitWs: pesan kosong →
// alert sc-err + input aria-invalid=true + aria-describedby=sc-err;
// commit valid → atribut hilang & POST /git/commit terkirim.
const OV = { projects: 0, tasks: 0, agents: 0, running_subtasks: 0, total_logs: 0, recent_logs: [] }
const PROJ_RESP = { projects: [{ id: '1', name: 'Demo', description: 'demo', status: 'running' }] }
const GIT = { repo: true, branch: 'main', status: '', log: '' }

function stubFetch(handlers) {
  const fn = vi.fn(async (url, opts) => {
    const method = (opts?.method || 'GET').toUpperCase()
    const h = handlers[url] || handlers[`${method} ${url}`]
    if (!h) { throw new Error('no stub for ' + method + ' ' + url) }
    const data = typeof h === 'function' ? await h(url, opts) : h
    return { ok: true, status: 200, json: async () => data }
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

beforeEach(() => { cleanup(); vi.restoreAllMocks() })
afterEach(() => { vi.unstubAllGlobals() })

describe('shconsole_a11y_validation_813', () => {
  const open = () => render(<ShConsole show onClose={() => {}} />)
  const dlg = () => screen.getAllByRole('dialog', { name: 'Konsol Software House' })[0]
  const gotoWs = async (extra = {}) => {
    stubFetch({
      '/wfs-api/sh/overview': OV,
      '/wfs-api/projects': PROJ_RESP,
      '/wfs-api/projects/1/files': { path: '', entries: [] },
      '/wfs-api/projects/1/logs?lines=100': { logs: [] },
      '/wfs-api/projects/1/git': GIT,
      ...extra,
    })
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Tab Workspace' }))
    await waitFor(() => expect(screen.getByLabelText('Pilih project')).toBeTruthy())
    fireEvent.change(screen.getByLabelText('Pilih project'), { target: { value: '1' } })
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Pesan commit' })).toBeTruthy())
  }

  it('commit pesan kosong: input aria-invalid + describedby → sc-err, POST commit TIDAK dikirim', async () => {
    const commits = []
    await gotoWs({ '/wfs-api/projects/1/git/commit': () => { commits.push(1); return { ok: true } } })
    const inp = screen.getByRole('textbox', { name: 'Pesan commit' })
    expect(inp.getAttribute('aria-invalid')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Commit' }))
    await waitFor(() => expect(dlg().getAttribute('aria-describedby')).toBe('sc-err'))
    expect(inp.getAttribute('aria-invalid')).toBe('true')
    expect(inp.getAttribute('aria-describedby')).toBe('sc-err')
    const alert = document.getElementById('sc-err')
    expect(dlg().contains(alert)).toBe(true)
    expect(alert.textContent).toMatch(/Pesan commit wajib/)
    expect(commits).toEqual([])
  })

  it('commit valid: atribut error hilang, POST /git/commit terkirim', async () => {
    const commits = []
    await gotoWs({ '/wfs-api/projects/1/git/commit': () => { commits.push(1); return { ok: true } } })
    const inp = screen.getByRole('textbox', { name: 'Pesan commit' })
    fireEvent.change(inp, { target: { value: 'fix: bump' } })
    fireEvent.click(screen.getByRole('button', { name: 'Commit' }))
    await waitFor(() => expect(commits).toContain(1))
    await waitFor(() => expect(inp.getAttribute('aria-invalid')).toBeNull())
    expect(inp.getAttribute('aria-describedby')).toBeNull()
    expect(dlg().getAttribute('aria-describedby')).toBeNull()
  })

  it('tanpa error: input pesan commit tanpa aria-invalid, dialog tanpa describedby', async () => {
    await gotoWs()
    const inp = screen.getByRole('textbox', { name: 'Pesan commit' })
    expect(inp.getAttribute('aria-invalid')).toBeNull()
    expect(inp.getAttribute('aria-describedby')).toBeNull()
    expect(dlg().getAttribute('aria-describedby')).toBeNull()
    expect(document.getElementById('sc-err')).toBeNull()
  })
})
