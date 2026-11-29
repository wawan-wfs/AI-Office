// Siklus 601 — Status job sekunder SecureProjectPanel satu sumber.
// Tombol aksi job ("Bukti QA" / "Batalkan") tidak lagi membandingkan
// status mentah ('completed'/'queued'/'leased'); sinonim sah API
// ('done', 'success', 'ready', 'working', 'active', dst.) kini
// dikenali lewat normalizeTaskStatus (satu sumber projectboard_data).
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { normalizeTaskStatus } from '../scene/parts/projectboard_data.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const src = readFileSync(join(root, 'src/components/SecureProjectPanel.jsx'), 'utf8')

describe('securepanel_job_status_single_source_601', () => {
  it('tidak ada lagi perbandingan status mentah pada tombol job', () => {
    expect(src.includes("job.status === 'completed'")).toBe(false)
    expect(src.includes("job.status === 'queued'")).toBe(false)
    expect(src.includes("job.status === 'leased'")).toBe(false)
  })

  it('tombol job mendelegasi normalizeTaskStatus', () => {
    expect(src.includes("normalizeTaskStatus(job.status) === 'done'")).toBe(true)
    expect((src.match(/normalizeTaskStatus\(job\.status\)/g) || []).length).toBeGreaterThanOrEqual(3)
  })

  it('paritas sinonim: leased/queued/working/success dipetakan benar', () => {
    expect(normalizeTaskStatus('completed')).toBe('done')
    expect(normalizeTaskStatus('success')).toBe('done')
    expect(normalizeTaskStatus('leased')).toBe('pending')
    expect(normalizeTaskStatus('queued')).toBe('pending')
    expect(normalizeTaskStatus('ready')).toBe('pending')
  })
})
