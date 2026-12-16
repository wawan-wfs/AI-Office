// Siklus 788 — opsi sortir 'updated' (Baru Diubah) berbasis updated_at.
//
// Paritas fitur: SORT_OPTIONS hanya punya newest/oldest/priority/title/agent —
// pengguna tidak bisa mengurutkan task berdasarkan kapan TERAKHIR DIUBAH.
// createdAt ≠ updatedAt: task lama yang baru diedit tetap tersembunyi di
// bawah sort 'newest'. Opsi 'updated' membaca updated_at ?? updatedAt saja
// (bukan created_at), detik-UNIX diskalakan ms via parseTimestampMs,
// task tanpa updated_at jatuh ke urutan newest (fallback createdAt/ID).
import { describe, it, expect } from 'vitest'
import { sortTasks, SORT_OPTIONS } from '../scene/parts/kanban_spec.js'

describe('sort_updated_788 — opsi sortir Baru Diubah', () => {
  it('SORT_OPTIONS memuat opsi updated dengan label/icon', () => {
    const opt = SORT_OPTIONS.find(o => o.key === 'updated')
    expect(opt).toBeDefined()
    expect(opt.label).toBe('Baru Diubah')
    expect(opt.icon).toBeTruthy()
    // opsi lama tetap utuh
    expect(SORT_OPTIONS.map(o => o.key)).toEqual(
      expect.arrayContaining(['newest', 'oldest', 'priority', 'title', 'agent'])
    )
  })

  it('sortTasks sortBy updated mengurutkan updated_at terbesar dulu (detik-UNIX & ms campur)', () => {
    const tasks = [
      { id: 1, created_at: 1700000000, updated_at: 1000 },        // ms kecil
      { id: 2, created_at: 1700000000, updated_at: 1_700_000_002 }, // detik-UNIX → 1700000002000 ms
      { id: 3, created_at: 1700000000, updated_at: 1_700_000_001 },
    ]
    expect(sortTasks(tasks, 'updated').map(t => t.id)).toEqual([2, 3, 1])
  })

  it('updated_at string ISO diparsing', () => {
    const iso = '2026-12-16T08:00:00Z'
    const tasks = [
      { id: 'a', updated_at: '2026-12-16T07:00:00Z' },
      { id: 'b', updated_at: iso },
    ]
    expect(sortTasks(tasks, 'updated').map(t => t.id)).toEqual(['b', 'a'])
  })

  it('task tanpa updated_at jatuh ke fallback createdAt/ID (deterministik, bukan error)', () => {
    const tasks = [
      { id: 10, updated_at: 500 },
      { id: 20 },                                  // tanpa timestamp apa pun
      { id: 30, created_at: 1_700_000_000 },       // tanpa updated_at
    ]
    const order = sortTasks(tasks, 'updated').map(t => t.id)
    // semua task tetap ada (tidak ada yang hilang/error)
    expect([...order].sort((a, b) => a - b)).toEqual([10, 20, 30])
    // task dgn created_at lebih baru (1.7e12 ms) berada di atas updated_at lama (500 ms)
    expect(order.indexOf(30)).toBeLessThan(order.indexOf(10))
  })

  it('anti-regresi: opsi updated dibaca updated_at/updatedAt, bukan created_at', async () => {
    const fs = await import('node:fs')
    const src = fs.readFileSync('src/scene/parts/kanban_spec.js', 'utf8')
    expect(src).toContain("case 'updated':")
    expect(src).toContain('updatedSortValue')
  })
})
