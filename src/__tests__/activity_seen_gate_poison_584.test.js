// @vitest-environment jsdom
// Siklus 584: gerbang pemuatan wfs_activity_seen (loadSeen di activity_seen.js).
// Sebelumnya entri duplikat / non-primitif dalam raw JSON lolos mentah ke
// activitySeenIds() — Set di ActivityBadge menoleransi duplikat, tapi array
// seen yang dipersist bisa menumpuk (markSeen berulang menambah duplikat
// hingga cap 200 menggeser ID aktif keluar → unread abadi), dan nilai
// objek/symbol-like dari JSON korup mengotori set seen.
import { describe, it, expect, afterEach } from 'vitest'
import { activitySeenIds, activityMarkSeen, SEEN_KEY } from '../lib/activity_seen.js'

afterEach(() => localStorage.clear())

describe('loadSeen gate (584)', () => {
  it('membuang entri non-primitif dari JSON mentah', () => {
    localStorage.setItem(SEEN_KEY, JSON.stringify(['a', { x: 1 }, ['b'], null, 7, true]))
    expect(activitySeenIds()).toEqual(['a', 7])
  })

  it('dedup + pertahankan urutan kemunculan pertama saat load', () => {
    localStorage.setItem(SEEN_KEY, JSON.stringify(['a', 'b', 'a', 'c', 'b']))
    expect(activitySeenIds()).toEqual(['a', 'b', 'c'])
  })

  it('markSeen tidak menumpuk duplikat di storage', () => {
    localStorage.setItem('wfs_activity', JSON.stringify([
      { id: 't1', status: 'done', label: 'x', title: 'x', t: '10.00' },
      { id: 't1', status: 'done', label: 'x', title: 'x', t: '10.01' },
    ]))
    activityMarkSeen()
    activityMarkSeen()
    expect(activitySeenIds()).toEqual(['t1'])
    expect(JSON.parse(localStorage.getItem(SEEN_KEY))).toEqual(['t1'])
  })

  it('JSON korup / non-array tetap fallback []', () => {
    localStorage.setItem(SEEN_KEY, '{oops')
    expect(activitySeenIds()).toEqual([])
    localStorage.setItem(SEEN_KEY, JSON.stringify({ a: 1 }))
    expect(activitySeenIds()).toEqual([])
  })
})
