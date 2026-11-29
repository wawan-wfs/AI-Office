// Siklus 595 — nada urgent satu sumber: getTaskPriorityInfo kanban_spec.
// Dulu `t.priority === 'urgent'` MENTAH di 3 titik (klik kartu kanban, klik
// taskrow TaskBoard, playDropFor sfx) — varian sah 'Urgent'/'URGENT'/' urgent '
// tak memicu nada urgent. Kini semua via getTaskPriorityInfo (lowercase+trim).
import { readFileSync } from 'node:fs'
import { getTaskPriorityInfo } from '../scene/parts/kanban_spec.js'
import { describe, it, expect } from 'vitest'

describe('siklus 595 — prioritas urgent satu sumber', () => {
  it('getTaskPriorityInfo mendeteksi sinonim casing/spasi urgent', () => {
    expect(getTaskPriorityInfo('Urgent').key).toBe('urgent')
    expect(getTaskPriorityInfo(' URGENT ').key).toBe('urgent')
    expect(getTaskPriorityInfo('urgent').key).toBe('urgent')
    expect(getTaskPriorityInfo(null).key).toBe('normal')
    expect(getTaskPriorityInfo('high').key).toBe('high')
  })

  it('anti-regresi: tidak ada perbandingan priority mentah di TaskBoard & sfx', () => {
    for (const f of ['src/components/TaskBoard.jsx', 'src/lib/sfx.js']) {
      const src = readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
      expect(src).not.toMatch(/priority\s*===\s*['"]urgent['"]/)
    }
  })

  it('kedua file memakai getTaskPriorityInfo', () => {
    for (const f of ['src/components/TaskBoard.jsx', 'src/lib/sfx.js']) {
      const src = readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
      expect(src).toMatch(/getTaskPriorityInfo/)
    }
  })
})
