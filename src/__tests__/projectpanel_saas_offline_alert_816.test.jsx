import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const dir = dirname(fileURLToPath(import.meta.url))
const src = readFileSync(join(dir, '..', 'components', 'ProjectPanel.jsx'), 'utf8')

// Siklus 816: status SaaS online=false ("Backend SaaS tidak merespons")
// kini role="alert" agar screen reader mengumumkannya segera — paritas
// dengan err load (pp-err role=alert) dan pola toast App.

describe('ProjectPanel SaaS offline a11y (816)', () => {
  it('cabang online=false memakai role=alert', () => {
    expect(src).toMatch(/className="msg err" role="alert"[^>]*>Backend SaaS tidak merespons/)
  })

  it('cabang online=true tetap tanpa role=alert', () => {
    expect(src).not.toMatch(/Backend online[^<]*role="alert"/)
    expect(src).toContain('● Backend online')
  })

  it('cabang belum diverifikasi tetap role=status', () => {
    expect(src).toMatch(/role="status"[\s\S]{0,400}belum diverifikasi/)
  })
})
