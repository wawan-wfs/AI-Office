// Siklus 597: hitungan stats backend satu sumber sinonim kanonik.
// SQL dashboard_stats & api_service kini IN (running,in_progress,active,working)
// / (done,completed,finished,resolved,success) — mirror normalizeTaskStatus
// frontend. Anti-regresi: larang perbandingan status = '...' mentah tunggal
// pada hitungan tasks/projects di kedua file backend.
import { readFileSync } from 'node:fs'
import { test } from 'vitest'

test('anti-regresi: tidak ada COUNT status mentah tunggal di stats backend', () => {
  for (const f of ['backend_live/wfs_dashboard_stats.py', 'backend_live/wfs_api_service.py']) {
    const src = readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
    const re = /(?:tasks|projects)\s+WHERE\s+status\s*=\s*'(running|completed|done|pending)'/i
    const hit = src.match(re)
    if (hit) throw new Error(`${f}: COUNT status mentah tunggal terdeteksi: ${hit[0]} (pakai IN sinonim kanonik, siklus 597)`)
  }
})

test('dashboard_stats memakai IN sinonim kanonik', () => {
  const src = readFileSync(new URL('../../backend_live/wfs_dashboard_stats.py', import.meta.url), 'utf8')
  if (!src.includes("'running','in_progress','active','working'")) throw new Error('sinonim running hilang')
  if (!src.includes("'done','completed','finished','resolved','success'")) throw new Error('sinonim done hilang')
})

test('api_service fallback memakai IN sinonim kanonik', () => {
  const src = readFileSync(new URL('../../backend_live/wfs_api_service.py', import.meta.url), 'utf8')
  if (!src.includes("'running','in_progress','active','working'")) throw new Error('sinonim running hilang')
  if (!src.includes("'done','completed','finished','resolved','success'")) throw new Error('sinonim done hilang')
})
