// @vitest-environment jsdom
// Siklus 902 — dedupe poll memori scene: setter fungsional dgn sceneStateEqual
// memastikan data scene identik TIDAK memicu setState referensi baru → React
// bail out, tanpa re-render percuma tiap interval (Ticker/FloorNavigator 1/dtk,
// TeamStats/Dashboard 1/4 dtk). Data berubah → objek baru tetap mengalir.
import { describe, it, expect } from 'vitest'
import { sceneStateEqual } from '../scene/parts/agent_status.js'
import { readFileSync } from 'node:fs'

describe('sceneStateEqual (murni, siklus 902)', () => {
  it('referensi sama → true; null vs objek → false; isi sama → true', () => {
    const occ = { 1: 2, 2: 0, 3: 1 }
    expect(sceneStateEqual(occ, occ)).toBe(true)
    expect(sceneStateEqual(null, occ)).toBe(false)
    expect(sceneStateEqual(occ, null)).toBe(false)
    expect(sceneStateEqual({ 1: 2, 2: 0, 3: 1 }, occ)).toBe(true)
    expect(sceneStateEqual({ 1: 3, 2: 0, 3: 1 }, occ)).toBe(false)
    expect(sceneStateEqual(null, null)).toBe(true)
  })

  it('array pill dengan urutan sama → true; urutan beda → false', () => {
    const a = [{ key: 'work', label: 'di meja', count: 3, first: true }]
    const b = [{ key: 'work', label: 'di meja', count: 3, first: true }]
    expect(sceneStateEqual(a, b)).toBe(true)
    expect(sceneStateEqual(a, [])).toBe(false)
  })

  it('setter fungsional dedupe terpasang di 4 poller scene', () => {
    const pairs = [
      ['src/components/Ticker.jsx', 'tickerPresenceSummary(window.__agentData)'],
      ['src/components/FloorNavigator.jsx', 'floorOccupancy(window.__agentData)'],
      ['src/components/TeamStats.jsx', 'teamPresenceSummary(window.__agentData)'],
      ['src/components/Dashboard.jsx', 'dashboardPresenceSummary(window.__agentData)'],
    ]
    for (const [f, fn] of pairs) {
      const s = readFileSync(f, 'utf8')
      expect(s, f).toContain('sceneStateEqual(')
      expect(s, f).toContain(fn)
    }
  })
})
