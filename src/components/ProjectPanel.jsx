import React, { useState, useEffect, useCallback, useRef } from 'react'
import { normalizeClipText } from '../lib/clip.js'
import { useModalFlag } from '../lib/modal'
import { dispatchTaskBoardEvent } from '../lib/taskboard_gate.js'
import { useDialogA11y, useEscapeClose, useVisibilityPoll, useWindowEvent } from '../lib/dialogA11y'
import { fetchWithTimeout } from '../lib/fetch_timeout.js'
import { IconRocket, IconClose } from './Icons'
import { normalizeTaskStatus, formatTaskId } from '../scene/parts/projectboard_data'
import { isSandboxUp, pollStateEqual } from '../scene/parts/agent_status'
import { pctDone } from '../scene/parts/kanban_spec.js'
import { POLL_PANEL_MS } from '../lib/connection_spec.js'
import { taskStatusColor, taskStatusLabel, TASK_STATUS_COLORS } from '../lib/task_status_colors.js'
import { accentAlpha, whiteAlpha, greenAlpha, goldAlpha, failedAlpha, NOTE_TEXT, GOLD_ACCENT , UNKNOWN_STROKE} from '../lib/ui_palette.js'

const ST = {
  done: [taskStatusLabel('done'), taskStatusColor('done')],
  running: [taskStatusLabel('running'), taskStatusColor('running')],
  review: [taskStatusLabel('review'), taskStatusColor('review')],
  failed: [taskStatusLabel('failed'), taskStatusColor('failed')],
  pending: [taskStatusLabel('pending'), taskStatusColor('pending')],
}

// Panel Proyek Nyata: data live dibantuin.com dari endpoint /wfs-project (server 9503).
// Semua data diambil server-side — tidak ada kredensial di frontend.


export default function ProjectPanel() {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  // rid guard poll out-of-order (pola TaskBoard siklus 131): interval 15 dtk tidak
  // membatalkan poll in-flight sebelumnya (abort bersama hanya di cleanup) —
  // respons poll LAMA tiba belakangan tak boleh menimpa data BARU / menaikkan
  // banner "gagal memuat" basi.
  const loadRid = useRef(0)
  useModalFlag(open)
  // onClose stabil (useCallback + ref): inline closure membuat effect useDialogA11y
  // re-run tiap render — panel ini re-render tiap 15 dtk dari polling /wfs-project,
  // cleanup-nya memindahkan fokus ke tombol ✕ berulang (pola bug sama dgn WfsPanel).
  const onCloseRef = useRef(() => setOpen(false))
  const closePanel = useCallback(() => onCloseRef.current(), [])
  useDialogA11y({ open, onClose: closePanel, ref: box })
  const [d, setD] = useState(null)
  const [err, setErr] = useState(false)

  const load = useCallback(async (signal) => {
    const rid = ++loadRid.current
    try {
      // siklus 203: deadline 20 dtk — dulu sinyal mati (ac tak pernah di-abort)
      const r = await fetchWithTimeout('/wfs-project', { signal, timeoutMs: 20000 })
      if (!r.ok) throw new Error('HTTP ' + r.status)
      const payload = await r.json()
      // JSON decoding can itself be async; check freshness AFTER it resolves.
      if (rid !== loadRid.current) return
      setD(p => pollStateEqual(p, payload) ? p : payload); setErr(false)
    } catch (e) { if (e.name !== 'AbortError' && rid === loadRid.current) setErr(true) }
  }, [])

  // Siklus 336: open/toggle panel via event kustom satu sumber (useWindowEvent)
  useWindowEvent('wfs-open-project-panel', () => setOpen(true))
  useWindowEvent('wfs-toggle-project-panel', () => setOpen(v => !v))

  // Siklus 337: poll projects satu sumber via useVisibilityPoll (rid guard
  // bump saat cleanup dipecah ke effect terpisah — deps sama).
  useVisibilityPoll(() => {
    const ac = new AbortController()
    load(ac.signal).finally(() => ac.abort())
  }, POLL_PANEL_MS, { enabled: open })
  useEffect(() => () => { loadRid.current++ }, [open, load])
  useEscapeClose(open, () => setOpen(false)) // Siklus 333: satu sumber Escape

  const T = d?.tasks || {}
  const S = d?.saas || {}
  const pct = pctDone(T.done, T.total)

  return (
    <>
      <button type="button" className="ibtn" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="project-panel" aria-label="Proyek dibantuin.com" title="Ringkasan proyek live dibantuin.com — shortcut P">
        <span className="ic"><IconRocket size={19} /><span aria-hidden="true">🚀</span></span><span className="lb">Proyek</span>
      </button>
      {open && (
        <section ref={box} id="project-panel" className="panel left" role="dialog" aria-label="Proyek dibantuin.com" aria-modal="true" aria-describedby={err ? 'pp-err' : undefined}>
          <div className="ph">
            <div className="t">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <IconRocket size={16} style={{ color: 'var(--cyan)' }} />
                <span>Proyek: dibantuin.com</span>
              </span>
              <small>{err ? 'gagal memuat' : 'data live · refresh 15 dtk'}</small>
            </div>
            <button type="button" className="x" onClick={() => setOpen(false)} aria-label="Tutup panel proyek" title="Tutup panel proyek (Esc)">
              <IconClose size={18} />
              <span aria-hidden="true">✕</span>
            </button>
          </div>
          <div style={{ padding: '12px 14px', overflowY: 'auto' }} aria-busy={!d && !err || undefined}>
            {err && <div id="pp-err" className="msg err" role="alert">Gagal memuat data proyek. <button type="button" className="btn" onClick={() => load()}>Coba lagi</button></div>}
            {!d && !err && <div className="skeleton" role="status" aria-busy="true">Memuat data proyek…</div>}
            {d && (
              <>
                {/* Progres task engine */}
                <div style={{ marginBottom: 14 }}>
                  <div className="note" style={{ marginBottom: 4 }}>Progres pengerjaan — {normalizeClipText(T.done)}/{normalizeClipText(T.total)} task selesai ({pct}%)</div>
                  <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`Progres task: ${pct}% selesai`}
                    style={{ height: 10, background: whiteAlpha(0.08), borderRadius: 6, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: pct + '%', background: `linear-gradient(90deg,${TASK_STATUS_COLORS.done},${TASK_STATUS_COLORS.review})`, borderRadius: 6, transition: 'width .6s' }} />
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    {Object.entries(ST).map(([k, [l, c]]) => T[k] > 0 && (
                      <span key={k} className="note" style={{ color: c, fontWeight: 600 }}>{l}: {normalizeClipText(T[k])}</span>
                    ))}
                  </div>
                </div>

                {/* Task terbaru */}
                <label className="note">Task terakhir dikerjakan</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, margin: '6px 0 14px' }}>
                  {(T.recent || []).map(x => {
                    const normSt = normalizeTaskStatus(x.status)
                    const isDone = normSt === 'done'
                    const stColor = ST[normSt]?.[1] || (isDone ? taskStatusColor('done') : UNKNOWN_STROKE)
                    const displayId = formatTaskId(x.id)
                    return (
                      <button
                        key={`x-${normalizeClipText(x.id)}`}
                        type="button"
                        className="taskrow"
                        style={{
                          display: 'flex',
                          gap: 8,
                          alignItems: 'baseline',
                          color: NOTE_TEXT,
                          background: whiteAlpha(0.03),
                          border: '1px solid '+whiteAlpha(0.06),
                          borderRadius: 6,
                          padding: '6px 8px',
                          textAlign: 'left',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                        }}
                        onClick={() => {
                          dispatchTaskBoardEvent('wfs-open-task-board', { taskId: x.id, view: 'kanban' })
                        }}
                        title={`Buka task ${displayId} di papan sprint kanban`}
                        aria-label={`Task ${displayId}: ${normalizeClipText(x.title)}`}
                      >
                        <span className="kanban-status-badge" style={{ color: stColor }}>{ST[normSt]?.[0] || normalizeClipText(x.status)}</span>
                        <span style={{ fontSize: 12.5, flex: 1 }}>{displayId} {normalizeClipText(x.title)}</span>
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    className="btn"
                    style={{ marginTop: 4, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 12 }}
                    onClick={() => {
                      dispatchTaskBoardEvent('wfs-open-task-board', { view: 'kanban' })
                    }}
                    title="Buka seluruh task di Papan Kanban Sprint"
                    aria-label="Buka seluruh task di Papan Kanban Sprint"
                  >
                    <span><span aria-hidden="true">📋</span> Buka Papan Sprint Kanban <span aria-hidden="true">↗</span></span>
                  </button>
                </div>

                {/* SaaS live */}
                <label className="note">Produk SaaS (live)</label>
                {S.online === true ? (
                  <div style={{ background: greenAlpha(0.08), border: '1px solid '+greenAlpha(0.25), borderRadius: 10, padding: '8px 12px', margin: '6px 0 14px' }}>
                    <div className="note" style={{ color: TASK_STATUS_COLORS.done, fontWeight: 600 }}>● Backend online</div>
                    <div className="note" style={{ marginTop: 4 }}>
                      {normalizeClipText(S.stats?.tenants ?? 0)} tenant · {normalizeClipText(S.stats?.conversations ?? 0)} percakapan · {normalizeClipText(S.stats?.messages ?? 0)} pesan
                    </div>
                    <div className="note" style={{ marginTop: 4 }}>
                      Tenant: {(S.tenants || []).map(t => normalizeClipText(t?.name)).join(', ') || '—'}
                    </div>
                  </div>
                ) : S.online === false ? (
                  <div className="msg err" role="alert" style={{ margin: '6px 0 14px' }}>Backend SaaS tidak merespons</div>
                ) : (
                  <div className="note" role="status" style={{
                    margin: '6px 0 14px', padding: '10px 12px',
                    borderRadius: 10, border: '1px solid '+goldAlpha(0.3),
                    background: goldAlpha(0.07), color: GOLD_ACCENT,
                  }}>Status backend SaaS belum diverifikasi — tidak ada bukti health check.</div>
                )}

                {/* Sandbox agent */}
                <label className="note">Sandbox agent</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                  {(d.agents || []).map(a => (
                    <span key={`a-${normalizeClipText(a.name)}`} className="note" style={{
                      background: isSandboxUp(a.status) ? greenAlpha(0.12) : failedAlpha(0.12),
                      color: isSandboxUp(a.status) ? TASK_STATUS_COLORS.done : TASK_STATUS_COLORS.failed,
                      border: `1px solid ${isSandboxUp(a.status) ? greenAlpha(0.3) : failedAlpha(0.3)}`,
                      borderRadius: 8, padding: '3px 10px', fontWeight: 600,
                    }}>{isSandboxUp(a.status) ? '●' : '○'} {normalizeClipText(a.name)}</span>
                  ))}
                  {!(d.agents || []).length && <span className="note" role="status">Tidak ada agent aktif</span>}
                </div>

                {/* OmniRoute Router AI */}
                {d.omniroute && (
                  <div style={{ marginTop: 14 }}>
                    <label className="note">AI Router (OmniRoute)</label>
                    <div style={{
                      background: d.omniroute.online ? accentAlpha(0.08) : failedAlpha(0.12),
                      border: `1px solid ${d.omniroute.online ? accentAlpha(0.25) : failedAlpha(0.3)}`,
                      borderRadius: 10, padding: '8px 12px', marginTop: 6,
                    }}>
                      <div className="note" style={{ color: d.omniroute.online ? 'var(--teal)' : TASK_STATUS_COLORS.failed, fontWeight: 600 }}>
                        {d.omniroute.online ? '● OmniRoute Online (Port 20128)' : '○ OmniRoute Offline'}
                      </div>
                      <div className="note" style={{ marginTop: 2 }}>
                        Multi-model AI router aktif di container Docker
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          <footer className="panel-footer-hints" role="note" aria-label="Petunjuk pintasan keyboard">
            <span className="hint-item"><kbd className="hint-kbd">Esc</kbd> Tutup</span>
            <span className="hint-item"><kbd className="hint-kbd">P</kbd> Toggle Panel</span>
          </footer>
        </section>
      )}
    </>
  )
}
