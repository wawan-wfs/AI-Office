import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { api } from '../lib/api'
import { normalizeSecondary } from '../lib/normalize_secondary.js' // siklus 579: satu sumber
import SecureProjectPanel from './SecureProjectPanel'
import { useModalFlag } from '../lib/modal'
import { useDialogA11y, useVisibilityPoll, useWindowEvent } from '../lib/dialogA11y'
import { IconClose, IconStats } from './Icons'
import { taskStatusColor, taskStatusLabel, TASK_STATUS_COLORS } from '../lib/task_status_colors.js'
import { ACCENT_BLUE, VIOLET_CARD, PALE_BLUE_CARD, IDLE_DOT } from '../lib/ui_palette.js'

import { clip, normalizeClipText } from '../lib/clip.js'

/* Siklus 513: field sekunder task non-string (bentuk sah API) → aman sebagai
   React child; konsisten dgn normalizeSecondary TaskBoard (siklus 512). */
import { fileCount } from '../lib/files'
import { computeStatusCounts, normalizeTaskStatus } from '../scene/parts/kanban_spec.js'
import { fmtTime } from '../lib/format_time.js'
import { dashboardPresenceSummary, sceneStateEqual } from '../scene/parts/agent_status.js'

/* Dashboard — overview penuh software house: proyek, task, agen, sandbox, host.
   Semua data NYATA dari /api (task engine, docker stats, dashboard stats). */

export default function Dashboard({ onOpenBoard, onOpenProjects }) {
  const [open, setOpen] = useState(false)
  const [stats, setStats] = useState(null)
  const [tasks, setTasks] = useState(null)
  const [projects, setProjects] = useState(null)
  // Siklus 799 — nama proyek readabel utk badge task terkini (pola TaskBoard 797/798):
  // task.project bisa id numerik, nama ada di GET /projects.
  const [projectNames, setProjectNames] = useState(null)
  const [res, setRes] = useState(null)
  const [err, setErr] = useState(false)
  const box = useRef(null)
  // rid guard poll out-of-order (pola TaskBoard siklus 131): interval 10 dtk tak
  // membatalkan poll in-flight sebelumnya — batch respons LAMA tiba belakangan
  // tak menimpa data BARU; kegagalan batch basi tak menaikkan banner palsu.
  const loadRid = useRef(0)
  useModalFlag(open)
  const onCloseRef = useRef(() => setOpen(false))
  const closeDash = useCallback(() => onCloseRef.current(), [])
  useDialogA11y({ open, onClose: closeDash, ref: box })

  const load = useCallback(async (signal) => {
    const rid = ++loadRid.current
    const [s, t, p, r, st] = await Promise.allSettled([
      api('dashboard/stats', { signal }), api('tasks', { signal }),
      api('projects', { signal }), api('system/resources', { signal }),
      api('status', { signal }),
    ])
    if (loadRid.current !== rid) return // poll lebih baru / dashboard ditutup — batch basi, abaikan
    // Failed sections are unknown, never zero/empty or silently stale.
    const tasks = t.status === 'fulfilled' ? t.value.tasks || [] : null
    const projects = p.status === 'fulfilled' ? p.value.projects || [] : null
    const res = r.status === 'fulfilled' ? r.value : null
    const stat = st.status === 'fulfilled' ? st.value : null
    let sval = s.status === 'fulfilled' ? s.value : null
    // Siklus 151: gateway produksi (:8787) TIDAK punya /api/dashboard/stats →
    // proxy 404 permanen → panel sebelumnya hanya banner error selamanya.
    // Fallback: turunkan angka dari data NYATA endpoint lain (bukan mengarang);
    // banner err tetap naik bila sumber pengganti pun gagal.
    if (!sval && (tasks || projects || res || stat)) {
      sval = {
        projects_total: projects ? projects.length : undefined,
        projects_running: projects ? projects.filter(x => normalizeTaskStatus(x.status) === 'running').length : undefined,
        tasks_total: tasks ? tasks.length : undefined,
        // Siklus 587: status dinormalisasi (paritas metrik sprint) — sinonim API
        // 'in_progress'/'completed'/'Done' ikut terhitung di fallback stats.
        tasks_running: tasks ? tasks.filter(x => normalizeTaskStatus(x.status) === 'running').length : undefined,
        tasks_completed: tasks ? tasks.filter(x => normalizeTaskStatus(x.status) === 'done').length : undefined,
        agents_count: stat ? stat.agents : undefined,
        logs: [],
        derived: true,
      }
    }
    setStats(sval)
    setTasks(tasks)
    setProjects(projects)
    setRes(res)
    setErr([t, p, r, st].some(result => result.status === 'rejected'))
  }, [])

  // Siklus 799 — muat nama proyek sekali saat panel dibuka (guard dead + catch → []).
  useEffect(() => {
    if (!open || projectNames) return
    let dead = false
    api('projects')
      .then(d => { if (!dead) setProjectNames(Array.isArray(d?.projects) ? d.projects : Array.isArray(d) ? d : []) })
      .catch(() => { if (!dead) setProjectNames([]) })
    return () => { dead = true }
  }, [open, projectNames])

  // Siklus 337: poll data API satu sumber via useVisibilityPoll (rid guard
  // tetap di load; t0/iv/onVis + cleanup berpasangan kini milik hook).
  useVisibilityPoll(() => {
    const ac = new AbortController()
    load(ac.signal).finally(() => ac.abort())
  }, 10000, { enabled: open })
  // Invalidate poll in-flight saat panel ditutup / load berganti (dulu bagian
  // cleanup effect poll; guard async sengaja, bukan membaca snapshot ref).
  useEffect(() => () => { loadRid.current++ }, [open, load])

  // Toggle via shortcut D / tombol lain (pola sama dgn ProjectPanel & TaskBoard)
  // Siklus 336: listener event kustom satu sumber via useWindowEvent.
  useWindowEvent('wfs-toggle-dashboard', () => setOpen(v => !v))

  // Siklus 151: kehadiran LIVE agen kantor dari scene (window.__agentData) —
  // poll 4 dtk hanya saat panel terbuka (pola TeamStats 150/Ticker 149; scene
  // absen/UI-only → null, paragraf disembunyikan, teks fallback task utuh).
  const [presence, setPresence] = useState(null)
  // Siklus 337: poll presence satu sumber via useVisibilityPoll (gate
  // visibilityState + refresh segera saat tab kembali visible).
  let v
  useVisibilityPoll(() => setPresence(p => sceneStateEqual(p, (v = dashboardPresenceSummary(window.__agentData))) ? p : v), 4000, { enabled: open })

  // Siklus 354: penghitung status satu sumber via computeStatusCounts
  // (kanban_spec) — pengganti salinan forEach byStatus; totalFiles tetap
  // dihitung via fileCount (lib/files).
  // Siklus 799 — resolver id→nama proyek, identik TaskBoard 797.
  const projectNamesArr = Array.isArray(projectNames) ? projectNames : []
  const resolveProjectLabel = (raw) => {
    if (!raw) return null
    const s = String(raw).trim()
    if (!s) return null
    if (!/^\d+$/.test(s)) return s
    const hit = projectNamesArr.find(p => String(p?.id) === s)
    return hit?.name ? String(hit.name) : s
  }

  const statusCounts = computeStatusCounts(tasks)
  const byStatus = { done: statusCounts.done, running: statusCounts.running, review: statusCounts.review, pending: statusCounts.pending, failed: statusCounts.failed, completed: 0 }
  const totalFiles = (tasks || []).reduce((n, t) => n + fileCount(t?.files), 0)
  const running = statusCounts.running
  const agentsBusy = (tasks || []).filter(t => t && normalizeTaskStatus(t.status) === 'running' && t.agent_id).map(t => t.agent_id)
  // Siklus 833: expose the initial dashboard fetch as one busy subtree;
  // partial-service errors are not loading and therefore do not stay busy.
  const dashboardLoading = !stats && !err
  const card = (label, val, color) => (
    <div key={label} className="dash-card" role="group" aria-label={label}>
      <b style={{ color }}>{val}</b>
      <span>{label}</span>
    </div>
  )

  return (
    <>
      {open && createPortal(
        <div className="dashboard-overlay">
        <div ref={box} id="dashboard" className="panel wide" role="dialog" aria-label="Dashboard" aria-modal="true" aria-describedby={err ? 'db-err' : undefined}>
          <div className="ph">
            <div className="t">Dashboard<small>overview software house · refresh 10 dtk</small></div>
            <button type="button" className="x" onClick={() => setOpen(false)} aria-label="Tutup dashboard" title="Tutup dashboard (Esc)">
              <IconClose size={18} />
              <span aria-hidden="true">✕</span>
            </button>
          </div>
          <div className="dash-body" aria-live="polite" aria-busy={dashboardLoading ? 'true' : undefined}>
            <nav className="dash-nav" aria-label="Navigasi dashboard">
              <button type="button" className="btn" onClick={() => { setOpen(false); onOpenBoard?.() }}>Buka papan task</button>
              <button type="button" className="btn" onClick={() => { setOpen(false); onOpenProjects?.() }}>Buka daftar proyek</button>
            </nav>
            <SecureProjectPanel />
            {!stats && !err && <div className="skeleton" role="status" aria-busy="true">Memuat dashboard…</div>}
            {err && <div id="db-err" role="alert" className="msg err" style={{ maxWidth: '100%' }}>Data belum lengkap — sebagian layanan tidak dapat dihubungi. <button type="button" className="btn" style={{ minHeight: 32, marginLeft: 6 }} onClick={() => load()}>Coba lagi</button></div>}
            {stats && (
              <>
                <div className="dash-grid">
                  {/* Siklus 527: nilai kartu angka dinormalisasi (normalizeClipText) —
                      field API bentuk sah non-string/objek tak lagi jatuh sebagai
                      React child mentah ('[object Object]'/crash child). */}
                  {card('Proyek', normalizeClipText(stats.projects_total ?? (projects ? projects.length : '—')), ACCENT_BLUE)}
                  {card('Proyek jalan', normalizeClipText(stats.projects_running ?? (projects ? projects.filter(p => normalizeTaskStatus(p.status) === 'running').length : '—')), TASK_STATUS_COLORS.running)}
                  {card('Task', normalizeClipText(stats.tasks_total ?? (tasks ? tasks.length : '—')), VIOLET_CARD)}
                  {card('Task jalan', normalizeClipText(stats.tasks_running ?? (tasks ? running : '—')), TASK_STATUS_COLORS.running)}
                  {/* Siklus 769: kartu task ber-status review (paritas TeamStats/
                      WfsPanel/Ticker 768) — sebelumnya review tak tampil di dashboard. */}
                  {card('Task direview', normalizeClipText(tasks ? (byStatus.review || 0) : '—'), TASK_STATUS_COLORS.review)}
                  {/* Siklus 770: kartu pending & failed (paritas Ticker 768/
                      TeamStats/WfsPanel) — sebelumnya tak tampil di dashboard. */}
                  {card('Task antri', normalizeClipText(tasks ? (byStatus.pending || 0) : '—'), TASK_STATUS_COLORS.pending)}
                  {card('Task gagal', normalizeClipText(tasks ? (byStatus.failed || 0) : '—'), TASK_STATUS_COLORS.failed)}
                  {card('Selesai', normalizeClipText(stats.tasks_completed ?? (tasks ? (byStatus.done || byStatus.completed || 0) : '—')), TASK_STATUS_COLORS.done)}
                  {card('Agen task engine', normalizeClipText(stats.agents_count ?? '—'), ACCENT_BLUE)}
                  {card('File dihasilkan', normalizeClipText(tasks ? totalFiles : '—'), PALE_BLUE_CARD)}
                  {card('Sandbox', normalizeClipText(res ? (res.containers || []).filter(c => /wfs-sandbox|sbx/.test(c.name)).length : '—'), TASK_STATUS_COLORS.review)}
                </div>

                <div className="dash-cols">
                  <section aria-label="Proyek">
                    <div className="dash-sec">
                      <span>Proyek</span>
                      <button type="button" className="btn" style={{ minHeight: 28 }} onClick={() => { setOpen(false); onOpenProjects && onOpenProjects() }}>Buka panel proyek</button>
                    </div>
                    {projects === null && <p role="status">Data proyek tidak tersedia.</p>}
                    {projects?.length === 0 && <div className="skeleton" role="status">Belum ada proyek.</div>}
                    {(projects || []).slice(0, 6).map(p => (
                      <button type="button" key={`p-${normalizeClipText(p.id)}`} className="dash-row" onClick={() => { setOpen(false); onOpenProjects && onOpenProjects() }}
                        aria-label={`Proyek ${normalizeClipText(p.name)} status ${taskStatusLabel(normalizeTaskStatus(p.status)) || normalizeSecondary(p.status)}`}
                        title={p.preview_url ? `Preview: ${normalizeClipText(p.preview_url)}` : 'Belum ada sandbox'}>
                        <span className="dash-row-t">
                          <b style={{ color: normalizeTaskStatus(p.status) === 'running' ? TASK_STATUS_COLORS.done : IDLE_DOT }}>●</b> {clip(p.name, 26)}
                        </span>
                        <span className="dash-row-s">{taskStatusLabel(normalizeTaskStatus(p.status)) || normalizeSecondary(p.status)}{p.preview_port ? ` :${normalizeSecondary(p.preview_port)}` : ''}</span>
                      </button>
                    ))}
                    {projects !== null && projects.length > 6 && <p role="note">Menampilkan 6 proyek teratas dari {projects.length} — sisanya di panel proyek.</p>}
                  </section>

                  <section aria-label="Task terkini">
                    <div className="dash-sec"><span>Task terkini</span><span className="note">{byStatus.running || 0} jalan</span></div>
                    {tasks === null && <p role="status">Data task tidak tersedia.</p>}
                    {tasks?.length === 0 && <div className="skeleton" role="status">Belum ada task. Klik ＋ Task.</div>}
                    {(tasks || []).slice(0, 7).map(t => (
                      <button type="button" key={`t-${normalizeClipText(t.id)}`} className="dash-row" style={{ borderLeft: `3px solid ${taskStatusColor(t.status) || TASK_STATUS_COLORS.review}` }}
                        onClick={() => { setOpen(false); onOpenBoard && onOpenBoard({ taskId: t.id }) }}
                        aria-label={`Task ${normalizeClipText(t.id)}: ${normalizeClipText(t.title)} status ${taskStatusLabel(normalizeTaskStatus(t.status)) || normalizeSecondary(t.status)}`}>
                        <span className="dash-row-t">{clip(t.title, 30)}</span>
                        <span className="dash-row-s">
                          {/* Siklus 799 — badge proyek readabel (parity TaskBoard 798). */}
                          {resolveProjectLabel(t.project) && (
                            <span className="kanban-project-badge" title={`Proyek: ${normalizeClipText(resolveProjectLabel(t.project))}`}>{normalizeClipText(resolveProjectLabel(t.project))}</span>
                          )}
                          {normalizeSecondary(t.agent_id) || taskStatusLabel(normalizeTaskStatus(t.status)) || normalizeSecondary(t.status)}
                        </span>
                      </button>
                    ))}
                    {tasks !== null && tasks.length > 7 && <p role="note">Menampilkan 7 task terbaru dari {tasks.length} — sisanya di papan kanban.</p>}
                  </section>

                  <section aria-label="Agen & sandbox">
                    <div className="dash-sec"><span>Agen aktif</span><span className="note">{tasks === null ? 'Status agen tidak tersedia' : agentsBusy.length ? `${agentsBusy.length} mengerjakan task` : 'semua idle'}</span></div>
                    {/* Siklus 151: kehadiran LIVE agen KANTOR dari scene 3D —
                        task engine tak tahu siapa yang rapat/makan siang; scene tahu.
                        null (scene absen) → tak dirender, teks task-engine di atas utuh. */}
                    {presence && (
                      <div className="dash-presence" role="status" title="Simulasi avatar kantor, bukan status eksekusi task">
                        <i style={{ background: TASK_STATUS_COLORS.done }} aria-hidden="true" />
                        <b aria-hidden="true">{normalizeClipText(presence.total)} avatar simulasi:</b> {normalizeClipText(presence.text)}
                        <span className="sr-only">Simulasi: {normalizeClipText(presence.total)} avatar di kantor — {normalizeClipText(presence.text)}</span>
                      </div>
                    )}
                    {!res && <p role="status">Data container tidak tersedia.</p>}
                    {res && (res.containers || []).length === 0 && <div className="skeleton" role="status">Tidak ada container.</div>}
                    {(res?.containers || []).filter(c => /wfs-sandbox|sbx|dibantuin|omniroute/.test(normalizeClipText(c.name))).slice(0, 8).map(c => (
                      <div key={`c-${normalizeClipText(c.name)}`} className="dash-row" style={{ cursor: 'default' }}>
                        <span className="dash-row-t">{normalizeClipText(String(c.name ?? '').replace('wfs-sandbox-', 'sbx · ').replace('saas-dibantuin-', 'dbt · ').replace('wfs-office-', ''))}</span>
                        <span className="dash-row-s">{normalizeSecondary(c.cpu)} · {normalizeSecondary(c.mem)}</span>
                      </div>
                    ))}
                    {res && (res.containers || []).filter(c => /wfs-sandbox|sbx|dibantuin|omniroute/.test(normalizeClipText(c.name))).length > 8 && <p role="note">Menampilkan 8 container dari {normalizeClipText(String((res.containers || []).filter(c => /wfs-sandbox|sbx|dibantuin|omniroute/.test(normalizeClipText(c.name))).length))} — sisanya via docker ps.</p>}
                  </section>
                </div>

                <div className="dash-sec" style={{ marginTop: 10 }}><span>Log aktivitas terbaru</span></div>
                <div className="dash-log" role="log" aria-label="Log aktivitas" aria-live="polite">
                  {/* Siklus 573: aria-live polite — baris log baru diumumkan
                      ke screen reader tanpa memindahkan fokus. */}
                  {(Array.isArray(stats.logs) ? stats.logs : []).slice(0, 8).map(l => (
                    <div key={`l-${normalizeClipText(l.id)}`} className="dash-log-row">
                      <span className="dash-log-t">{fmtTime(l.timestamp)}</span>
                      <span>{clip(normalizeClipText(l.message), 86)}</span>
                    </div>
                  ))}
                  {Array.isArray(stats.logs) && stats.logs.length > 8 && (
                    <p role="note" className="dash-note" style={{ margin: '4px 0 0', fontSize: 11, opacity: 0.75 }}>
                      Menampilkan 8 log terbaru dari {stats.logs.length} — sisanya di Log aktivitas.
                    </p>
                  )}
                  {(Array.isArray(stats.logs) ? stats.logs : []).length === 0 && <div className="skeleton" role="status">Belum ada log.</div>}
                </div>

                {res && (
                  <div className="dash-host"><span aria-hidden="true">🖥</span> HOST · load {normalizeSecondary(res.load)} · RAM {normalizeSecondary(res.ram_mb)} MB · {normalizeSecondary(res.containers?.length || 0)} container</div>
                )}
              </>
            )}
          </div>
        </div>
        </div>, document.body
      )}
      <button type="button" className="ibtn accent" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="dashboard" aria-label="Dashboard" title="Dashboard — overview proyek, task, agen, sandbox (shortcut D)">
        <span className="ic"><IconStats size={19} /><span aria-hidden="true">📊</span></span><span className="lb">Dashboard</span>
      </button>
    </>
  )
}
