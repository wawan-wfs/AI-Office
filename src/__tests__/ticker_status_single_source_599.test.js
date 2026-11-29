// Guard siklus 599 — Ticker.jsx satu sumber status task.
//
// Sisa audit perbandingan status mentah 586-598: Ticker.jsx menghitung
// `cnt[x.status]` MENTAH dan mempipe kanban `COL[x.status]` + label
// `normalizeClipText(x.status)` — sinonim sah API ('in_progress'/'working'/
// 'Done'/'error') jatuh ke kunci liar: baris ringkasan "done/running/pending/
// failed" tak menghitung task sinonim, dan item ticker terakhir tampil teks
// status mentah tanpa warna. Kini delegasi normalizeTaskStatus (satu sumber
// kanban_spec, paritas App/Dashboard/ShConsole/TaskBoard) + taskStatusLabel.

import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const src = readFileSync(new URL('../components/Ticker.jsx', import.meta.url), 'utf8')

describe('ticker status single source (599)', () => {
  it('tidak ada agregasi/warna/label status mentah tersisa', () => {
    expect(src).not.toMatch(/cnt\[x\.status\]/)
    expect(src).not.toMatch(/COL\[x\.status\]/)
    expect(src).not.toMatch(/\[\$\{normalizeClipText\(x\.status\)\}\]/)
  })

  it('delegasi normalizeTaskStatus + taskStatusLabel terpasang', () => {
    expect(src).toContain("import { normalizeTaskStatus } from '../scene/parts/kanban_spec.js'")
    expect(src).toContain('taskStatusLabel')
    const delegations = src.match(/normalizeTaskStatus\(/g) || []
    expect(delegations.length).toBeGreaterThanOrEqual(2) // 2 pemakaian (import bukan pemanggilan)
  })
})
