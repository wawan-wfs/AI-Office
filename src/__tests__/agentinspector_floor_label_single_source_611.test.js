// Siklus 611 — badge lantai AgentInspector satu sumber floorZonePrefix + koersi
// floor string. Bentuk sah API agent.floor '3' (string) dulu lolos truthy
// check lalu floorZonePrefix('3') → null → badge kosong. Kini floorBadge
// dikoerce Number di SATU titik dan kedua jalur label memakai prefix yang sama.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const SRC = readFileSync(new URL('../../src/components/AgentInspector.jsx', import.meta.url), 'utf8')

describe('agentinspector floor label single source 611', () => {
  it('anti-regresi: tidak ada lagi label hardcode L${liveFloor} atau L3 · Executive/Penthouse', () => {
    expect(/L\$\{liveFloor\}/.test(SRC)).toBe(false)
    expect(/'L3 · (Executive|Penthouse)'/.test(SRC)).toBe(false)
  })

  it('delegasi: label dirender dari floorBadgeText (koersi Number + floorZonePrefix)', () => {
    expect(SRC.includes('const floorBadgeText')).toBe(true)
    expect(SRC.includes('Number(floorBadge)')).toBe(true)
    expect(SRC.includes('{floorBadgeText}')).toBe(true)
    // satu sumber: floorZonePrefix dipakai, floorZoneName tak lagi diimpor
    expect(SRC.includes('floorZonePrefix')).toBe(true)
    expect(/import \{[^}]*floorZoneName/.test(SRC)).toBe(false)
  })

  it('paritas sinonim: Number koersi memetakan bentuk sah floor string', async () => {
    const { floorZonePrefix } = await import('../scene/parts/agent_status.js')
    // simulasi logika floorBadgeNum di komponen
    const labelFor = (floor) => {
      const n = Number(floor)
      return Number.isFinite(n) ? floorZonePrefix(n) : floorZonePrefix(floor)
    }
    expect(labelFor('3')).toBe('L3 · Executive')  // dulu null (badge kosong)
    expect(labelFor('2')).toBe('L2 · Engineering')
    expect(labelFor(1)).toBe('L1 · Ops & AI')
    expect(labelFor({ toxic: true })).toBe(null)   // non-numerik → null (fail-open)
    expect(labelFor(9)).toBe(null)                 // lantai tak dikenal → null
  })
})
