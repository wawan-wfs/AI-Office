// @vitest-environment jsdom
// Siklus 583 — guard gerbang persistensi wfs_activity (loadActivityLog).
// Entri bentuk rusak di localStorage (JSON korup / entri non-objek / tanpa id
// string-number) sebelumnya lolos mentah dari loadActivityLog → badge unread
// abadi di ActivityBadge (String(undefined) tak pernah ada di seen) dan
// baris kosong di dialog Log. Kini disaring + ternormalisasi di GERBANG.
import { describe, it, expect } from 'vitest'
import {
  loadActivityLog, sanitizeActivityEntry, saveActivityLog, clearActivityLog,
  PREF_ACTIVITY_KEY, ACTIVITY_LOG_MAX,
} from '../lib/storage_prefs.js'

const KEY = PREF_ACTIVITY_KEY

describe('loadActivityLog sanitasi gerbang (583)', () => {
  it('entri non-objek (string/angka/null) & tanpa id valid dibuang', () => {
    localStorage.setItem(KEY, JSON.stringify([
      'poison', 42, null, { status: 'done' }, { id: {} }, { id: [] },
      { id: 't1', status: 'done', label: 'Delegasi', title: 'Task A', t: 1700000000 },
    ]))
    const arr = loadActivityLog()
    expect(arr).toHaveLength(1)
    expect(arr[0]).toEqual({ id: 't1', status: 'done', label: 'Delegasi', title: 'Task A', t: 1700000000 })
  })

  it('field label/title/status non-string → normalizeClipText (paritas 580/581)', () => {
    localStorage.setItem(KEY, JSON.stringify([{ id: 't2', status: 5, label: { a: 1 }, title: ['x'], t: 1 }]))
    const arr = loadActivityLog()
    expect(arr[0].status).toBe('5')
    expect(arr[0].label).toBe('{"a":1}')
    expect(arr[0].title).toBe('["x"]')
  })

  it('JSON korup → [] (fallback lama tetap)', () => {
    localStorage.setItem(KEY, '{anti-parse')
    expect(loadActivityLog()).toEqual([])
  })

  it('roundtrip save→load id + CAP 50 tetap; sanitize dijalankan pada load', () => {
    clearActivityLog()
    const items = Array.from({ length: ACTIVITY_LOG_MAX + 5 }, (_, i) => ({
      id: `k${i}`, status: 'done', label: `L${i}`, title: `T${i}`, t: i,
    }))
    const saved = saveActivityLog(items)
    expect(saved).toHaveLength(ACTIVITY_LOG_MAX)
    const loaded = loadActivityLog()
    expect(loaded).toHaveLength(ACTIVITY_LOG_MAX)
    expect(loaded[0].id).toBe('k0')
    clearActivityLog()
  })

  it('anti-regresi: sanitize dipanggil di dalam loadActivityLog (gerbang tunggal)', () => {
    const src = require('fs').readFileSync('src/lib/storage_prefs.js', 'utf8')
    expect(src).toContain('arr.map(sanitizeActivityEntry).filter(Boolean)')
  })
})

describe('sanitizeActivityEntry langsung', () => {
  it('null/undefined/array/primitif → null', () => {
    expect(sanitizeActivityEntry(null)).toBeNull()
    expect(sanitizeActivityEntry(undefined)).toBeNull()
    expect(sanitizeActivityEntry([1])).toBeNull()
    expect(sanitizeActivityEntry('x')).toBeNull()
  })
})
