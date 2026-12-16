// Siklus 771 — guard: chip filter status papan Task membawa 'review'.
// Kartu review sudah tampil di kanban/TeamStats/WfsPanel/Ticker/Dashboard;
// FILTERS papan sebelumnya melewatkannya sehingga task review tak bisa difilter.
import { describe, test, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

const src = readFileSync(resolve(__dirname, '..', 'components', 'TaskBoard.jsx'), 'utf8')

describe('siklus 771 — filter review TaskBoard', () => {
  test('FILTERS memuat entri review dgn label status satu sumber', () => {
    expect(src).toMatch(/\['review', taskStatusLabel\('review'\)\]/)
  })
  test('urutan chip: review di antara running dan done', () => {
    const line = src.split('\n').find((l) => l.includes("const FILTERS = [['all'"))
    expect(line.indexOf("'running'")).toBeGreaterThan(-1)
    expect(line.indexOf("'review'")).toBeGreaterThan(line.indexOf("'running'"))
    expect(line.indexOf("'review'")).toBeLessThan(line.indexOf("'done'"))
  })
})
