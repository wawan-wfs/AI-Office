// @vitest-environment jsdom
// Siklus 903 — dedupe poll UI panel: setter fungsional dgn sceneStateEqual /
// pollStateEqual memastikan data identik TIDAK memicu setState referensi baru
// → React bail out, tanpa re-render percuma tiap interval.
import { describe, it, expect } from 'vitest'
import { sceneStateEqual, pollStateEqual } from '../scene/parts/agent_status.js'
import { readFileSync } from 'node:fs'

describe('pollStateEqual (murni, siklus 903)', () => {
  it('JSON-paritas: isi sama → true; beda isi → false; null↔objek → false', () => {
    const a = { paused: false, agents: 26, disk_used_gb: 12.5 }
    expect(pollStateEqual(a, { paused: false, agents: 26, disk_used_gb: 12.5 })).toBe(true)
    expect(pollStateEqual(a, { ...a, agents: 27 })).toBe(false)
    expect(pollStateEqual(a, null)).toBe(false)
    expect(pollStateEqual(null, null)).toBe(true)
    expect(pollStateEqual(3, 3)).toBe(true)
    expect(pollStateEqual([], [])).toBe(true)
  })
  it('sceneStateEqual paritas dgn pollStateEqual', () => {
    expect(sceneStateEqual === pollStateEqual).toBe(true)
  })
})

describe('setter dedupe terpasang di komponen (siklus 903)', () => {
  it('SysMeter: poll d & sceneAgents dedupe', () => {
    const s = readFileSync('src/components/SysMeter.jsx', 'utf8')
    expect(s).toContain('setD(p => pollStateEqual(p, v) ? p : v)')
    expect(s).toContain('setSceneAgents(n => (n === v ? n : v))')
    expect(s).toContain('setUpdatedAt(t => (t === ts ? t : ts))')
  })
  it('HUD wallClock & AgentInspector live dedupe', () => {
    const hud = readFileSync('src/components/HUD.jsx', 'utf8')
    expect(hud).toContain('setWallClock(cur => (cur === t ? cur : t))')
    const ai = readFileSync('src/components/AgentInspector.jsx', 'utf8')
    expect(ai).toContain('setLive(p => pollStateEqual(p, st) ? p : st)')
    expect(ai).toContain('setLiveFloor(n => (n === lv ? n : lv))')
  })
  it('WfsPanel stat dedupe', () => {
    const s = readFileSync('src/components/WfsPanel.jsx', 'utf8')
    expect(s).toContain('setStat(p => pollStateEqual(p, v) ? p : v)')
  })
  it('ProjectPanel d & TaskBoard tasks dedupe', () => {
    expect(readFileSync('src/components/ProjectPanel.jsx', 'utf8')).toContain('setD(p => pollStateEqual(p, payload) ? p : payload)')
    expect(readFileSync('src/components/TaskBoard.jsx', 'utf8')).toContain('setTasks(p => pollStateEqual(p, v) ? p : v)')
  })
})
