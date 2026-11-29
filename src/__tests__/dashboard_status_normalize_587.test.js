// Siklus 587: fallback stats Dashboard memakai normalizeTaskStatus (paritas 586).
// Bentuk sah API seperti 'Done'/'completed'/'in_progress' kini terhitung di
// tasks_running / tasks_completed fallback & agentsBusy — bukan hanya
// 'done'/'running' mentah. computeStatusCounts sudah ternormalisasi (354/586).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'

const src = readFileSync(new URL('../components/Dashboard.jsx', import.meta.url), 'utf8')

describe('fallback stats dashboard ternormalisasi (587)', () => {
  it('tidak ada lagi filter status TASK mentah di Dashboard', () => {
    expect(/tasks\.filter\(x\s*=>\s*x\.status\s*===/.test(src)).toBe(false)
    expect(/t\.status\s*===\s*'running'/.test(src)).toBe(false)
  })

  it('fallback tasks_completed & tasks_running memakai normalizeTaskStatus', () => {
    expect(src.includes("normalizeTaskStatus(x.status) === 'done'")).toBe(true)
    expect(src.includes("normalizeTaskStatus(x.status) === 'running'")).toBe(true)
  })

  it('agentsBusy memakai normalizeTaskStatus', () => {
    expect(src.includes("normalizeTaskStatus(t.status) === 'running' && t.agent_id")).toBe(true)
  })

  it('normalisasi menghitung sinonim API — paritas metrik sprint', async () => {
    const { normalizeTaskStatus, computeSprintMetrics } = await import('../scene/parts/kanban_spec.js')
    const tasks = [
      { status: 'Done' }, { status: 'completed' }, { status: 'in_progress' },
      { status: 'done' }, { status: 'pending' },
    ]
    expect(tasks.filter(t => normalizeTaskStatus(t.status) === 'done').length).toBe(3)
    expect(computeSprintMetrics(tasks).done).toBe(3)
  })
})
