import React, { useState, useRef, useEffect, useMemo } from 'react'
import { useDialogA11y } from '../lib/dialogA11y'
import { IconClose } from './Icons'
import { formatShortcutHelpSummary, KEYBOARD_SHORTCUTS, SHORTCUT_CATEGORIES } from '../scene/parts/shortcut_spec'

const STEPS = [
  { title: 'Navigasi 3D', text: 'Tarik untuk memutar, scroll / cubit untuk zoom, atau pakai tombol Zoom In / Zoom Out. Geser slider untuk mengubah waktu.' },
  { title: 'Chat & Konfigurasi Agent', text: 'Klik tombol Chat AI Team atau klik karakter / nama agent untuk ngobrol dan mengatur model API tiap agent.' },
  { title: 'Aksi Tim', text: 'Tombol Aksi Tim: kumpulkan meeting, coffee break, kembali kerja, atau office tour.' },
  { title: 'Task', text: 'Tombol Task membuat task baru, Jeda menghentikan semua task yang berjalan, Lanjut menjalankan ulang task yang menunggu.' },
  { title: 'Warna Badge', text: 'Warna dada karakter = status task: hijau selesai, kuning berjalan, merah gagal, biru review.' },
  { title: 'Shortcut Keyboard', text: formatShortcutHelpSummary() },
]

const CATEGORY_TABS = [
  { id: 'all', label: 'Semua' },
  ...Object.values(SHORTCUT_CATEGORIES).map(c => ({ id: c.id, label: c.label })),
]

function filterShortcuts(list, query, category) {
  const q = (query || '').trim().toLowerCase()
  return list.filter(s => {
    if (category && category !== 'all' && s.category !== category) return false
    if (!q) return true
    return `${s.key} ${s.label} ${s.desc}`.toLowerCase().includes(q)
  })
}

export default function OverlayHelp({ show, onClose }) {
  const [step, setStep] = useState(0)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const ref = useRef(null)
  // Siklus 747: rantai prioritas Escape ala TaskBoard (siklus 332) — query
  // pencarian shortcut terisi → dikosongkan dulu, dialog tetap terbuka;
  // Escape berikutnya menutup. Tombol scrim/X memakai jalur close langsung:
  // klik eksplisit selalu menutup penuh, tak terpengaruh query terisi.
  const close = () => { setStep(0); setQuery(''); setCategory('all'); onClose() }
  // Tanpa useCallback: React Compiler tidak bisa mempertahankan memoisasi
  // manual di sini (deps terinfer `close` ≠ deps manual [query]) — fungsi
  // biasa + ref pattern memberi perilaku identik tanpa error compiler.
  const closeHelpEsc = () => {
    if (query) { setQuery(''); return }
    close()
  }

  const escRef = useRef(closeHelpEsc)
  useEffect(() => { escRef.current = closeHelpEsc })
  useDialogA11y({ open: show, onClose: () => escRef.current(), ref })

  const visibleShortcuts = useMemo(
    () => filterShortcuts(KEYBOARD_SHORTCUTS, query, category),
    [query, category],
  )

  if (!show) return null
  const isEmpty = visibleShortcuts.length === 0
  return (
    <div className="modal-scrim" role="presentation" onClick={close}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="help-t" tabIndex={-1} ref={ref} onClick={e => e.stopPropagation()}>
        <button type="button" className="x" onClick={close} title="Tutup panduan (Esc)" aria-label="Tutup panduan">
          <IconClose size={16} />
          <span aria-hidden="true">✕</span>
        </button>
        <div aria-live="polite">
          <h3 id="help-t">{STEPS[step].title} <span style={{ opacity: .6, fontSize: 12 }}>({step + 1}/{STEPS.length})</span></h3>
          {STEPS[step].title === 'Shortcut Keyboard' ? (
            <div className="help-shortcut-container" role="region" aria-label="Daftar shortcut keyboard">
              <div className="help-shortcut-tools">
                <input
                  type="search"
                  className="help-shortcut-search"
                  placeholder="Cari tombol atau aksi… (mis. kamera, zoom)"
                  aria-label="Cari shortcut"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => {
                    // Paritas pencarian TaskBoard (siklus 583): Escape di input
                    // dengan query terisi menghapus kata kunci & menahan dialog
                    // tetap terbuka — dulu seluruh dialog langsung tertutup.
                    if (e.key === 'Escape' && query) {
                      e.stopPropagation()
                      setQuery('')
                    }
                  }}
                />
                <div className="help-shortcut-tabs" role="tablist" aria-label="Kategori shortcut">
                  {CATEGORY_TABS.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      id={'help-tab-' + t.id}
                      tabIndex={category === t.id ? 0 : -1}
                      aria-selected={category === t.id}
                      aria-controls="help-tabpanel"
                      onKeyDown={e => {
                        // Pola WAI-ARIA tabs: Left/Right/Home/End (paritas tabKeys WfsPanel)
                        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
                        e.preventDefault()
                        const idx = CATEGORY_TABS.findIndex(t => t.id === category)
                        let n
                        if (e.key === 'Home') n = 0
                        else if (e.key === 'End') n = CATEGORY_TABS.length - 1
                        else n = (idx + (e.key === 'ArrowRight' ? 1 : CATEGORY_TABS.length - 1)) % CATEGORY_TABS.length
                        const next = CATEGORY_TABS[n]
                        setCategory(next.id)
                        const el = document.getElementById('help-tab-' + next.id)
                        if (el) el.focus()
                      }}
                      className={'help-shortcut-tab' + (category === t.id ? ' active' : '')}
                      onClick={() => setCategory(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <p className="sr-only" role="status">{visibleShortcuts.length} shortcut ditampilkan</p>
              </div>
              {isEmpty ? (
                <p className="help-shortcut-empty" role="status">Tidak ada shortcut yang cocok dengan “{query}”.</p>
              ) : (
                <div className="help-shortcut-grid" role="tabpanel" id="help-tabpanel" aria-labelledby={'help-tab-' + category}>
                  {visibleShortcuts.map(s => (
                    <div key={s.key} className="help-shortcut-card">
                      <kbd className="help-shortcut-kbd">{s.key}</kbd>
                      <div className="help-shortcut-info">
                        <div className="help-shortcut-label">{s.label}</div>
                        <div className="help-shortcut-desc">{s.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p>{STEPS[step].text}</p>
          )}
        </div>
        <div className="modal-actions" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="btn" disabled={step === 0} onClick={() => setStep(s => s - 1)}><span aria-hidden="true">←</span> Sebelumnya</button>
          {step < STEPS.length - 1
            ? <button type="button" className="btn primary" onClick={() => setStep(s => s + 1)}>Berikutnya <span aria-hidden="true">→</span></button>
            : <button type="button" className="btn primary" onClick={close}>Selesai</button>}
        </div>
        <div style={{ textAlign: 'center', marginTop: 8 }}><button type="button" className="btn" style={{ border: 'none', background: 'none', color: 'var(--text-tertiary)' }} onClick={close}>Tutup (Esc)</button></div>
      </div>
    </div>
  )
}
