// Siklus 588: status poll di App.refreshStatus harus dinormalisasi via
// normalizeTaskStatus sebelum masuk logika toast/suara/badge/HUD.
// Bentuk sah API sinonim ('Done', 'in_progress', 'queued') yang tidak
// dinormalisasi menyebabkan: badge PWA salah hitung, HUD "0 jalan" padahal
// ada task berjalan, toast pakai label mentah, dan prev-status false diff
// antar poll (status yang sama → toast berulang).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { normalizeTaskStatus } from '../scene/parts/kanban_spec.js'

const appSrc = readFileSync(resolve(__dirname, '../App.jsx'), 'utf8')

describe('siklus 588 — App.refreshStatus status ternormalisasi', () => {
  it('tidak memasukkan status mentah: normalisasi terjadi sebelum cur[x.id]', () => {
    const idxNorm = appSrc.indexOf('normalizeTaskStatus(x.status)')
    const idxCur = appSrc.indexOf('cur[x.id] = x.status')
    expect(idxCur).toBeGreaterThan(-1)
    expect(idxCur).toBeGreaterThan(idxNorm)
  })

  it('menormalisasi status via normalizeTaskStatus sebelum dipakai', () => {
    expect(appSrc).toMatch(/normalizeTaskStatus\(x\.status\)/)
    expect(appSrc).toMatch(/import \{ normalizeTaskStatus \} from '\.\/scene\/parts\/kanban_spec\.js'/)
  })

  it('paritas sinonim: status API bentuk sah dipetakan benar', () => {
    expect(normalizeTaskStatus('Done')).toBe('done')
    expect(normalizeTaskStatus('in_progress')).toBe('running')
    expect(normalizeTaskStatus('queued')).toBe('pending')
    expect(normalizeTaskStatus('error')).toBe('failed')
    expect(normalizeTaskStatus('QA')).toBe('review')
  })
})
