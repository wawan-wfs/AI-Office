// Siklus 591 — fallback label status papan 3D tak lagi membandingkan status
// mentah: sinonim sah ('Done'/'completed') tetap '✓ selesai', bukan teks mentah.
import { describe, it, expect, vi } from 'vitest'

vi.mock('../scene/parts/projectboard.js', async (importOriginal) => {
  const orig = await importOriginal()
  return orig
})

describe('projectboard fallback status label (591)', () => {
  it('formatCardStatus menormalkan sinonim', async () => {
    const { formatCardStatus } = await import('../scene/parts/projectboard_data.js')
    expect(formatCardStatus('Done')).toBe('✓ selesai')
    expect(formatCardStatus('COMPLETED')).toBe('✓ selesai')
    expect(formatCardStatus('in_progress')).toBe('⚡ berjalan')
    expect(formatCardStatus('error')).toBe('✕ gagal')
    expect(formatCardStatus(null)).toBe('⏳ antri')
  })

  it('fallback papan tidak lagi memakai perbandingan status mentah', async () => {
    const fs = await import('node:fs')
    const src = fs.readFileSync('src/scene/parts/projectboard.js', 'utf8')
    expect(src).not.toMatch(/r\.status === 'done'/)
    expect(src).toContain('formatCardStatus(r && r.status)')
  })
})
