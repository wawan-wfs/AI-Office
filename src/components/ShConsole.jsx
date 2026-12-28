// ShConsole — Console "WFS PROJECT AI Software House" (drawer kanan).
// Mengonsumsi API nyata backend: /wfs-api/sh/overview, projects, tasks, agents.
// Tab: Overview | Projects | Tasks | Agents | Project Baru.
import React, { useEffect, useState, useCallback, useRef } from 'react'
import { normalizeClipText, normalizeClipText as normErr } from '../lib/clip.js'
import { isSafeHttpUrl } from '../lib/url_safe.js'
import { normalizeSecondary } from '../lib/normalize_secondary.js' // siklus 579: satu sumber (eks duplikat lokal)
import { normalizeTaskStatus } from '../scene/parts/projectboard_data' // siklus 589: satu sumber status (paritas 586-588)
import { isSandboxUp, agentOverviewStatusLabel, normalizeAgentStatus } from '../scene/parts/agent_status' // siklus 606/608/615: satu sumber status sandbox & label agen Overview
import { taskStatusLabel, TASK_STATUS_COLORS } from '../lib/task_status_colors' // siklus 605: label kanonik satu sumber 373
import { api } from '../lib/api'
import { useDialogA11y, useVisibilityPoll } from '../lib/dialogA11y'
import { useModalFlag } from '../lib/modal'
import ConfirmModal from './ConfirmModal'
import { STATUS_HEX } from '../scene/parts/agent_status'
import { MUTED_TEXT, BRIGHT_TEXT, FAINT_META, PANEL_BORDER, SUB_TEXT, TAB_BG, BTN_BG, INPUT_BG, DRAWER_TEXT, DRAWER_GRADIENT, TITLE_TEXT, TAB_IDLE_BG, CARD_BG, ROW_DASH, GHOST_BG, GHOST_TEXT, TAG_TEXT, ERROR_TEXT, PRE_BG, REJECT_BG, STALE_TEXT, PURE_TEXT, shadowAlpha } from '../lib/ui_palette'
// Siklus 465: stempel waktu task di tab Tasks (backlog 154) — parser satu-sumber
// parseTaskTimestamp (detik-UNIX REAL → ms, anti Invalid Date) + formatTaskDate.
import { formatTaskDate, formatTaskUpdated } from '../lib/kanban_date'

/* Siklus 513: field sekunder task non-string (bentuk sah API) → aman sebagai
   React child; konsisten dgn normalizeSecondary TaskBoard (siklus 512). */
const STYLE = {
  overlay: { position: 'fixed', inset: 0, zIndex: 2000, background: shadowAlpha(0.45) },
  drawer: {
    position: 'fixed', top: 0, right: 0, height: '100%', width: 460, maxWidth: '94vw',
    background: DRAWER_GRADIENT, color: DRAWER_TEXT,
    borderLeft: '1px solid '+PANEL_BORDER, boxShadow: '-12px 0 40px '+shadowAlpha(0.55),
    display: 'flex', flexDirection: 'column', zIndex: 2001,
  },
  head: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: '1px solid '+PANEL_BORDER },
  title: { margin: 0, fontSize: 15, fontWeight: 700, letterSpacing: '.5px', color: TITLE_TEXT },
  tabbar: { display: 'flex', gap: 4, padding: '10px 12px', borderBottom: '1px solid '+PANEL_BORDER, flexWrap: 'wrap' },
  tab: { padding: '7px 10px', border: 0, borderRadius: 8, background: TAB_IDLE_BG, color: SUB_TEXT, cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  tabActive: { background: BTN_BG, color: PURE_TEXT },
  body: { flex: 1, overflowY: 'auto', padding: '14px 16px' },
  card: { background: CARD_BG, border: '1px solid '+PANEL_BORDER, borderRadius: 12, padding: 14, marginBottom: 10 },
  stat: { display: 'flex', justifyContent: 'space-between', marginBottom: 8 },
  k: { color: MUTED_TEXT, fontSize: 12 },
  v: { fontWeight: 700, fontSize: 16, color: BRIGHT_TEXT },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '10px 0', borderBottom: `1px dashed ${ROW_DASH}` },
  btn: { background: BTN_BG, border: 0, color: PURE_TEXT, borderRadius: 8, padding: '8px 12px', cursor: 'pointer', fontWeight: 600 },
  btnGhost: { background: GHOST_BG, border: 0, color: GHOST_TEXT, borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 12 },
  input: { width: '100%', background: INPUT_BG, border: `1px solid ${BTN_BG}`, color: BRIGHT_TEXT, borderRadius: 8, padding: '10px 12px', marginBottom: 10, boxSizing: 'border-box' },
  select: { width: '100%', background: INPUT_BG, border: `1px solid ${BTN_BG}`, color: BRIGHT_TEXT, borderRadius: 8, padding: '10px', marginBottom: 10 },
  tag: { fontSize: 11, padding: '2px 8px', borderRadius: 99, background: PANEL_BORDER, color: TAG_TEXT, whiteSpace: 'nowrap' },
  err: { color: ERROR_TEXT, fontSize: 13, padding: 8 },
  logLine: { fontSize: 12, color: SUB_TEXT, borderBottom: `1px dashed ${TAB_BG}`, padding: '6px 0' },
  // blok output monospace (log container, isi file, git, terminal) — core style
  // bersama; tiap situs menambah maxHeight/fontSize/marginTop sesuai kebutuhan.
  pre: { background: PRE_BG, border: `1px solid ${BTN_BG}`, borderRadius: 8, padding: 10, overflow: 'auto' },
}

const ROLES = ['backend', 'frontend', 'pm', 'design', 'qa', 'devops', 'research', 'content', 'security']

// Siklus 813: field pesan commit Workspace kini terikat ke alert sc-err saat
// kosong (errorField 'gitMsg') — aria-invalid + aria-describedby, paritas
// SecureProjectPanel 812 & TaskModal 85. Error lain (fetch/aksi) tetap tanpa
// pengikatan field.
export default function ShConsole({ show, onClose }) {
  const [tab, setTab] = useState('overview')
  const [ov, setOv] = useState(null)
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [agents, setAgents] = useState([])
  const [err, setErr] = useState('')
  // Siklus 813: field penyebab error ('gitMsg' — pesan commit kosong; siklus
  // 819: 'projName'/'projBrief' form Project Baru & 'taskTitle' form Tasks —
  // guard validasi create/createTask kini terikat ke input masing-masing).
  const [errorField, setErrorField] = useState(null)
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [brief, setBrief] = useState('')
  const [tTitle, setTTitle] = useState('')
  const [tRole, setTRole] = useState('backend')
  const [tPrompt, setTPrompt] = useState('')
  const [wsId, setWsId] = useState(null)
  const [wsPath, setWsPath] = useState('')
  const [entries, setEntries] = useState([])
  const [fileView, setFileView] = useState(null)
  const [logs, setLogs] = useState([])
  const [gitInfo, setGitInfo] = useState(null)
  const [termCmd, setTermCmd] = useState('')
  const [termOut, setTermOut] = useState('')
  const [approvals, setApprovals] = useState([])
  const [approvalsLoading, setApprovalsLoading] = useState(false)
  const [gitMsg, setGitMsg] = useState('')
  const [tFilter, setTFilter] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkConfirm, setBulkConfirm] = useState(null) // string scope — siklus 413: dialog bawaan browser → ConfirmModal aksesibel
  const bulkInFlight = useRef(false)
  const [liveLogs, setLiveLogs] = useState([])
  const [esState, setEsState] = useState('connecting') // siklus 204: connecting|open|error — liveness SSE jujur
  const drawerRef = useRef(null)
  // Guard jalur async poll overview (siklus 127): satu rid untuk seluruh tab
  // overview — respons poll LAMA (interval 10 dtk overlap saat gateway lambat)
  // dan respons in-flight saat cleanup (tab/drawer ditutup) tak boleh menulis
  // setOv/setErr; err dibagi lintas tab, banner basi tampil di tab lain.
  const ovRid = useRef(0)

  // Guard jalur async loader tab lain (siklus 128): rid PER-LOADER — respons
  // LAMA (klik Refresh/ganti filter overlap saat gateway lambat) tak boleh
  // menimpa respons BARU, err basi tak memunculkan banner (err dibagi lintas
  // tab), dan cleanup effect (ganti tab/filter/drawer) membatalkan semua
  // respons in-flight. Per-loader, bukan satu rid bersama: di tab Tasks
  // loadTasks + loadProjects berjalan bersamaan (data BERBEDA) — rid bersama
  // justru membatalkan respons tasks.
  const tabRid = useRef({ projects: 0, tasks: 0, agents: 0, approvals: 0 })
  const guardTab = (k, rid) => tabRid.current[k] === rid

  // Guard jalur async loader Workspace (siklus 129): rid PER-LOADER (files/
  // file/logs/git) — ganti project / klik Refresh / navigasi folder / buka
  // file overlap saat gateway lambat: respons LAMA tak boleh menimpa tampilan
  // (daftar file proyek lain, log basi, git status basi, isi file salah) dan
  // kegagalan basi tak memunculkan banner err (err dibagi lintas tab).
  const wsRid = useRef({ files: 0, file: 0, logs: 0, git: 0 })
  const guardWs = (k, rid) => wsRid.current[k] === rid

  // Guard jalur aksi POST/exec (siklus 130 + 135): rid PER-SURFACE — output
  // terminal (runTerm + runPreset menulis termOut yang sama), git commit,
  // sandbox, approval, project-create, task-create, task-run. Exec perintah A
  // yang tiba belakangan tak boleh menimpa output perintah B yang lebih baru;
  // kegagalan POST basi (ganti project, tutup drawer, ganti tab — semua
  // menaikkan rid) tak memunculkan banner err palsu atau menulis state persist
  // yang tampil saat drawer dibuka lagi. runTask (POST /tasks/{id}/run
  // BERBAYAR) juga anti dobel-klik: tombol disabled via running selama POST
  // menggantung — POST kedua di klik cepat tak pernah terkirim (dulu 2× kuota).
  const actRid = useRef({ term: 0, git: 0, sb: 0, approval: 0, create: 0, task: 0, run: 0, bulk: 0 })
  const guardAct = (k, rid) => actRid.current[k] === rid
  const [runningTask, setRunningTask] = useState(() => new Set()) // id task dgn POST /run in-flight (tombol per-task disabled)
  const runInFlight = useRef(new Set()) // lock reentrancy per-task: dobel klik/Enter pada task sama tak mengirim POST run kedua (BERBAYAR)
  const taskInFlight = useRef(false) // siklus 490: lock reentrancy create task — dobel klik/Enter tak mengirim POST tasks kedua
  const projectInFlight = useRef(false) // siklus 491: lock reentrancy create project — dobel klik/Enter tak mengirim POST projects kedua
  const approvalInFlight = useRef(false) // siklus 498: lock reentrancy decideApproval — dobel klik tak mengirim POST decide kedua
  const gitInFlight = useRef(false) // siklus 498: lock reentrancy commitWs — dobel klik tak mengirim POST commit kedua
  const sbInFlight = useRef(false) // siklus 498: lock reentrancy sbAction — dobel klik tak mengirim POST sandbox kedua

  const loadOverview = useCallback(async () => {
    const rid = ++ovRid.current
    try {
      const d = await api('sh/overview')
      if (ovRid.current !== rid) return // poll lebih baru / tab ditutup — basi, abaikan
      setOv(d); setErr('')
    } catch (e) {
      if (ovRid.current !== rid) return // kegagalan poll basi tak boleh menaikkan banner palsu
      setErr(normErr(e.message))
    }
  }, [])
  const loadProjects = useCallback(async () => {
    const rid = ++tabRid.current.projects
    try {
      const d = await api('projects')
      if (!guardTab('projects', rid)) return // respons LAMA — abaikan
      // normalisasi: gateway balas {} / null tak boleh membuat projects bukan
      // array (projects.map crash → seluruh drawer blank)
      setProjects(Array.isArray(d?.projects) ? d.projects : Array.isArray(d) ? d : []); setErr('')
    } catch (e) { if (!guardTab('projects', rid)) return; setErr(normErr(e.message)) }
  }, [])
  const loadTasks = useCallback(async (project) => {
    const rid = ++tabRid.current.tasks
    try {
      const q = project ? '?project=' + encodeURIComponent(project) : ''
      const d = await api('tasks' + q)
      if (!guardTab('tasks', rid)) return // respons LAMA (filter berganti) — abaikan
      setTasks(d.tasks || []); setErr('')
    } catch (e) { if (!guardTab('tasks', rid)) return; setErr(normErr(e.message)) }
  }, [])
  // Siklus 804 — nama proyek readabel di baris Tasks, paritas TaskBoard 797 /
  // TeamStats 800 / Dashboard 799: field task.project bisa id numerik ('6') —
  // resolver pakai daftar `projects` yang SUDAH dimuat ShConsole (tanpa fetch
  // tambahan, agar pola loader/rid guard tab tak berubah).
  const resolveProjectLabel = (raw) => {
    if (!raw) return null
    const s = String(raw).trim()
    if (!s) return null
    if (!/^\d+$/.test(s)) return s
    const hit = (Array.isArray(projects) ? projects : []).find(p => String(p?.id) === s)
    return hit?.name ? String(hit.name) : s
  }
  const loadAgents = useCallback(async () => {
    const rid = ++tabRid.current.agents
    try {
      const d = await api('agents')
      if (!guardTab('agents', rid)) return
      setAgents(Array.isArray(d) ? d : []); setErr('')
    } catch (e) { if (!guardTab('agents', rid)) return; setErr(normErr(e.message)) }
  }, [])
  const loadApprovals = useCallback(async () => {
    const rid = ++tabRid.current.approvals
    setApprovalsLoading(true)
    try {
      const d = await api('approvals')
      if (!guardTab('approvals', rid)) return
      setApprovals(d.approvals || []); setErr('')
    }
    catch (e) { if (!guardTab('approvals', rid)) return; setErr(normErr(e.message)) }
    finally { if (guardTab('approvals', rid)) setApprovalsLoading(false) }
  }, [])
  const decideApproval = async (aid, action) => {
    if (approvalInFlight.current) return // siklus 498: dobel klik cepat tak mengirim POST decide kedua
    approvalInFlight.current = true
    const rid = ++actRid.current.approval
    try {
      await api('approvals/' + aid + '/decide', { method: 'POST', body: { action } })
      if (!guardAct('approval', rid)) return // keputusan basi — refresh dgn daftar basi justru menampilkan item yg baru diputuskan
      await loadApprovals()
    }
    catch (e) { if (!guardAct('approval', rid)) return; setErr(normErr(e.message)) }
    finally { approvalInFlight.current = false }
  }

  // Loader Workspace (files/logs/git) — dideklarasikan SEBELUM effect loader
  // (dipakai di deps array; const = TDZ bila di bawah). openWsFile dipicu
  // klik manual, boleh di bawah.
  const loadWsFiles = useCallback(async (pid, path) => {
    const rid = ++wsRid.current.files
    try {
      const q = path ? '?path=' + encodeURIComponent(path) : ''
      const d = await api('projects/' + pid + '/files' + q)
      if (!guardWs('files', rid)) return // respons LAMA (ganti project/navigasi) — abaikan
      // normalisasi: entries non-array (gateway balas rusak) tak boleh crash
      // render (entries.map is not a function → drawer blank), kelas sama dgn
      // projects.map (siklus 128)
      setEntries(Array.isArray(d?.entries) ? d.entries : []); setWsPath(d?.path || ''); setErr('')
    } catch (e) { if (!guardWs('files', rid)) return; setErr(normErr(e.message)) }
  }, [])
  const loadWsLogs = useCallback(async (pid) => {
    const rid = ++wsRid.current.logs
    try {
      const d = await api('projects/' + pid + '/logs?lines=100')
      if (!guardWs('logs', rid)) return
      // Siklus 581: entri log dipaksa string di GERBANG data (bukan mentah ke
      // state) — objek/array bentuk sah API → '[object Object]' di join render
      // (paritas normalizeLiveLog 580). Entri tanpa string valid ditolak.
      const rawLogs = Array.isArray(d?.logs) ? d.logs : []
      const cleanLogs = rawLogs
        .map((l) => (typeof l === 'string' ? l : normalizeClipText(l)))
        .filter((l) => l !== '' && l !== '[object Object]')
      setLogs(cleanLogs); setErr('')
    } catch (e) { if (!guardWs('logs', rid)) return; setErr(normErr(e.message)) }
  }, [])
  const loadWsGit = useCallback(async (pid) => {
    const rid = ++wsRid.current.git
    try {
      const d = await api('projects/' + pid + '/git')
      if (!guardWs('git', rid)) return
      setGitInfo(d || null); setErr('')
    } catch (e) { if (!guardWs('git', rid)) return; setErr(normErr(e.message)) }
  }, [])
  const commitWs = async (pid) => {
    if (!gitMsg.trim()) { setErr('Pesan commit wajib'); setErrorField('gitMsg'); return }
    setErrorField(null)
    if (gitInFlight.current) return // siklus 498: dobel klik cepat tak mengirim POST commit kedua
    gitInFlight.current = true
    const rid = ++actRid.current.git
    try {
      await api('projects/' + pid + '/git/commit', { method: 'POST', body: { message: gitMsg.trim() } })
      if (!guardAct('git', rid)) return // commit basi — konteks ganti / aksi commit lain menyusul
      setGitMsg(''); setErrorField(null); await loadWsGit(pid); setErr('')
    } catch (e) { if (!guardAct('git', rid)) return; setErr(normErr(e.message)) }
    finally { gitInFlight.current = false }
  }
  const sbAction = async (pid, action) => {
    if (sbInFlight.current) return // siklus 498: dobel klik cepat tak mengirim POST sandbox kedua
    sbInFlight.current = true
    const rid = ++actRid.current.sb
    try {
      await api('projects/' + pid + '/sandbox/' + action, { method: 'POST', body: {} })
      if (!guardAct('sb', rid)) return // aksi sandbox basi — jangan refresh daftar dgn state basi
      await loadProjects(); setErr('')
    } catch (e) { if (!guardAct('sb', rid)) return; setErr(normErr(e.message)) }
    finally { sbInFlight.current = false }
  }
  const runPreset = async (pid, kind) => {
    const cmd = kind === 'py'
      ? 'cd /app && python3 -m pytest -q 2>&1'
      : 'cd /app && { if [ ! -f package.json ]; then echo "tidak ada package.json" >&2; exit 2; elif ! command -v npm >/dev/null 2>&1; then echo "runner npm tidak tersedia" >&2; exit 127; else npm test -- --run 2>&1; fi; }'
    const rid = ++actRid.current.term
    setTermOut('menjalankan ' + kind + '…')
    try {
      const d = await api('projects/' + pid + '/exec', { method: 'POST', body: { cmd } })
      if (!guardAct('term', rid)) return // exec LAMA tiba belakangan — tak menimpa output exec BARU
      setTermOut('Exit status: ' + (d.exit ?? 'unknown') + '\n' + normErr(d.stderr) + normErr(d.stdout))
    } catch (e) { if (!guardAct('term', rid)) return; setTermOut('ERROR: ' + normErr(e.message)) }
  }

  // Siklus 339: poll overview satu sumber via useVisibilityPoll — interval
  // 10 dtk ter-gerbang visibilityState + refresh SEGERA saat tab kembali
  // visible (pola 320), cleanup berpasangan. Hook di level komponen (Rules of
  // Hooks) dgn enabled=show && tab==='overview'; EventSource overview tetap
  // di effect tab (setup sekali per masuk tab, siklus 204).
  useVisibilityPoll(loadOverview, 10000, { enabled: show && tab === 'overview' })

  useEffect(() => {
    if (!show) return
    if (tab === 'overview') {
      // Tick awal data overview saat masuk tab kini di hook useVisibilityPoll
      // di atas (tick awal tak digerbang, paritas load mount lama).
      let es = null
      let esAlive = true // pesan EventSource yang disetel setelah cleanup tak menulis state
      setEsState('connecting') // masuk tab overview = handshake baru
      if (typeof EventSource !== 'undefined') {
        try {
          es = new EventSource('/wfs-api/events')
          // Liveness jujur (siklus 204): tanpa onopen/onerror, stream mati
          // (proxy/gateway down) membiarkan badge "● N log diterima realtime"
          // tampil selamanya + log stale tetap disajikan sbg "realtime" —
          // kelas sama dgn badge live palsu siklus 203.
          es.onopen = () => { if (esAlive) setEsState('open') }
          es.onerror = () => { if (esAlive) setEsState('error') } // EventSource auto-reconnect → onopen berikut memulihkan state
          es.onmessage = (ev) => {
            try {
              const j = JSON.parse(ev.data)
              // Siklus 580: anti-poisoning di gerbang data — pesan {type:'log'}
              // dipaksa bentuk aman SEBELUM masuk state (render tetap pakai
              // normalizeSecondary sbg defense in depth).
              if (j.type === 'log' && esAlive) {
                const sanitized = normalizeLiveLog(j.data)
                if (sanitized) setLiveLogs((p) => [sanitized, ...p].slice(0, 30))
              }
            } catch { /* abaikan */ }
          }
        } catch { /* EventSource tidak tersedia */ }
      } else { setEsState('error') }
      return () => {
        // Siklus 337 (pasca 338): interval+listener visibilitychange overview
        // kini di-cleanup oleh hook useVisibilityPoll (baris useVisibilityPoll
        // di atas tidak dipasang bila tab != 'overview', cleanup otomatis).
        // eslint-disable-next-line react-hooks/exhaustive-deps -- bump rid saat cleanup memang disengaja (guard async), bukan membaca snapshot ref
        ovRid.current++ // invalidate respons in-flight (tab/drawer ditutup)
        esAlive = false
        if (es) es.close()
      }
    }
    if (tab === 'projects') loadProjects()
    else if (tab === 'tasks') { loadTasks(tFilter); if (projects.length === 0) loadProjects() }
    else if (tab === 'agents') loadAgents()
    else if (tab === 'ws') {
      // muat/re-muat workspace saat masuk tab / ganti project (sumber tunggal —
      // selectWsProject TIDAK fetch sendiri: draf pertama memfetch di event
      // handler lalu cleanup effect (tab berubah pada klik yang sama)
      // membatalkan fetch itu → panel tak pernah terisi; tertangkap test)
      if (wsId && projects.length > 0) { loadWsFiles(wsId, ''); loadWsLogs(wsId); loadWsGit(wsId) }
      else if (projects.length === 0) loadProjects()
    }
    else if (tab === 'approvals') loadApprovals()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bump rid saat cleanup memang disengaja (guard async): ganti tab/filter/drawer membatalkan semua loader tab in-flight
    return () => { for (const k of Object.keys(tabRid.current)) tabRid.current[k]++ }
  }, [show, tab, loadOverview, loadProjects, loadTasks, loadAgents, projects.length, loadApprovals, tFilter, wsId, loadWsFiles, loadWsLogs, loadWsGit])

  // Guard konteks Workspace (siklus 129): tutup drawer / ganti tab = konteks
  // BARU — respons ws in-flight jadi basi (err 503 basi tak memunculkan banner
  // lintas tab). Deps HANYA [show, tab]: draf pertama menaruh bump di cleanup
  // effect loader (deps memuat projects.length) — perubahan daftar project
  // (state internal) ikut membatalkan fetch ws yang SAH; dan fetch yang
  // dimulai event handler pada klik ganti-tab yang sama ikut terbunuh.
  // Ganti project ditangani bump eksplisit di selectWsProject.
  useEffect(() => () => {
    for (const k of Object.keys(wsRid.current)) wsRid.current[k]++
    for (const k of Object.keys(actRid.current)) actRid.current[k]++
  }, [show, tab])

  const create = async () => {
    if (!name.trim() || !brief.trim()) {
      // Siklus 819: field penyebab diekspos ke input (paritas 812/813)
      setErrorField(!name.trim() ? 'projName' : 'projBrief')
      setErr('Nama dan brief wajib diisi'); return
    }
    if (projectInFlight.current) return // siklus 491: dobel klik/Enter pada form sama tak mengirim POST projects kedua
    projectInFlight.current = true
    setBusy(true); setErr(''); setErrorField(null)
    const rid = ++actRid.current.create
    try {
      await api('projects', { method: 'POST', body: { name: name.trim(), brief: brief.trim() } })
      if (!guardAct('create', rid)) return // create LAMA telat — form BARU milik user, jangan dihapus
      setName(''); setBrief(''); await loadProjects(); setTab('projects')
    } catch (e) { if (!guardAct('create', rid)) return; setErr(normErr(e.message)) } finally {
      if (actRid.current.create === rid) projectInFlight.current = false // hanya milik sendiri — create baru yang menang tetap terkunci
      setBusy(false)
    }
  }

  const createTask = async () => {
    if (!tTitle.trim()) { setErrorField('taskTitle'); setErr('Judul task wajib diisi'); return }
    if (taskInFlight.current) return // siklus 490: dobel klik/Enter pada form sama tak mengirim POST tasks kedua
    taskInFlight.current = true
    setBusy(true); setErr(''); setErrorField(null)
    const rid = ++actRid.current.task
    try {
      await api('tasks', { method: 'POST', body: { title: tTitle.trim(), role: tRole, prompt: tPrompt.trim() } })
      if (!guardAct('task', rid)) return // create LAMA telat — input task BARU tak dihapus
      setTTitle(''); setTPrompt(''); await loadTasks()
    } catch (e) { if (!guardAct('task', rid)) return; setErr(normErr(e.message)) } finally {
      if (actRid.current.task === rid) taskInFlight.current = false // hanya milik sendiri — create baru yang menang tetap terkunci
      setBusy(false)
    }
  }

  const runTask = async (tid) => {
    if (runInFlight.current.has(tid)) return // POST run BERBAYAR — dobel klik/Enter pada task sama tak mengirim POST kedua
    runInFlight.current = new Set(runInFlight.current).add(tid)
    setErr('')
    const rid = ++actRid.current.run
    setRunningTask(prev => new Set(prev).add(tid)) // anti dobel-klik: tombol task ini disabled selama POST menggantung
    try {
      await api('tasks/' + tid + '/run', { method: 'POST', body: {} })
      if (!guardAct('run', rid)) return // run LAMA telat — refresh milik run BARU yang menang
      await loadTasks(tFilter)
    } catch (e) { if (!guardAct('run', rid)) return; setErr(normErr(e.message)) } finally {
      runInFlight.current = new Set(runInFlight.current); runInFlight.current.delete(tid)
      setRunningTask(prev => { const n = new Set(prev); n.delete(tid); return n }) // bersihkan hanya milik sendiri (run task lain mungkin in-flight)
    }
  }
  const runAllPending = async (confirmedScope = null) => {
    if (bulkInFlight.current) return
    const project = tFilter || null
    const selected = projects.find((p) => String(p.id) === project)
    const scope = normalizeClipText(confirmedScope || (project ? `${normalizeClipText(selected?.name) || 'Project'} (#${normalizeClipText(project)})` : 'SEMUA PROJECT'))
    if (!confirmedScope) { setBulkConfirm(scope); return } // siklus 413: konfirmasi via ConfirmModal aksesibel (dialog bawaan browser dihapus)
    bulkInFlight.current = true
    setBulkBusy(true)
    setErr('')
    const rid = ++actRid.current.bulk
    try {
      await api('tasks/resume_all', { method: 'POST', body: { project } })
      if (!guardAct('bulk', rid)) return // resume LAMA telat — refresh milik resume BARU yang menang
      await loadTasks(project)
    } catch (e) { if (!guardAct('bulk', rid)) return; setErr(normErr(e.message)) } finally { bulkInFlight.current = false; setBulkBusy(false) }
  }

  const openWsFile = async (pid, path) => {
    const rid = ++wsRid.current.file
    try {
      const d = await api('projects/' + pid + '/file?path=' + encodeURIComponent(path))
      if (!guardWs('file', rid)) return // file LAMA tiba belakangan — tak menimpa file yang baru dibuka
      // Siklus 581: content bentuk sah non-string API dipaksa string di gerbang
      setFileView({ name: path, content: normalizeClipText(d?.content ?? '') }); setErr('')
    } catch (e) { if (!guardWs('file', rid)) return; setErr(normErr(e.message)) }
  }
  const runTerm = async (pid) => {
    if (!termCmd.trim()) return
    const rid = ++actRid.current.term
    setTermOut('menjalankan…')
    try {
      const d = await api('projects/' + pid + '/exec', { method: 'POST', body: { cmd: termCmd } })
      if (!guardAct('term', rid)) return // exec LAMA tiba belakangan — tak menimpa output exec BARU
      setTermOut('Exit status: ' + (d.exit ?? 'unknown') + '\n' + normErr(d.stderr) + normErr(d.stdout))
    } catch (e) { if (!guardAct('term', rid)) return; setTermOut('ERROR: ' + normErr(e.message)) }
  }
  const selectWsProject = (pid) => {
    // ganti project: semua respons in-flight milik project LAMA jadi basi —
    // termasuk aksi POST (exec terminal/commit/sandbox) yang menggantung;
    // fetch 3 panel dimicukan effect loader (deps wsId) — sumber tunggal.
    for (const k of Object.keys(wsRid.current)) wsRid.current[k]++
    for (const k of Object.keys(actRid.current)) actRid.current[k]++
    setWsId(pid); setFileView(null); setTermOut(''); setGitInfo(null); setLogs([]); setGitMsg('')
  }

  // a11y: Esc menutup, fokus pindah ke dalam drawer, Tab terkunci di dalamnya
  // (pola sama dengan dialog lain memakai useDialogA11y).
  useDialogA11y({ open: show, onClose, ref: drawerRef })
  // Siklus 326: daftar di flag modal TERPUSAT (pola TaskBoard/WfsPanel/CsWidget/
  // Dashboard/…) — sebelumnya konsol terbuka TIDAK menaikkan anyModalOpen() &
  // tidak ada di rumus modalOpen App (konsol di-mount App lewat state
  // showConsoleS) → shortcut global (T/E/P/L/M/N/…) & orbit panah scene tetap
  // jalan "menembus" overlay: membuka/mengubah panel yang tersembunyi di balik
  // konsol, dan scene tetap merespons keyboard yang seharusnya milik modal.
  useModalFlag(show)

  if (!show) return null

  return (
    <div style={STYLE.overlay} role="presentation" onClick={onClose}>
      <div ref={drawerRef} style={STYLE.drawer} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Konsol Software House" aria-describedby={err ? 'sc-err' : undefined}>
        <div style={STYLE.head}>
          <h2 style={STYLE.title}>WFS PROJECT · Konsol</h2>
          <button type="button" className="ibtn" onClick={onClose} aria-label="Tutup konsol" title="Tutup">✕</button>
        </div>
        <div style={STYLE.tabbar} role="toolbar" aria-label="Navigasi tab konsol">
          {[['overview', 'Overview'], ['projects', 'Projects'], ['tasks', 'Tasks'], ['agents', 'Agents'], ['ws', 'Workspace'], ['approvals', 'Approvals'], ['new', 'Project Baru']].map(([k, label]) => (
            <button type="button" key={k} aria-label={'Tab ' + label} aria-pressed={tab === k} style={{ ...STYLE.tab, ...(tab === k ? STYLE.tabActive : {}) }} onClick={() => setTab(k)}>{label}</button>
          ))}
        </div>
        <div style={STYLE.body}>
          {err && <div id="sc-err" style={STYLE.err} role="alert"><span aria-hidden="true">⚠ </span>{err}</div>}
          {tab === 'overview' && <Overview ov={ov} liveLogs={liveLogs} esState={esState} />}
          {tab === 'projects' && <Projects projects={projects} onRefresh={loadProjects} onOpenWorkspace={(pid) => { setTab('ws'); selectWsProject(pid) }} />}
          {tab === 'tasks' && (
            <div>
              <div style={STYLE.card}>
                <div style={{ fontWeight: 700, marginBottom: 10 }}>Task baru</div>
                <input style={STYLE.input} placeholder="Judul task (mis. Buat komponen Login)" aria-label="Judul task" aria-invalid={errorField === 'taskTitle' ? 'true' : undefined} aria-describedby={errorField === 'taskTitle' ? 'sc-err' : undefined} value={tTitle} onChange={(e) => setTTitle(e.target.value)} />
                <select style={STYLE.select} aria-label="Role" value={tRole} onChange={(e) => setTRole(e.target.value)}>
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <textarea style={{ ...STYLE.input, minHeight: 70, resize: 'vertical' }} placeholder="Prompt / instruksi detail (opsional)…" aria-label="Prompt task" value={tPrompt} onChange={(e) => setTPrompt(e.target.value)} />
                <button type="button" style={STYLE.btn} onClick={createTask} disabled={busy}>{busy ? 'Menyimpan…' : 'Tambah task'}</button>
              </div>
              <div style={STYLE.card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontWeight: 700 }}>Daftar task ({tasks.length})</div>
                  <button type="button" style={STYLE.btnGhost} onClick={(e) => { e?.stopPropagation?.(); runAllPending() }} disabled={bulkBusy} aria-busy={bulkBusy} title="Jalankan semua task pending/review/failed"><span aria-hidden="true">▶ </span>Jalankan Semua Pending</button>
                </div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <select style={STYLE.select} aria-label="Filter project" disabled={bulkBusy} value={tFilter} onChange={(e) => setTFilter(e.target.value)}>
                    <option value="">Semua project</option>
                    {projects.map((p) => <option key={`p-${normalizeClipText(p.id)}`} value={p.id}>{normalizeClipText(p.name || p.title)}</option>)}
                  </select>
                </div>
                {tasks.length === 0 && <div role="status" style={{ color: MUTED_TEXT, fontSize: 13 }}>Belum ada task.</div>}
                {tasks.map((t) => (
                  <div key={`t-${normalizeClipText(t.id)}`} style={STYLE.row}>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: BRIGHT_TEXT }}>#{normalizeClipText(t.id)} {normalizeClipText(t.title)}</div>
                      <div style={{ fontSize: 12, color: MUTED_TEXT }}>role: {normalizeSecondary(t.role) || '—'} · agent: {normalizeSecondary(t.agent_id) || '—'} · dibuat {formatTaskDate(t)}{(() => { const up = formatTaskUpdated(t); return up && up !== formatTaskDate(t) ? ` · diperbarui ${up}` : ''; })()}</div>
                      {resolveProjectLabel(t.project) && (
                        <div style={{ marginTop: 2 }}>
                          <span className="kanban-project-badge" title={`Proyek: ${resolveProjectLabel(t.project)}`}>{resolveProjectLabel(t.project)}</span>
                        </div>
                      )}
                    </div>
                    <span style={STYLE.tag}>{taskStatusLabel(normalizeTaskStatus(t.status)) || normalizeSecondary(t.status)}</span>
                    {/* siklus 589: satu perbandingan ternormalisasi (paritas 586-588); label 605 delegasi 373 */}
                    {(() => { const st = normalizeTaskStatus(t.status); return (st === 'pending' || st === 'failed' || st === 'review') && (
                      <button type="button" style={STYLE.btnGhost} onClick={() => runTask(t.id)} disabled={runningTask.has(t.id)} aria-busy={runningTask.has(t.id)} title={runningTask.has(t.id) ? 'Mengirim ke agent…' : 'Jalankan task ini'}>{runningTask.has(t.id) ? 'Menjalankan…' : 'Jalankan'}</button>
                    ); })()}
                  </div>
                ))}
              </div>
            </div>
          )}
          {tab === 'agents' && (
            <div>
              <div style={STYLE.card}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>Agents ({agents.length})</div>
                {agents.length === 0 && <div role="status" style={{ color: MUTED_TEXT, fontSize: 13 }}>Belum ada data agent.</div>}
                {agents.map((a) => (
                  <div key={`a-${normalizeClipText(a.id)}`} style={STYLE.row}>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: BRIGHT_TEXT }}>{normalizeClipText(a.name || a.id)}</div>
                      <div style={{ fontSize: 12, color: MUTED_TEXT }}>{normalizeSecondary(a.role)} · Lantai {normalizeSecondary(a.floor)} · {normalizeSecondary(a.model) || '—'}</div>
                    </div>
                    <span style={{ ...STYLE.tag, color: isSandboxUp(a.status) ? TASK_STATUS_COLORS.done : TASK_STATUS_COLORS.failed, borderColor: isSandboxUp(a.status) ? TASK_STATUS_COLORS.done : TASK_STATUS_COLORS.failed }}>{isSandboxUp(a.status) ? '● Up' : '○ Down'} {normalizeSecondary(String(a.status || '').match(/Up|Down/i) ? '' : a.status)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {tab === 'ws' && (
            <div>
              <select style={STYLE.select} aria-label="Pilih project" value={wsId || ''} onChange={(e) => selectWsProject(e.target.value)}>
                <option value="">— pilih project —</option>
                {projects.map((p) => <option key={`p-${normalizeClipText(p.id)}`} value={p.id}>{normalizeClipText(p.name || p.title)}</option>)}
              </select>
              {!wsId && <div style={{ color: MUTED_TEXT }}>Pilih project untuk melihat workspace.</div>}
              {wsId && (
                <div>
                  <div style={STYLE.card}>
                    <div style={{ fontWeight: 700, marginBottom: 8 }}><span aria-hidden="true">📁 </span>File · {wsPath || '/'}</div>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                      <button type="button" style={STYLE.btnGhost} onClick={() => loadWsFiles(wsId, '')} aria-label="Refresh">Refresh</button>
                      {wsPath && <button type="button" style={STYLE.btnGhost} onClick={() => loadWsFiles(wsId, normalizeClipText(wsPath).split('/').slice(0, -1).join('/'))} aria-label="Naik satu folder"><span aria-hidden="true">⬆ </span>Naik</button>}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                      <button type="button" style={STYLE.btnGhost} onClick={() => sbAction(wsId, 'restart')} aria-label={`Restart workspace ${normalizeClipText(wsId)}`}><span aria-hidden="true">⟳ </span>Restart</button>
                      <button type="button" style={STYLE.btnGhost} onClick={() => sbAction(wsId, 'stop')} aria-label={`Stop workspace ${normalizeClipText(wsId)}`}><span aria-hidden="true">⏹ </span>Stop</button>
                      <button type="button" style={STYLE.btnGhost} onClick={() => sbAction(wsId, 'start')} aria-label={`Start workspace ${normalizeClipText(wsId)}`}><span aria-hidden="true">▶ </span>Start</button>
                    </div>
                    {entries.map((en) => {
                      // Siklus 528: en bentuk sah non-objek dari gateway dilewati —
                      // akses properti .type/.name pada string/angka → undefined aman,
                      // objek tanpa name (null) difilter agar baris kosong tak dirender.
                      if (typeof en !== 'object' || en === null || !en.name) return null;
                      const nm = normalizeClipText(en.name);
                      // Siklus 565: jalur path openEntry ikut ternormalisasi — en.name
                      // objek bentuk sah (localStorage/API) → path '[object Object]'.
                      const isDir = en.type === 'dir'
                      const openEntry = () => (isDir ? loadWsFiles : openWsFile)(wsId, (wsPath ? wsPath + '/' : '') + nm)
                      return (
                        <div key={nm} style={{ ...STYLE.row, cursor: 'pointer' }}
                          role="button" tabIndex={0}
                          aria-label={`${en.type === 'dir' ? 'Folder' : 'File'}: ${nm}`}
                          onClick={openEntry}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEntry(); }
                          }}>
                          <span>{en.type === 'dir' ? <span aria-hidden="true">📁 </span> : <span aria-hidden="true">📄 </span>}{nm}</span>
                          {en.size != null && <span style={STYLE.tag}>{normalizeClipText(en.size)}{' '}B</span>}
                        </div>
                      );
                    })}
                    {entries.length === 0 && <div style={{ color: MUTED_TEXT, fontSize: 13 }}>(folder kosong)</div>}
                    {fileView && (
                      <pre role="region" aria-label={`Isi file ${normalizeClipText(fileView.name)}`}
                        style={{ ...STYLE.pre, maxHeight: 220, fontSize: 12, marginTop: 8 }}
                        onClick={(e) => e.stopPropagation()}>{normalizeClipText(fileView.content)}</pre>
                    )}
                  </div>
                  <div style={STYLE.card}>
                    <div style={{ fontWeight: 700, marginBottom: 8 }}><span aria-hidden="true">🪵</span> Container Logs</div>
                    <button type="button" style={STYLE.btnGhost} onClick={() => loadWsLogs(wsId)}>Muat ulang</button>
                    <pre role="region" aria-label="Container logs" style={{ ...STYLE.pre, maxHeight: 180, fontSize: 11 }}>
                      {logs.length ? logs.join('\n') : '(log kosong)'}</pre>
                  </div>
                  <div style={STYLE.card}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <div style={{ fontWeight: 700 }}><span aria-hidden="true">🌿</span> Git</div>
                      <button type="button" style={STYLE.btnGhost} onClick={() => loadWsGit(wsId)}>Status</button>
                    </div>
                    {gitInfo && (gitInfo.repo
                      ? <div>
                          <div style={{ fontSize: 12, color: MUTED_TEXT, marginBottom: 6 }}>branch: {gitInfo.branch || '—'}</div>
                          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                            <input style={{ ...STYLE.input, marginBottom: 0, flex: 1 }} placeholder="pesan commit…" aria-label="Pesan commit"
                              aria-invalid={errorField === 'gitMsg' ? 'true' : undefined}
                              aria-describedby={errorField === 'gitMsg' ? 'sc-err' : undefined}
                              value={gitMsg} onChange={(e) => setGitMsg(e.target.value)}
                              onKeyDown={(e) => { if (e.key === 'Enter') commitWs(wsId) }} />
                            <button type="button" style={STYLE.btn} onClick={() => commitWs(wsId)}>Commit</button>
                          </div>
                          <pre role="region" aria-label="Status git" style={{ ...STYLE.pre, maxHeight: 160, fontSize: 11 }}>{gitInfo.status || '(bersih)'}</pre>
                          <pre role="region" aria-label="Log commit" style={{ ...STYLE.pre, maxHeight: 160, fontSize: 11 }}>{gitInfo.log}</pre>
                        </div>
                      : <div>
                          <div style={{ color: MUTED_TEXT, fontSize: 13, marginBottom: 8 }}>Workspace belum di-inisialisasi git — commit pertama akan init otomatis.</div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <input style={{ ...STYLE.input, marginBottom: 0, flex: 1 }} placeholder="pesan commit…" aria-label="Pesan commit"
                              aria-invalid={errorField === 'gitMsg' ? 'true' : undefined}
                              aria-describedby={errorField === 'gitMsg' ? 'sc-err' : undefined}
                              value={gitMsg} onChange={(e) => setGitMsg(e.target.value)}
                              onKeyDown={(e) => { if (e.key === 'Enter') commitWs(wsId) }} />
                            <button type="button" style={STYLE.btn} onClick={() => commitWs(wsId)}>Init + Commit</button>
                          </div>
                        </div>)}
                  </div>
                  <div style={STYLE.card}>
                    <div style={{ fontWeight: 700, marginBottom: 8 }}><span aria-hidden="true">💻 </span>Terminal (di dalam container)</div>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                      <button type="button" style={STYLE.btnGhost} onClick={() => runPreset(wsId, 'py')} title="Jalankan test Python di container" aria-label="Test Python di container"><span aria-hidden="true">▶ </span>Test Python</button>
                      <button type="button" style={STYLE.btnGhost} onClick={() => runPreset(wsId, 'node')} title="Jalankan test Node di container" aria-label="Test Node di container"><span aria-hidden="true">▶ </span>Test Node</button>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input style={{ ...STYLE.input, marginBottom: 0, flex: 1 }} placeholder="mis. ls / python3 test_app.py" aria-label="Command"
                        value={termCmd} onChange={(e) => setTermCmd(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') runTerm(wsId) }} />
                      <button type="button" style={STYLE.btn} onClick={() => runTerm(wsId)}>Jalankan</button>
                    </div>
                    <pre style={{ ...STYLE.pre, maxHeight: 200, fontSize: 11, marginTop: 8 }} role="status" aria-label="Output terminal">
                      {termOut || '(belum ada output)'}</pre>
                  </div>
                </div>
              )}
            </div>
          )}
          {tab === 'approvals' && (
            <div>
              <div style={STYLE.card} aria-busy={approvalsLoading ? 'true' : undefined}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontWeight: 700 }}>Menunggu persetujuan ({approvals.length})</div>
                  <button type="button" style={STYLE.btnGhost} onClick={loadApprovals} disabled={approvalsLoading} aria-busy={approvalsLoading}>
                    {approvalsLoading ? 'Memuat…' : 'Refresh'}
                  </button>
                </div>
                {approvalsLoading && <div role="status" style={{ color: MUTED_TEXT, fontSize: 13 }}>Memuat approval…</div>}
                {!approvalsLoading && approvals.length === 0 && <div role="status" style={{ color: MUTED_TEXT, fontSize: 13 }}>Tidak ada approval pending.</div>}
                {approvals.map((a) => (
                  <div key={`a-${normalizeClipText(a.id)}`} style={{ ...STYLE.row, alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: BRIGHT_TEXT }}>[{normalizeSecondary(a.action_type)}] project #{normalizeSecondary(a.project_id) || '-'}</div>
                      <div style={{ fontSize: 12, color: MUTED_TEXT }}>{normalizeSecondary(a.description)}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" style={STYLE.btn} onClick={() => decideApproval(a.id, 'approve')}>Setujui</button>
                      <button type="button" style={{ ...STYLE.btn, background: REJECT_BG }} onClick={() => decideApproval(a.id, 'reject')}>Tolak</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {tab === 'new' && (
            <div>
              <input style={STYLE.input} placeholder="Nama project (mis. Landing Page Agen)" aria-label="Nama project" aria-invalid={errorField === 'projName' ? 'true' : undefined} aria-describedby={errorField === 'projName' ? 'sc-err' : undefined} value={name} onChange={(e) => setName(e.target.value)} />
              <textarea style={{ ...STYLE.input, minHeight: 90, resize: 'vertical' }} placeholder="Brief / deskripsi project…" aria-label="Brief" aria-invalid={errorField === 'projBrief' ? 'true' : undefined} aria-describedby={errorField === 'projBrief' ? 'sc-err' : undefined} value={brief} onChange={(e) => setBrief(e.target.value)} />
              <button type="button" style={STYLE.btn} onClick={create} disabled={busy}>{busy ? 'Membuat + menjalankan container…' : 'Buat project & jalankan container'}</button>
            </div>
          )}
        </div>
      </div>
      <ConfirmModal
        show={!!bulkConfirm}
        title="Jalankan semua task?"
        danger
        confirmLabel="Ya, jalankan semua"
        onCancel={() => setBulkConfirm(null)}
        onConfirm={() => { const scope = bulkConfirm; setBulkConfirm(null); runAllPending(scope) }}
        text={bulkConfirm ? `Jalankan semua task di ${bulkConfirm} dengan status pending, review, failed? Task dapat memulai agent dan memakai resource.` : ''}
      />
    </div>
  )
}

// Siklus 580: bentuk aman satu pesan log realtime (EventSource). Server
// {id, message, level, source} — field non-string bentuk sah API dipaksa
// string (paritas normalizeSecondary), entri tanpa message string valid
// ditolak (null) agar tak pernah masuk state/render.
function normalizeLiveLog(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null
  const message = typeof d.message === 'string' ? d.message : normalizeSecondary(d.message)
  if (!message) return null
  return {
    id: d.id,
    message,
    level: normalizeSecondary(d.level),
    source: normalizeSecondary(d.source),
  }
}

function Overview({ ov, liveLogs, esState }) {
  if (!ov) return <p style={{ color: MUTED_TEXT }}>Memuat statistik…</p>
  const live = (liveLogs && liveLogs.length) || 0
  // Siklus 204 — liveness SSE jujur: badge "realtime" HANYA saat stream
  // benar-benar terbuka (onopen). error = stream mati/putus (log stale),
  // connecting = handshake belum selesai. Log stale tetap tampil tapi dgn
  // label jujur, bukan klaim "realtime" palsu.
  const streamOpen = esState === 'open'
  const streamMeta = streamOpen ? 'realtime'
    : esState === 'error' ? 'terputus — menampilkan log terakhir'
    : 'menyambungkan…'
  // Siklus 527: nilai stat dinormalisasi (normalizeClipText) — field API bentuk
  // sah non-string/objek tak lagi jatuh sebagai React child mentah.
  // Siklus 596: hitungan "Subtask jalan" delegasi backend: jumlah entri
  // task_by_status yang ternormalisasi = 'running' (sinonim sah API
  // 'in_progress'/'active'/'working' ikut terhitung — paritas 586-595).
  // Siklus 614: task_by_status digabung per status kanonik — backend bisa
  // mengirim kunci campur ('done' & 'completed' & 'Done'); tanpa merge,
  // kartu "Task per status" menampilkan beberapa baris berlabel sama.
  const mergedTaskByStatus = (() => {
    const by = typeof ov.task_by_status === 'object' && ov.task_by_status !== null && !Array.isArray(ov.task_by_status) ? ov.task_by_status : {}
    const acc = new Map()
    Object.entries(by).forEach(([k, v]) => {
      const q = Number(v)
      if (!Number.isFinite(q)) return
      const key = normalizeTaskStatus(k) || k
      acc.set(key, (acc.get(key) || 0) + q)
    })
    return [...acc.entries()]
  })()
  // Siklus 615: agent_by_status juga digabung per status kanonik (paritas 614)
  const mergedAgentByStatus = (() => {
    const by = typeof ov.agent_by_status === 'object' && ov.agent_by_status !== null && !Array.isArray(ov.agent_by_status) ? ov.agent_by_status : {}
    const acc = new Map()
    Object.entries(by).forEach(([k, v]) => {
      const q = Number(v)
      if (!Number.isFinite(q)) return
      const key = normalizeAgentStatus(k) || k
      acc.set(key, (acc.get(key) || 0) + q)
    })
    return [...acc.entries()]
  })()
  const runningSubtasks = (() => {
    const by = typeof ov.task_by_status === 'object' && ov.task_by_status !== null && !Array.isArray(ov.task_by_status) ? ov.task_by_status : {}
    let n = 0
    Object.entries(by).forEach(([k, v]) => {
      const q = Number(v)
      if (Number.isFinite(q) && normalizeTaskStatus(k) === 'running') n += q
    })
    return n
  })()
  const stats = [
    ['Projects', normalizeClipText(ov.projects)], ['Task total', normalizeClipText(ov.tasks)],
    ['Agent total', normalizeClipText(ov.agents)], ['Subtask jalan', normalizeClipText(runningSubtasks)], ['Log event', normalizeClipText(ov.total_logs)],
  ]
  return (
    <div>
      <div style={{ ...STYLE.card, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {stats.map(([k, v]) => (
          <div key={k} style={STYLE.stat}>
            <span style={STYLE.k}>{k}</span><span style={STYLE.v}>{v}</span>
          </div>
        ))}
      </div>
      <div style={STYLE.card}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Task per status</div>
        {mergedTaskByStatus.length === 0 && <div role="status" style={{ color: MUTED_TEXT, fontSize: 13 }}>Belum ada task.</div>}
        {mergedTaskByStatus.map(([k, v]) => (
          // Siklus 614: kunci digabung per status kanonik — sinonim sah API
          // ('done'+'completed') tidak lagi tampil sbg 2 baris berlabel sama.
          <div key={k} style={STYLE.row}><span style={STYLE.k}>{taskStatusLabel(k) || k}</span><span style={STYLE.tag}>{normalizeClipText(v)}</span></div>
        ))}
      </div>
      <div style={STYLE.card}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Agents per status</div>
        {mergedAgentByStatus.map(([k, v]) => (
          // Siklus 615: kunci digabung per status kanonik (paritas 614) — sinonim
          // 'busy'+'working' tidak lagi tampil sbg 2 baris berlabel sama.
          <div key={k} style={STYLE.row}><span style={STYLE.k}>{agentOverviewStatusLabel(k)}</span><span style={STYLE.tag}>{normalizeClipText(v)}</span></div>
        ))}
      </div>
      <div style={STYLE.card}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Log terbaru <span style={{ color: FAINT_META, fontWeight: 400, fontSize: 11 }}>({streamMeta})</span></div>
        <div role="log" aria-live="polite" aria-label="Log realtime">
          {/* bukti stream hidup: titik hijau + hitung frame log diterima SSE
              (siklus 154) — hanya saat stream TERBUKA & mengirim, bukan angka
              DB; siklus 204: state koneksi stream ikut ditampilkan jujur */}
          {streamOpen && live > 0 && (
            <div style={{ fontSize: 11, color: FAINT_META, marginBottom: 6 }} data-testid="live-log-badge">
              <span aria-hidden="true" style={{ color: STATUS_HEX.work, marginRight: 4 }}>●</span>
              <span className="sr-only">Log realtime aktif: </span>
              {normalizeClipText(live)} log diterima realtime
            </div>
          )}
          {esState === 'error' && (
            <div style={{ fontSize: 11, color: STALE_TEXT, marginBottom: 6 }} data-testid="live-log-stale" role="status">
              <span aria-hidden="true">⚠ </span>Stream log terputus — daftar di bawah adalah log terakhir, bukan realtime.
            </div>
          )}
          {(liveLogs && liveLogs.length) ? null : (ov.recent_logs || []).length === 0 && <div role="status" style={{ color: MUTED_TEXT, fontSize: 13 }}>Belum ada log.</div>}
          {/* siklus 778: liveLogs dibatasi 30 entri (setLiveLogs slice(0,30)) —
              saat batas tercapai, log lebih lama hilang diam-diam; beri notice */}
          {liveLogs && liveLogs.length >= 30 && (
            <div style={{ fontSize: 11, color: FAINT_META, marginBottom: 6 }} data-testid="live-log-cap" role="note">
              Menampilkan 30 log terbaru dari sesi ini — log lebih lama tidak disimpan di klien.
            </div>
          )}
          {(liveLogs && liveLogs.length ? liveLogs : (ov.recent_logs || [])).map((l) => (
            <div key={`lg-${normalizeClipText(l.id)}`} style={STYLE.logLine}><b>{normalizeSecondary(l.level) || 'INFO'}</b> · {normalizeSecondary(l.message)} <span style={{ color: FAINT_META }}>({normalizeSecondary(l.source) || 'system'})</span></div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Projects({ projects, onRefresh, onOpenWorkspace }) {
  if (!projects) return <p style={{ color: MUTED_TEXT }}>Memuat daftar project…</p>
  if (projects.length === 0) {
    return <div style={STYLE.card}><div role="status" style={{ color: MUTED_TEXT }}>Belum ada project. Buat lewat tab "Project Baru".</div></div>
  }
  return (
    <div>
      {projects.map((p) => (
        <div key={`p-${normalizeClipText(p.id)}`} style={STYLE.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <b>{normalizeClipText(p.name || p.title)}</b>
            <span style={STYLE.tag}>{taskStatusLabel(normalizeTaskStatus(p.status)) || normalizeSecondary(p.status) || '—'}</span>
          </div>
          <div style={{ fontSize: 12, color: MUTED_TEXT, margin: '6px 0' }}>{normalizeSecondary(p.description)}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" style={STYLE.btnGhost} onClick={() => onOpenWorkspace?.(p.id)} title="Buka workspace project ini">Workspace</button>
            {(p.preview_url || p.direct_url) && (
              // Siklus 577: URL API divalidasi isSafeHttpUrl — skema javascript:/data:
              // diblokir, non-string tidak dibuka (tidak ada tombol mati yang eksekusi).
              <button type="button" style={STYLE.btn} onClick={() => {
                const u = p.preview_url || p.direct_url;
                if (isSafeHttpUrl(u)) window.open(u, '_blank', 'noopener,noreferrer');
              }}>Buka Preview <span aria-hidden="true">↗</span></button>
            )}
            <button type="button" style={{ ...STYLE.btn, background: TAB_BG }} onClick={onRefresh}>Refresh</button>
          </div>
        </div>
      ))}
    </div>
  )
}
