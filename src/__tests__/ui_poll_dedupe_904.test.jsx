// @vitest-environment jsdom
// Siklus 904 — lanjutan dedupe setter poll: Ticker msgs (poll 20 dtk) & daftar
// agents WfsPanel kini fungsional dgn pollStateEqual → data identik tak
// mengganti referensi state (React bail out, tanpa re-render percuma).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

describe('setter dedupe terpasang (siklus 904)', () => {
  it('Ticker: setMsgs dedupe (sukses & offline) + konstanta OFFLINE_MSGS', () => {
    const s = readFileSync('src/components/Ticker.jsx', 'utf8')
    expect(s).toContain('setMsgs(p => pollStateEqual(p, out) ? p : out)')
    expect(s).toContain('setMsgs(p => pollStateEqual(p, OFFLINE_MSGS) ? p : OFFLINE_MSGS)')
    expect(s).toContain('pollStateEqual')
    // anti-regresi: objek offline baru per panggilan tidak boleh kembali
    expect(s).toContain('const OFFLINE_MSGS =')
  })
  it('WfsPanel: setAgents dedupe (pollStateEqual, setter fungsional)', () => {
    const s = readFileSync('src/components/WfsPanel.jsx', 'utf8')
    expect(s).toContain("setAgents(p => pollStateEqual(p, list) ? p : list)")
  })
  it('sceneStateEqual/pollStateEqual tetap satu sumber', () => {
    // guard paritas lib diulang ringan agar 904 tak bergantung modul 903
    const lib = readFileSync('src/scene/parts/agent_status.js', 'utf8')
    expect(lib).toContain('export const pollStateEqual = sceneStateEqual;')
  })
})
