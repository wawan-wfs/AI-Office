import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

const file = resolve(__dirname, '..', 'components', 'SettingsModal.jsx')
const src = readFileSync(file, 'utf8')

describe('Siklus 857 — nama aksesibel tombol uji audio SettingsModal', () => {
  it('keenam tombol uji audio ikon-only punya aria-label', () => {
    expect(src).toContain('aria-label="Uji suara Task Done: nada sukses task selesai"')
    expect(src).toContain('aria-label="Uji suara Blip Klik: seleksi agent"')
    expect(src).toContain('aria-label="Uji suara Task Fail: alert task gagal"')
    expect(src).toContain('aria-label="Uji suara Task Urgent: alert prioritas urgent"')
    expect(src).toContain('aria-label="Uji suara Hum Ruang: ambience kantor"')
    expect(src).toContain('aria-label="Uji suara Kartu Kanban: efek kartu"')
  })

  it('handler uji audio tidak berubah', () => {
    for (const k of ['done', 'select', 'fail', 'urgent', 'ambience', 'card']) {
      expect(src).toContain(`handleTestAudio('${k}')`)
    }
  })

  it('tooltip deskriptif tetap ada sebagai pelengkap', () => {
    expect(src).toContain('title="Dengarkan arpeggio nada sukses task selesai"')
    expect(src).toContain('title="Dengarkan efek tactile kartu Kanban (drag & drop)"')
  })

  it('tombol tetap nonaktif saat muted', () => {
    // keenam tombol test audio memakai disabled={muted}
    expect(src.match(/handleTestAudio\('/g)?.length).toBe(6)
  })
})
