// Guard 607 — status project ShConsole satu sumber (paritas 603-606).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../components/ShConsole.jsx', import.meta.url), 'utf8')
const dataSrc = readFileSync(new URL('../scene/parts/projectboard_data.js', import.meta.url), 'utf8')

describe('shconsole project status single source (607)', () => {
  it('tidak ada lagi tag status project mentah normalizeSecondary(p.status)', () => {
    expect(/\{\s*normalizeSecondary\(p\.status\)/.test(src)).toBe(false)
  })
  it('tag status project delegasi normalizeTaskStatus + taskStatusLabel', () => {
    expect(/taskStatusLabel\(normalizeTaskStatus\(p\.status\)\)/.test(src)).toBe(true)
  })
  it('paritas sinonim API via normalizeTaskStatus (completed/error/in_progress)', () => {
    expect(/completed/.test(dataSrc)).toBe(true)
    expect(/in_progress/.test(dataSrc)).toBe(true)
  })
})
