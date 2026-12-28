import { clip, normalizeClipText } from '../lib/clip.js'
import { normalizeSecondary } from '../lib/normalize_secondary.js' // siklus 579: satu sumber

/* Siklus 513: field sekunder task (agent_id/status) bisa non-string (bentuk
   sah API) — objek/angka mentah sebagai React child → crash; normalisasi
   konsisten dgn normalizeSecondary TaskBoard (siklus 512). */
import { NOTE_TEXT, ITEM_TITLE_TEXT , PURE_TEXT, whiteAlpha, amberAlpha} from '../lib/ui_palette.js'
import { useState, useEffect, useCallback, useRef } from 'react'
import { api } from '../lib/api'
import { useModalFlag } from '../lib/modal'
import { dispatchTaskBoardEvent } from '../lib/taskboard_gate.js'
import { useDialogA11y, useEscapeClose, useTween, useVisibilityPoll } from '../lib/dialogA11y'
import { fileCount } from '../lib/files'
import { POLL_PANEL_MS } from '../lib/connection_spec.js'
import { IconStats, IconClose } from './Icons'
import { computeTeamStats, teamPresenceSummary } from '../scene/parts/team_spec.js'
import { sceneStateEqual, pollStateEqual } from '../scene/parts/agent_status.js'
import { computeStatusCounts, normalizeTaskStatus } from '../scene/parts/kanban_spec.js'
import { TASK_STATUS_COLORS, TASK_STATUS_LABELS, taskStatusColor, taskStatusLabel } from '../lib/task_status_colors'

/* Statistik Tim — data nyata dari task engine + resource host */
export default function TeamStats() {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState(null)
  const [res, setRes] = useState(null)
  const [err, setErr] = useState(false)
  const box = useRef(null)
  useModalFlag(open)
  // rid guard poll out-of-order (pola TaskBoard siklus 131): interval 15 dtk tak
  // membatalkan poll tasks in-flight sebelumnya — respons LAMA tiba belakangan
  // tak menimpa data BARU; kegagalan poll basi tak menaikkan banner offline palsu.
  const loadRid = useRef(0)
  // onClose stabil (ref + useCallback): panel polling tiap 15 dtk — inline closure
  // membuat effect useDialogA11y re-run tiap render dan cleanup-nya melempar fokus
  // ke tombol ✕ berulang (pola bug sama dgn WfsPanel/ProjectPanel).
  const onCloseRef = useRef(() => setOpen(false))
  const closeStats = useCallback(() => onCloseRef.current(), [])
  useDialogA11y({ open, onClose: closeStats, ref: box })

  const load = useCallback(async (signal) => {
    const rid = ++loadRid.current
    try {
      const d = await api('tasks', { signal })
      if (rid !== loadRid.current) return // poll lebih baru / panel ditutup — basi, abaikan
      const tv = Array.isArray(d.tasks) ? d.tasks : []
      setData(p => pollStateEqual(p, tv) ? p : tv); setErr(false)
    // Siklus 750: rid guard juga untuk resources — dulu hanya tasks yang
    // dilindungi; respons resources poll LAMA (jaringan lambat) tiba belakangan
    // menimpa host/containers BARU (varian bug poll out-of-order 136).
    // Gagal resources tetap diabaikan (paritas lama) — tak menaikkan banner err.
  } catch (e) { if (e.name !== 'AbortError' && rid === loadRid.current) setErr(true) }
  try {
    const r = await api('system/resources', { signal })
    if (rid === loadRid.current) setRes(r)
  } catch { /* abaikan */ }
  }, [])

  // Siklus 337: poll data API satu sumber via useVisibilityPoll (rid guard
  // tetap di load; t0/iv/onVis + cleanup berpasangan kini milik hook).
  useVisibilityPoll(() => {
    const ac = new AbortController()
    load(ac.signal).finally(() => ac.abort())
  }, POLL_PANEL_MS, { enabled: open })
  // Invalidate poll in-flight saat panel ditutup / load berganti.
  useEffect(() => () => { loadRid.current++ }, [open, load])
  useEscapeClose(open, () => setOpen(false)) // Siklus 333: satu sumber Escape

  // Siklus 150: kehadiran LIVE anggota tim dari scene (window.__agentData) —
  // poll 4 dtk hanya saat panel terbuka (pola sceneAgents SysMeter; scene
  // absen/UI-only → null, chip kehadiran disembunyikan per kartu).
  const [presence, setPresence] = useState(null)
  // Siklus 800 — peta id→nama proyek (GET /projects), paritas TaskBoard 797 /
  // Dashboard 799: field task.project bisa id numerik ('6'), nama readabel
  // hanya di /projects — baris Task Terkini tanpa badge tak terbedakan.
  const [projectNames, setProjectNames] = useState(null)
  useEffect(() => {
    if (!open || projectNames) return
    let dead = false
    api('projects')
      .then(d => { if (!dead) setProjectNames(Array.isArray(d?.projects) ? d.projects : Array.isArray(d) ? d : []) })
      .catch(() => { if (!dead) setProjectNames([]) })
    return () => { dead = true }
  }, [open, projectNames])
  const resolveProjectLabel = (raw) => {
    if (!raw) return null
    const s = String(raw).trim()
    if (!s) return null
    if (!/^\d+$/.test(s)) return s
    const hit = (Array.isArray(projectNames) ? projectNames : []).find(p => String(p?.id) === s)
    return hit?.name ? String(hit.name) : s
  }
  const taskProjectLabel = (t) => resolveProjectLabel(t?.project)
  // Siklus 337: poll presence satu sumber via useVisibilityPoll (gate
  // visibilityState + refresh segera saat tab kembali visible, paritas 317).
  let v
  useVisibilityPoll(() => setPresence(p => sceneStateEqual(p, (v = teamPresenceSummary(window.__agentData))) ? p : v), 4000, { enabled: open })

  // Siklus 354: penghitung status satu sumber via computeStatusCounts
  // (kanban_spec) — pengganti salinan forEach byStatus; totalFiles tetap
  // dihitung via fileCount (lib/files).
  const byStatus = computeStatusCounts(data)
  const totalFiles = (data || []).reduce((n, t) => n + fileCount(t?.files), 0)
  const teamStats = data && data.length > 0 ? computeTeamStats(data) : []
  // Siklus 604: status task delegasi normalizeTaskStatus (satu sumber
  // projectboard_data) — sinonim sah API 'completed'/'error'/'in_progress'
  // kini memicu warna/label kanonik yang sama, paritas 586/599/603.
  const dot = s => taskStatusColor(normalizeTaskStatus(s))
  // Hook tween DIPANGGIL tanpa syarat (5 baris tetap) agar urutan hook stabil antar render.
  const nDone = useTween(byStatus.done || 0)
  const nRunning = useTween(byStatus.running || 0)
  const nReview = useTween(byStatus.review || 0)
  const nFailed = useTween(byStatus.failed || 0)
  const nPending = useTween(byStatus.pending || 0)
  const TW = { done: nDone, running: nRunning, review: nReview, failed: nFailed, pending: nPending }

  return (
    <>
      {open && (
        <div ref={box} id="team-stats" className="panel left" role="dialog" aria-label="Statistik tim" aria-modal="true" aria-describedby={err ? 'ts-err' : undefined}>
          <div className="ph">
            <div className="t">Statistik Tim<small>task engine · refresh 15 dtk</small></div>
            <button type="button" className="x" onClick={() => setOpen(false)} aria-label="Tutup statistik" title="Tutup statistik (Esc)">
              <IconClose size={18} />
              <span aria-hidden="true">✕</span>
            </button>
          </div>
          <div style={{ padding: '4px 14px 14px', overflowY: 'auto' }} aria-live="polite" aria-busy={!data && !err || undefined}>
            {!data && !err && <div className="skeleton" role="status" aria-busy="true">Memuat statistik…</div>}
            {err && <div id="ts-err" role="alert" className="msg err" style={{ maxWidth: '100%', marginBottom: 8 }}>Gateway offline. <button type="button" className="btn" style={{ minHeight: 32, marginLeft: 6 }} onClick={() => load()}>Coba lagi</button></div>}
            {data && data.length === 0 && <div className="skeleton" role="status">Belum ada task. Klik ＋ Task untuk membuat.</div>}
            {data && data.length > 0 && (
              <>
                <div className="stat-grid">
                  {Object.entries(TASK_STATUS_LABELS).map(([s, l]) => (
                    <div key={s} role="img" aria-label={`${normalizeClipText(byStatus[s] || 0)} task ${normalizeClipText(String(l).toLowerCase())}`}>
                      <b style={{color:dot(s)}} aria-hidden="true">{TW[s]}</b>
                      <span aria-hidden="true">{l}</span>
                    </div>
                  ))}
                </div>
                <div className="note" style={{ marginBottom: 6 }}>Total file dihasilkan: <b style={{ color: PURE_TEXT }}>{totalFiles}</b></div>
                {/* Progres Per Divisi / Tim Kerja & Pod Meja 3D */}
                {teamStats.length > 0 && (
                  <div style={{ marginTop: 8, marginBottom: 12 }}>
                    <div className="note" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontWeight: 700, color: NOTE_TEXT }}>
                      <span>Progres Divisi & Pod 3D</span>
                      <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--text-tertiary)' }}>klik kartu untuk fokus 3D</span>
                    </div>
                    <div className="team-progress-list" role="region" aria-label="Progres per divisi kerja">
                      {teamStats.map((team) => (
                        <div
                          key={team.key}
                          className="team-card"
                          role="button"
                          tabIndex={0}
                          onClick={() => { if (typeof window !== 'undefined' && window.__focusTeam) window.__focusTeam(team.key) }}
                          onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && typeof window !== 'undefined' && window.__focusTeam) { e.preventDefault(); window.__focusTeam(team.key) } }}
                          aria-label={`${normalizeClipText(team.name)}: ${team.done}/${team.total} task selesai (${team.pct}%)`}
                          title={`Klik untuk fokus kamera 3D ke pod ${normalizeClipText(team.name)} (Lantai ${normalizeClipText(team.floor)})`}
                        >
                          <div className="team-card-header">
                            <div className="team-card-title">
                              <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: team.color }} />
                              <span>{normalizeClipText(team.name)}</span>
                              <span className="team-card-tag">Lt. {normalizeClipText(team.floor)}</span>
                              {team.running > 0 && <span style={{ fontSize: 9.5, padding: '1px 5px', borderRadius: 4, background: amberAlpha(0.2), color: TASK_STATUS_COLORS.running, fontWeight: 700 }}>● {team.running} jalan</span>}
                            </div>
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                              <button
                                type="button"
                                className="team-kanban-btn"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  dispatchTaskBoardEvent('wfs-open-task-board', { division: team.key, view: 'kanban' })
                                }}
                                aria-label={`Buka kanban divisi ${normalizeClipText(team.name)}`}
                                title={`Buka papan kanban sprint untuk divisi ${normalizeClipText(team.name)}`}
                              >
                                Kanban
                              </button>
                              <button
                                type="button"
                                className="team-focus-btn"
                                onClick={(e) => { e.stopPropagation(); if (typeof window !== 'undefined' && window.__focusTeam) window.__focusTeam(team.key) }}
                                aria-label={`Fokus kamera ke pod ${normalizeClipText(team.name)}`}
                                title={`Fokus kamera 3D ke pod ${normalizeClipText(team.name)}`}
                              >
                                Fokus 3D
                              </button>
                            </div>
                          </div>
                          <div className="team-progress-bar">
                            <div
                              className="team-progress-fill"
                              style={{
                                width: `${team.pct}%`,
                                background: `linear-gradient(90deg, ${team.color}, ${TASK_STATUS_COLORS.review})`,
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                            <span className="team-members-sub">Lead: {normalizeClipText(team.lead)} · {(team.members || []).length} agen</span>
                            <b style={{ color: team.pct === 100 ? TASK_STATUS_COLORS.done : team.color }}>{team.done}/{team.total} ({team.pct}%)</b>
                          </div>
                          {/* Siklus 150: kehadiran LIVE anggota di pod — paritas
                              Ticker 149 (satu sumber agentLiveStatus). null =
                              scene absen → baris disembunyikan, bukan angka palsu. */}
                          {(() => {
                            const pr = presence && presence.find(p => p.key === team.key)
                            if (!pr || pr.total === 0) return null
                            return (
                              <div className="team-presence" title={`Kehadiran live pod ${normalizeClipText(team.name)} dari scene 3D`}>
                                <span className="team-presence-desk" aria-hidden="true">
                                  <i style={{ background: TASK_STATUS_COLORS.done }} />{pr.atDesk}/{pr.total} di pod
                                </span>
                                {pr.away > 0 && pr.awayLabel && (
                                  <span className="team-presence-away" aria-hidden="true">{normalizeClipText(pr.awayLabel)}</span>
                                )}
                                <span className="sr-only">
                                  Kehadiran live: {pr.atDesk} dari {pr.total} anggota di pod{pr.away > 0 && pr.awayLabel ? ` — ${pr.away} lain: ${normalizeClipText(pr.awayLabel)}` : ''}
                                </span>
                              </div>
                            )
                          })()}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <label className="note" style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Task Terkini</label>
                {/* Siklus 773: daftar terpotong 8 terbaru — beri tahu eksplisit
                    (paritas notice truncation 772), bukan baris hilang diam-diam. */}
                {data.length > 8 && (
                  <p role="note" style={{ margin: '0 0 6px', fontSize: 11, color: 'var(--text-tertiary)' }}>
                    Menampilkan 8 task terbaru dari {data.length} — sisanya di papan kanban.
                  </p>
                )}
                <div style={{ maxHeight: 150, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {data.slice(-8).reverse().map(t => (
                    <button
                      key={`t-${normalizeClipText(t.id)}`}
                      type="button"
                      className="taskrow"
                      style={{
                        padding: '6px 8px',
                        borderLeft: `3px solid ${dot(t.status)}`,
                        textAlign: 'left',
                        cursor: 'pointer',
                        background: whiteAlpha(0.03),
                        border: '1px solid '+whiteAlpha(0.06),
                        borderRadius: 6,
                        color: PURE_TEXT,
                        fontFamily: 'inherit',
                      }}
                      onClick={() => {
                        dispatchTaskBoardEvent('wfs-open-task-board', { taskId: t.id, view: 'kanban' })
                      }}
                      title={`Buka detail task #${normalizeClipText(t.id)} di papan kanban`}
                      aria-label={`Task #${normalizeClipText(t.id)}: ${normalizeClipText(t.title)}`}
                    >
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: ITEM_TITLE_TEXT }}>#{normalizeClipText(t.id)} {clip(t.title, 32)}</div>
                      <div className="note" style={{ fontSize: 11, marginTop: 2 }}>
                        {/* Siklus 800 — badge proyek readabel, paritas Dashboard 799. */}
                        {taskProjectLabel(t) && (
                          <span className="kanban-project-badge" title={`Proyek: ${normalizeClipText(taskProjectLabel(t))}`}>{normalizeClipText(taskProjectLabel(t))}</span>
                        )}
                        {normalizeSecondary(t.agent_id)} · <span style={{ color: dot(t.status), fontWeight: 600 }}>{normalizeClipText(taskStatusLabel(normalizeTaskStatus(t.status)) || normalizeSecondary(t.status))}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}
            {res && (
              <div style={{ marginTop: 10, background: whiteAlpha(0.05), borderRadius: 8, padding: '8px 10px', fontSize: 12 }}>
                <div style={{ color: TASK_STATUS_COLORS.done, fontWeight: 700, marginBottom: 4 }}><span aria-hidden="true">🖥</span> HOST: load {normalizeSecondary(res.load)} · RAM {normalizeSecondary(res.ram_mb)} MB</div>
                {(res.containers || []).slice(0, 9).map(c => (
                  <div key={`c-${normalizeClipText(c.name)}`} style={{ display: 'flex', justifyContent: 'space-between', padding: '1px 0', color: 'var(--text-tertiary)' }}>
                    <span>{normalizeClipText(String(c.name ?? '').replace('saas-dibantuin-', '').replace('wfs-sandbox-', '').replace('wfs-agent-', 'sbx-'))}</span>
                    <span style={{ color: PURE_TEXT }}>{normalizeSecondary(c.cpu)} · {normalizeSecondary(c.mem)}</span>
                  </div>
                ))}
                {/* Siklus 774: paritas notice truncation — kontainer HOST
                    terpotong 9 pertama tanpa pemberitahuan sebelumnya. */}
                {(res.containers || []).length > 9 && (
                  <p role="note" style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--text-tertiary)' }}>
                    Menampilkan 9 dari {(res.containers || []).length} kontainer — lihat `docker ps` di ShConsole untuk sisanya.
                  </p>
                )}
              </div>
            )}
            <div className="note" style={{ marginTop: 10 }}>refresh 15 detik</div>
          </div>
        </div>
      )}
      <button type="button" className="ibtn" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="team-stats" aria-label="Statistik tim" title="Statistik & performa tim">
        <span className="ic"><IconStats size={19} /><span aria-hidden="true">📊</span></span><span className="lb">Statistik</span>
      </button>
    </>
  )
}
