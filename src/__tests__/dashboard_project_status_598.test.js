// Siklus 598 — status proyek dashboard satu sumber (normalizeTaskStatus)
// 3 konsumen `p.status === 'running'` mentah di Dashboard.jsx (fallback stats,
// kartu 'Proyek jalan', titik indikator live daftar proyek) — sinonim sah API
// ('in_progress'/'active'/'working') tidak terhitung/diwarnai.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'

const dir = dirname(fileURLToPath(import.meta.url))
const dash = readFileSync(join(dir, '..', 'components', 'Dashboard.jsx'), 'utf8')

describe('dashboard project status single source (598)', () => {
  it('anti-regresi: tanpa perbandingan status proyek mentah', () => {
    expect(dash).not.toMatch(/\.status\s*===\s*['"]running['"]/)
  })

  it('ketiga konsumen delegasi ke normalizeTaskStatus', () => {
    const hits = dash.match(/normalizeTaskStatus\((?:x|p)\.status\)\s*===\s*['"]running['"]/g) || []
    expect(hits.length).toBeGreaterThanOrEqual(3)
  })
})
