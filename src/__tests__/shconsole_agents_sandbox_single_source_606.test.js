// Guard siklus 606 — status agen tab Agents ShConsole satu sumber isSandboxUp.
// Dulu: chip mentah `normalizeSecondary(a.status) || 'idle'` — backend
// project_api mengirim token pertama docker ps ('Up', 'Exited'), bentuk sah
// lain ('up 2 hours', spasi/whitespace) tampil mentah & tanpa warna. Kini:
// delegasi isSandboxUp (satu sumber agent_status, siklus 593 — paritas
// ProjectPanel chip & TV lounge tv_canvas) + warna TASK_STATUS_COLORS (373).
import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { resolve } from 'node:path'

const SRC = resolve(process.cwd(), 'src/components/ShConsole.jsx')
const src = readFileSync(SRC, 'utf8')
const AGENT_STATUS = resolve(process.cwd(), 'src/scene/parts/agent_status.js')
const agentStatus = readFileSync(AGENT_STATUS, 'utf8')

describe('shconsole agents sandbox status single source (606)', () => {
  it('tidak ada lagi chip status agen mentah normalizeSecondary(a.status)', () => {
    expect(src).not.toMatch(/normalizeSecondary\(a\.status\)/)
  })

  it('chip tab Agents delegasi isSandboxUp + warna TASK_STATUS_COLORS', () => {
    expect(src).toMatch(/isSandboxUp\(a\.status\)/)
    expect(src).toMatch(/TASK_STATUS_COLORS\.done/)
    expect(src).toMatch(/TASK_STATUS_COLORS\.failed/)
  })

  it('import isSandboxUp dari satu sumber agent_status terpasang', () => {
    expect(src).toMatch(/import\s*\{[^}]*isSandboxUp[^}]*\}\s*from\s*['"].*agent_status/)
    expect(agentStatus).toMatch(/export function isSandboxUp/)
  })

  it('paritas sinonim: isSandboxUp menerima bentuk sah docker ps', async () => {
    const { isSandboxUp } = await import('../scene/parts/agent_status.js')
    expect(isSandboxUp('Up')).toBe(true)
    expect(isSandboxUp('Up 2 hours')).toBe(true)
    expect(isSandboxUp('  up ')).toBe(true)
    expect(isSandboxUp('Exited (137)')).toBe(false)
    expect(isSandboxUp('')).toBe(false)
    expect(isSandboxUp(null)).toBe(false)
  })
})
