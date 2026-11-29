// Siklus 590 — guard normalisasi status TaskBoard & playDropFor.
// Sinonim bentuk sah API ('Done'/'completed'/'in_progress'/'error'/'Queued')
// dulu membuat: badge/label kartu jatuh ke normalizeSecondary mentah (warna
// hilang), tombol "Jalankan task"/"Jalankan ulang" hilang di dialog detail,
// persistensi failed→review tak berlaku utk 'error', dan nada selesai sfx
// tidak bunyi saat drop kartu Done.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { normalizeTaskStatus } from '../scene/parts/kanban_spec'
import { playDropFor } from '../lib/sfx'

const tbSrc = readFileSync(resolve(__dirname, '../components/TaskBoard.jsx'), 'utf8')

describe('status_normalize_590 — TaskBoard & sfx', () => {
  it('anti-regresi: TaskBoard tidak lagi lookup ST[...] / membandingkan sel.status mentah', () => {
    expect(tbSrc).not.toMatch(/ST\[/)
    expect(tbSrc).not.toMatch(/sel\.status === '/)
    expect(tbSrc).not.toMatch(/sel\.status !== '/)
    expect(tbSrc).toContain('stLookup(')
    expect(tbSrc).toContain('normalizeTaskStatus(sel.status)')
  })

  it('anti-regresi: persistensi failed→review memakai normalizeTaskStatus', () => {
    expect(tbSrc).toMatch(/normalizeTaskStatus\(task\.status\) === 'failed'/)
    expect(tbSrc).not.toMatch(/task\.status === 'failed'/)
  })

  it('stLookup/normalizeTaskStatus paritas sinonim API', () => {
    for (const alias of ['Done', 'DONE', 'completed', 'finished', 'in_progress', 'working', 'error', 'Queued']) {
      expect(normalizeTaskStatus(alias)).toBe(normalizeTaskStatus(alias.toLowerCase()))
    }
    expect(normalizeTaskStatus('Done')).toBe('done')
    expect(normalizeTaskStatus('in_progress')).toBe('running')
  })

  it('playDropFor memicu nada selesai utk sinonim done & tahan status non-string', () => {
    let done = 0, urgent = 0, drop = 0, select = 0
    const fakeSfx = {
      playTaskDone: () => { done++ },
      playTaskUrgent: () => { urgent++ },
      playCardDrop: () => { drop++; return true },
      playSelect: () => { select++ },
    }
    const win = { __officeSound: fakeSfx }
    const origWin = globalThis.window
    globalThis.window = win
    try {
      playDropFor({ status: 'Done', priority: 'normal' })
      playDropFor({ status: 'completed', priority: 'normal' })
      playDropFor({ status: 42, priority: 'urgent' })
      playDropFor({ status: null, priority: 'normal' }) // playCardDrop sukses → fallback select tak dipanggil
      playDropFor(null)
      expect(done).toBe(2)
      expect(urgent).toBe(1)
      expect(drop).toBeGreaterThanOrEqual(2)
    } finally {
      globalThis.window = origWin
    }
  })
})
