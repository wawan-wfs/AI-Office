// Siklus 834 — Dashboard menandai fetch awal sebagai subtree busy.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

const src = readFileSync(resolve(__dirname, '../components/Dashboard.jsx'), 'utf8')

describe('siklus 834 — Dashboard initial fetch aria-busy', () => {
  it('busy hanya saat stats dan error sama-sama belum tersedia', () => {
    expect(src).toMatch(/const dashboardLoading = !stats && !err/)
    expect(src).toMatch(/className="dash-body"[^>]*aria-live="polite"[^>]*aria-busy=\{dashboardLoading \? 'true' : undefined\}/)
  })
})
