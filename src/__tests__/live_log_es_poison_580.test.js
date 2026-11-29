// Siklus 580 — ANTI-POISONING Overview live log ShConsole:
// pesan EventSource /wfs-api/events (j.data) dulu dimasukkan MENTAH ke
// liveLogs; server mengirim {id, message, level, source, project_id,
// created_at}. Bila bentuk sah API mengirim field non-string (objek/array),
// render `normalizeSecondary(l.message)` → '[object Object]' di panel.
// Kontrak kini: j.data divalidasi — message/level/source dipaksa string
// SEBELUM masuk state (anti-poisoning di gerbang data, bukan di render),
// entri tanpa message string valid ditolak, dan key per-item pakai id
// ternormalisasi (bukan index) — paritas ActivityLog siklus 576.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../components/ShConsole.jsx', import.meta.url), 'utf8')

describe('Overview live log EventSource guard (580)', () => {
  it('j.data divalidasi sebelum masuk state liveLogs (bukan push mentah)', () => {
    // tidak ada lagi penyisipan j.data mentah ke state
    expect(src).not.toMatch(/setLiveLogs\(\(p\) => \[j\.data/)
    // ada jalur validasi eksplisit sebelum setLiveLogs
    expect(src).toMatch(/setLiveLogs\(\(p\) => \[sanitized, \.\.\.p\]/)
    expect(src).toMatch(/normalizeLiveLog\(/)
  })

  it('tidak ada key={i} indeks di daftar log overview (id ternormalisasi)', () => {
    expect(src).not.toMatch(/logLine.*key=\{i\}/)
    expect(src).toContain('key={`lg-${normalizeClipText(l.id)}`}')
  })

  it('baris log overview tetap lewat normalizeSecondary saat render (defense in depth)', () => {
    expect(src).toContain('{normalizeSecondary(l.message)}')
  })
})
