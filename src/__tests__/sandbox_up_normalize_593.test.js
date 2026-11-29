// Siklus 593 — status sandbox 'Up' satu sumber (isSandboxUp).
// Dulu 3 konsumen (ProjectPanel chip sandbox, strip HOST papan 3D, TV lounge)
// membandingkan `a.status === 'Up'` MENTAH — bentuk sah docker ps
// ('Up 2 hours (healthy)', whitespace, lowercase) gagal dibandingkan persis.
import { describe, it, expect } from 'vitest'
import { isSandboxUp } from '../scene/parts/agent_status.js'

describe('isSandboxUp (593)', () => {
  it('bentuk sah docker ps terdeteksi Up', () => {
    expect(isSandboxUp('Up')).toBe(true)
    expect(isSandboxUp('Up 2 hours')).toBe(true)
    expect(isSandboxUp('Up 3 days (healthy)')).toBe(true)
    expect(isSandboxUp('  Up 1 hour  ')).toBe(true)
    expect(isSandboxUp('up 5 minutes')).toBe(true)
  })

  it('status down / bentuk rusak → false (fail-closed)', () => {
    expect(isSandboxUp('Exited (137) 2 minutes ago')).toBe(false)
    expect(isSandboxUp('Created')).toBe(false)
    expect(isSandboxUp('Restarting')).toBe(false)
    expect(isSandboxUp('')).toBe(false)
    expect(isSandboxUp(null)).toBe(false)
    expect(isSandboxUp(undefined)).toBe(false)
    expect(isSandboxUp(42)).toBe(false)
    expect(isSandboxUp({})).toBe(false)
  })

  it('anti-regresi: tidak ada lagi perbandingan status mentah di 3 file konsumen', async () => {
    const { readFileSync } = await import('node:fs')
    for (const f of [
      'src/components/ProjectPanel.jsx',
      'src/scene/parts/projectboard_data.js',
      'src/scene/parts/tv_canvas.js',
    ]) {
      const src = readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
      expect(src, f).not.toMatch(/\.status\s*===\s*['"]Up['"]/)
    }
  })
})
