import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Siklus 603 — guard anti-regresi: App.jsx SFX/flash tanpa status mentah.
// Siklus 600 sudah delegasi label; kini cabang flash & SFX (playTaskDone/
// playTaskFail) ikut delegasi normalizeTaskStatus — sinonim sah API
// ('completed'/'finished'/'success' → done; 'error' → failed) memicu SFX
// yang sama, bukan hanya status DB mentah 'done'/'failed'.

const app = readFileSync(resolve(__dirname, '../App.jsx'), 'utf8')

describe('app sfx status single source (603)', () => {
  it('tidak ada perbandingan status task mentah === di App.jsx', () => {
    const raw = app.match(/x\.status\s*===\s*'/g) || []
    expect(raw).toEqual([])
  })

  it('cabang done/failed SFX delegasi normalizeTaskStatus', () => {
    expect(app).toContain("const st = normalizeTaskStatus(x.status)")
    expect(app).toContain("st === 'done' && s.playTaskDone")
    expect(app).toContain("st === 'failed' && s.playTaskFail")
    expect(app).toContain("normalizeTaskStatus(x.status) === 'failed'")
  })

  it('status sudah ternormalisasi sebelum pembanding (konteks 586/600)', () => {
    expect(app).toContain('x = { ...x, status: normalizeTaskStatus(x.status) }')
  })
})
