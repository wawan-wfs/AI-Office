// Guard siklus 600 — label status task di App.jsx satu sumber.
//
// Lanjutan audit perbandingan mentah 586-599: `refreshStatus` di App.jsx
// masih memakai peta label lokal `{ done: 'selesai', failed: 'gagal', … }`
// — duplikat TASK_STATUS_LABELS (task_status_colors 373) yang bisa drift
// diam-diam dari label chip kanban/panel. Kini delegasi `taskStatusLabel`.
import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const src = readFileSync(new URL('../App.jsx', import.meta.url), 'utf8')

describe('app task label single source (600)', () => {
  it('tidak ada peta label status lokal tersisa di App.jsx', () => {
    expect(src).not.toMatch(/const L = \{ done: 'selesai'/)
    expect(src).not.toMatch(/'perlu review'/)
  })

  it('delegasi taskStatusLabel terpasang dan dipakai', () => {
    expect(src).toContain("import { taskStatusLabel } from './lib/task_status_colors.js'")
    expect(src).toContain('taskStatusLabel(x.status)')
  })
})
