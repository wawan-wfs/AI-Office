import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { api } from '../lib/api'
import { normalizeClipText, normalizeClipText as normPresetLabel, normalizeClipText as normErr } from '../lib/clip'
import { pollStateEqual } from '../scene/parts/agent_status.js'
import { normalizeSecondary } from '../lib/normalize_secondary.js' // siklus 579: satu sumber (eks duplikat lokal)
import { useModalFlag } from '../lib/modal'
import { useDialogA11y, useEscapeClose, useVisibilityPoll, useWindowEvent } from '../lib/dialogA11y'
import { setupCardDragData, formatDragDropNotification } from '../lib/kanban_drag'
import { sfx, playDropFor } from '../lib/sfx'
// normalizeTaskStatus sudah diekspor dari import kanban_spec di atas (baris 30-an)
import { calcSearchStats, getSearchMatchSegments, getKanbanColumnSearchEmptyState } from '../lib/kanban_search'
import { exportTasks } from '../lib/kanban_export'
import {
  DATE_RANGE_PRESETS,
  computeDateRangeStats,
  formatTaskDate,
  formatDateRangeSummary,
  parseTaskTimestamp,
  normalizeCustomDateRange,
  formatCustomDateRange,
} from '../lib/kanban_date'
import { IconBoard, IconClose, IconPlay, IconRotate, IconList, IconKanban, IconSearch, IconDownload, IconCalendar } from './Icons'
import {
  KANBAN_COLUMNS,
  getTaskRoleLabel,
  getTaskCardBadges,
  groupTasksByKanbanColumn,
  computeSprintMetrics,
  extractTaskDivisions,
  filterTasks,
  computeColumnDistribution,
  getTaskPriorityInfo,
  computePriorityBreakdown,
  SORT_OPTIONS,
  TASKBOARD_PREFS_STORAGE_KEY,
  loadTaskBoardPrefs,
  saveTaskBoardPrefs,
  canMoveTaskToColumn,
  moveTaskToColumn,
  getKanbanColumnKey,
  computeTagCloud,
  normalizeTagList,
  TAG_PRESETS,
  PRESET_ICONS,
  TAG_PALETTE,
  loadCustomPresets,
  saveCustomPresets,
  createCustomPreset,
  deleteCustomPreset,
  getAllPresets,
  getTagPreset,
  isPresetActive,
  computePresetStats,
  toggleTagInFilter,
  formatTagFilterSummary,
  DIVISION_PRESET_ICONS,
  normalizeDivisionList,
  loadCustomDivPresets,
  saveCustomDivPresets,
  createCustomDivPreset,
  deleteCustomDivPreset,
  getAllDivisionPresets,
  getDivisionPreset,
  isDivisionPresetActive,
  computeDivisionPresetStats,
  cycleDivisionPreset,
  toggleDivisionInFilter,
  formatDivisionFilterSummary,
  normalizeTaskStatus,
} from '../scene/parts/kanban_spec'
import { TEAMS, findTeamByRole, findTeamByAgent } from '../scene/parts/team_spec'
import { taskStatusColor, taskStatusLabel, TASK_STATUS_COLORS } from '../lib/task_status_colors'
import { SKY_DIVISION, NOTE_TEXT, CHIP_TEXT, UNKNOWN_STROKE } from '../lib/ui_palette'
// Siklus 512 — field sekunder non-string (bentuk sah API: agent_id/role/status/
// prompt/result numerik-atau-objek) dinormalisasi sebelum masuk React child /
// atribut — objek tidak crash papan dan tidak tampil "[object Object]".
// Siklus 579: delegasi satu sumber normalize_secondary.js.

// ST delegasi ke satu sumber warna/label status (siklus 373).
// Siklus 590 — lookup dipanggil dengan status ternormalisasi (normalizeTaskStatus):
// sinonim sah API ('Done'/'in_progress'/'error'/'Queued') dulu jatuh ke fallback
// normalizeSecondary mentah (warna/label hilang padahal bentuk sah).
const stLookup = (status) => {
  const st = normalizeTaskStatus(status)
  return [taskStatusLabel(st), taskStatusColor(st)]
}
// Siklus 771: tambah filter 'review' — kartu review sudah tampil di kanban/
// TeamStats/WfsPanel/Ticker/Dashboard, tapi chip filter status papan tidak
// menyediakannya (task review tak bisa difilter cepat).
const FILTERS = [['all', 'Semua'], ['pending', taskStatusLabel('pending')], ['running', taskStatusLabel('running')], ['review', taskStatusLabel('review')], ['done', taskStatusLabel('done')], ['failed', taskStatusLabel('failed')]]

// Papan Task: daftar nyata dari task engine, filter divisi/status, kanban view, detail, jalankan per task.
export default function TaskBoard({ onFlash, onAsk, onChunkReady }) {
  const runInFlight = useRef(new Set()) // siklus 492: lock reentrancy POST run BERBAYAR — dobel klik tombol "Jalankan" di dialog konfirmasi tak mengirim POST run kedua
  const statusInFlight = useRef(new Set()) // siklus 500: lock reentrancy PATCH status — dobel drop kartu sama tak mengirim PATCH kedua
  const [open, setOpen] = useState(false)
  // Siklus 189: gate lazy-load — komponen ini SATU-SATUNYA pemasang listener
  // 'wfs-open-task-board' (App mengalirkan dispatch lewat lib taskboard_gate.js).
  // Pasca-mount, event yang terbuffer saat chunk dimuat di-replay oleh gate:
  // onChunkReady DITUNDA satu tick (setTimeout 0) — effect ini berjalan SEBELUM
  // effect listener papan di bawah terpasang; replay tanpa jeda = event open
  // hilang (tidak ada pendengar) — race yang justru diyakini dihindari gate.
  // Prop opsional: pemanggil lama tanpa prop tetap kompatibel.
  useEffect(() => {
    if (typeof onChunkReady !== 'function') return undefined
    const t = setTimeout(() => onChunkReady(), 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sekali per mount; flush idempoten
  }, [])
  const [tasks, setTasks] = useState(null)
  const [err, setErr] = useState(false)
  const [filter, setFilter] = useState('all')
  const [division, setDivision] = useState('all')
  const [selectedTag, setSelectedTag] = useState('all')
  const [tagMode, setTagMode] = useState('any') // 'any' (OR) | 'all' (AND)
  const [dateRange, setDateRange] = useState('all') // 'all' | 'today' | 'yesterday' | 'week' | 'month' | 'custom'
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')
  // Siklus 789 — preferensi papan (viewMode & sortBy) dipulihkan dari
  // localStorage sekali per mount; nilai tak valid (poison) diabaikan.
  const [viewMode, setViewMode] = useState(() => loadTaskBoardPrefs().viewMode || 'list')
  const [sortBy, setSortBy] = useState(() => loadTaskBoardPrefs().sortBy || 'newest')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)
  // Siklus 809 — taskId deep-link saat `tasks` belum termuat: ditunda di ref,
  // diresolusi effect pasca list tiba (lihat handleOpen di bawah).
  const pendingTaskIdRef = useRef(null)
  // Siklus 236 — detail lengkap task terbuka (GET /tasks/{id}: prompt brief +
  // result output agen, yang TIDAK ada di list poll ramping). null = memuat /
  // gagal memuat → modal tetap tampil dari data list, tanpa blok kosong palsu.
  const [detail, setDetail] = useState(null)
  // Siklus 797 — peta id→nama proyek (GET /projects): field task.project bisa
  // berupa id numerik ('6') sementara nama readabel ada hanya di /projects.
  const [projectNames, setProjectNames] = useState(null)
  useEffect(() => {
    if (!open || projectNames) return
    let dead = false
    api('projects')
      .then(d => { if (!dead) setProjectNames(Array.isArray(d?.projects) ? d.projects : Array.isArray(d) ? d : []) })
      .catch(() => { if (!dead) setProjectNames([]) })
    return () => { dead = true }
  }, [open, projectNames])
  const [draggedTaskId, setDraggedTaskId] = useState(null)
  const [dragOverCol, setDragOverCol] = useState(null)
  const [customPresets, setCustomPresets] = useState(() => loadCustomPresets())
  const [showPresetCreator, setShowPresetCreator] = useState(false)
  const [presetFormName, setPresetFormName] = useState('')
  const [presetFormIcon, setPresetFormIcon] = useState('⚡')
  const [presetFormColor, setPresetFormColor] = useState(SKY_DIVISION)
  const [presetFormTags, setPresetFormTags] = useState([])

  const [customDivPresets, setCustomDivPresets] = useState(() => loadCustomDivPresets())
  const [showDivPresetCreator, setShowDivPresetCreator] = useState(false)
  const [divPresetFormName, setDivPresetFormName] = useState('')
  const [divPresetFormIcon, setDivPresetFormIcon] = useState('⚡')
  const [divPresetFormColor, setDivPresetFormColor] = useState(SKY_DIVISION)
  const [divPresetFormDivisions, setDivPresetFormDivisions] = useState([])
  // Siklus 789 — simpan preferensi saat viewMode/sortBy berubah (pasca restore awal).
  const prefsHydrated = useRef(false)
  useEffect(() => {
    if (!prefsHydrated.current) { prefsHydrated.current = true; return }
    saveTaskBoardPrefs(localStorage, { viewMode, sortBy })
  }, [viewMode, sortBy])

  const board = useRef(null)
  const searchInputRef = useRef(null)
  // Guard out-of-order poll (pola siklus 126–130): poll interval 8 dtk memakai
  // SATU AbortController utk semua poll (abort hanya saat cleanup effect), jadi
  // overlap nyata terjadi saat gateway lambat. rid menjamin hanya poll TERBARU
  // yang boleh menulis tasks/err — respons LAMA (out-of-order), kegagalan poll
  // basi pasca-poll baru sukses, dan refresh pasca-run tidak bisa menimpa data
  // baru. Tanpa AbortController tambahan: satu titik kebenaran (rid).
  const pollRid = useRef(0)
  useModalFlag(open || !!sel)
  // Siklus 332: rantai prioritas Escape disatukan ke satu sumber onEscRef —
  // handler keydown poll di bawah kini memanggil onEscRef.current() alih-alih
  // menduplikasi if/else yang sama (risiko drift bila salah satu diedit).
  const closeBoard = useCallback(() => {
    if (showDivPresetCreator) {
      setShowDivPresetCreator(false)
    } else if (showPresetCreator) {
      setShowPresetCreator(false)
    } else if (q) {
      // Siklus 557: tidak lagi bergantung pada document.activeElement === input —
      // di jsdom fokus via fireEvent.change tidak selalu konsisten (flake
      // 'input.value tidak ter-kosongkan' di siklus 549/556). Prioritas tetap:
      // q terisi → dikosongkan dulu, Escape berikutnya lanjut rantai (sel/open).
      setQ('')
    } else if (sel) {
      setSel(null)
    } else {
      setOpen(false)
    }
  }, [showDivPresetCreator, showPresetCreator, q, sel])
  const onEscRef = useRef(closeBoard)
  useEffect(() => { onEscRef.current = closeBoard })
  useDialogA11y({ open: open || !!sel, onClose: closeBoard, ref: board })
  // Siklus 334: Escape satu sumber (hook siklus 333) — rantai prioritas tetap
  // di closeBoard / onEscRef (siklus 332); listener poll effect dihapus.
  useEscapeClose(open || !!sel, () => onEscRef.current())

  // Pintasan keyboard: '/' untuk fokus cepat ke input pencarian
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === '/' && !sel) {
        const tag = e.target?.tagName?.toLowerCase()
        if (tag !== 'input' && tag !== 'textarea' && !e.target?.isContentEditable) {
          e.preventDefault()
          searchInputRef.current?.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, sel])

  const activeTags = useMemo(() => normalizeTagList(selectedTag), [selectedTag])

  const handleTagClick = useCallback((tagKey, e) => {
    const isMulti = Boolean(e && (e.shiftKey || e.ctrlKey || e.metaKey))
    setSelectedTag((prev) => toggleTagInFilter(tagKey, prev, { multi: isMulti }))
    sfx.playSelect()
  }, [])

  const handlePresetClick = useCallback((presetKey) => {
    setSelectedTag((prev) => {
      if (isPresetActive(presetKey, prev, customPresets)) {
        return 'all'
      }
      const p = getTagPreset(presetKey, customPresets)
      return p ? p.tags : 'all'
    })
    sfx.playSelect()
  }, [customPresets])

  const handleSaveCustomPreset = useCallback((e) => {
    if (e && e.preventDefault) e.preventDefault()
    const name = presetFormName.trim()
    if (!name || presetFormTags.length === 0) return

    const newPreset = createCustomPreset({
      label: name,
      tags: presetFormTags,
      icon: presetFormIcon,
      color: presetFormColor,
    }, customPresets)

    if (!newPreset) return

    const updated = [...customPresets, newPreset]
    setCustomPresets(updated)
    saveCustomPresets(localStorage, updated)

    setSelectedTag(newPreset.tags)
    setShowPresetCreator(false)
    setPresetFormName('')
    if (onFlash) onFlash(`Preset kustom "${normPresetLabel(newPreset.label)}" berhasil disimpan`)
    sfx.playSelect()
  }, [presetFormName, presetFormTags, presetFormIcon, presetFormColor, customPresets, onFlash])

  const handleDeleteCustomPreset = useCallback((presetKey, e) => {
    if (e && e.stopPropagation) e.stopPropagation()
    const found = customPresets.find(p => p.key === presetKey)
    const label = found?.label || presetKey

    const updated = deleteCustomPreset(presetKey, customPresets)
    setCustomPresets(updated)
    saveCustomPresets(localStorage, updated)

    if (isPresetActive(presetKey, selectedTag, customPresets)) {
      setSelectedTag('all')
    }

    if (onFlash) onFlash(`Preset "${label}" dihapus`)
    sfx.playSelect()
  }, [customPresets, selectedTag, onFlash])

  const toggleTagMode = useCallback(() => {
    setTagMode((prev) => (prev === 'any' ? 'all' : 'any'))
    sfx.playSelect()
  }, [])

  const handleDivisionClick = useCallback((divKey, e) => {
    const isMulti = Boolean(e && (e.shiftKey || e.ctrlKey || e.metaKey))
    setDivision((prev) => toggleDivisionInFilter(divKey, prev, { multi: isMulti, customPresets: customDivPresets }))
    sfx.playSelect()
  }, [customDivPresets])

  const handleDivPresetClick = useCallback((presetKey) => {
    setDivision((prev) => {
      if (isDivisionPresetActive(presetKey, prev, customDivPresets)) {
        return 'all'
      }
      const p = getDivisionPreset(presetKey, customDivPresets)
      return p ? p.key : 'all'
    })
    sfx.playSelect()
  }, [customDivPresets])

  const handleOpenDivPresetCreator = useCallback(() => {
    setShowDivPresetCreator((prev) => {
      const next = !prev
      if (next) {
        const norm = normalizeDivisionList(division, customDivPresets).filter((d) => d !== 'all')
        setDivPresetFormDivisions(norm.length > 0 ? norm : ['core-be', 'fe-design'])
      }
      return next
    })
    sfx.playSelect()
  }, [division, customDivPresets])

  const handleSaveCustomDivPreset = useCallback((e) => {
    if (e && e.preventDefault) e.preventDefault()
    const name = divPresetFormName.trim()
    if (!name || divPresetFormDivisions.length === 0) return

    const newPreset = createCustomDivPreset({
      label: name,
      divisions: divPresetFormDivisions,
      icon: divPresetFormIcon,
      color: divPresetFormColor,
    }, customDivPresets)

    if (!newPreset) return

    const updated = [...customDivPresets, newPreset]
    setCustomDivPresets(updated)
    saveCustomDivPresets(localStorage, updated)

    setDivision(newPreset.key)
    setShowDivPresetCreator(false)
    setDivPresetFormName('')
    if (onFlash) onFlash(`Preset divisi kustom "${normPresetLabel(newPreset.label)}" berhasil disimpan`)
    sfx.playSelect()
  }, [divPresetFormName, divPresetFormDivisions, divPresetFormIcon, divPresetFormColor, customDivPresets, onFlash])

  const handleDeleteCustomDivPreset = useCallback((presetKey, e) => {
    if (e && e.stopPropagation) e.stopPropagation()
    const found = customDivPresets.find(p => p.key === presetKey)
    const label = found?.label || presetKey

    const updated = deleteCustomDivPreset(presetKey, customDivPresets)
    setCustomDivPresets(updated)
    saveCustomDivPresets(localStorage, updated)

    if (isDivisionPresetActive(presetKey, division, customDivPresets) || division === presetKey) {
      setDivision('all')
    }

    if (onFlash) onFlash(`Preset divisi "${label}" dihapus`)
    sfx.playSelect()
  }, [customDivPresets, division, onFlash])

  const load = useCallback(async (signal) => {
    const rid = ++pollRid.current
    try {
      const d = await api('tasks', { signal })
      if (rid !== pollRid.current) return // poll lebih baru sudah menulis / unmount
      {
        const v = d.tasks || []
        setTasks(p => pollStateEqual(p, v) ? p : v)
      }
      // refresh detail yang sedang terbuka agar status/files selalu terbaru
      setSel(s => (s ? (d.tasks || []).find(t => String(t.id) === String(s.id)) || s : s))
      // Siklus 809 — resolusi pendingTaskId deep-link yang ditunda (tasks
      // belum ada saat event 'wfs-open-task-board' tiba). Task ada → dialog
      // detail lengkap; tidak ada di list → stub minimal, detail modal tetap
      // memuat dari GET /tasks/{id} (effect detail di bawah).
      if (pendingTaskIdRef.current != null) {
        const pid = pendingTaskIdRef.current
        pendingTaskIdRef.current = null
        const found = (d.tasks || []).find(t => String(t.id) === String(pid))
        setSel(found || { id: pid, title: `Task #${String(pid)}`, status: 'pending' })
      }
      setErr(false)
    }
    catch (e) { if (e.name !== 'AbortError' && rid === pollRid.current) setErr(true) }
  }, [])

  useEffect(() => {
    const handleOpen = (e) => {
      setOpen(true)
      // Siklus 809 — sebelum menyentuh filter, kosongkan pendingTaskId lama
      // BILA event ini bukan deep-link task (toggle/filter biasa tak boleh
      // membuka dialog detail task dari event sebelumnya yang belum tuntas).
      if (!(e?.detail?.taskId != null)) pendingTaskIdRef.current = null
      if (e?.detail?.view) setViewMode(e.detail.view)
      if (e?.detail?.filter) setFilter(e.detail.filter)
      if (e?.detail?.divPreset) {
        const dp = getDivisionPreset(e.detail.divPreset, customDivPresets)
        if (dp) setDivision(dp.key)
      } else if (e?.detail?.division) {
        setDivision(e.detail.division)
      } else if (e?.detail?.role) {
        setDivision(e.detail.role)
      }
      if (e?.detail?.preset) {
        const p = getTagPreset(e.detail.preset, customPresets)
        if (p) setSelectedTag(p.tags)
      } else if (e?.detail?.tag) {
        setSelectedTag(e.detail.tag)
      }
      if (e?.detail?.tagMode) setTagMode(e.detail.tagMode)
      if (e?.detail?.dateRange) setDateRange(e.detail.dateRange)
      if (e?.detail?.customStartDate) setCustomStartDate(e.detail.customStartDate)
      if (e?.detail?.customEndDate) setCustomEndDate(e.detail.customEndDate)
      if (e?.detail?.customRange) {
        const cr = e.detail.customRange
        if (cr.start || cr.startDate) setCustomStartDate(cr.start || cr.startDate)
        if (cr.end || cr.endDate) setCustomEndDate(cr.end || cr.endDate)
      }
      if (e?.detail?.sortBy) setSortBy(e.detail.sortBy)
      // Siklus 809 — taskId TANPA tasks (list poll belum selesai / poll gagal):
      // dulu event deep-link task (ProjectPanel/AgentInspector) diam-diam
      // diabaikan bila `tasks` masih null — papan terbuka tapi dialog detail
      // tidak. pendingTaskIdRef menunda resolusi sampai data list tiba; bila
      // task tak ada di list pun dialog detail tetap dibuka dari GET /tasks/{id}.
      if (e?.detail?.taskId != null) {
        if (tasks) {
          const found = tasks.find(t => String(t.id) === String(e.detail.taskId))
          if (found) setSel(found)
          else {
            setSel({ id: e.detail.taskId, title: `Task #${String(e.detail.taskId)}`, status: 'pending' })
          }
        } else {
          pendingTaskIdRef.current = e.detail.taskId
        }
      }
    }
    window.addEventListener('wfs-open-task-board', handleOpen)
    return () => window.removeEventListener('wfs-open-task-board', handleOpen)
  }, [tasks, customPresets, customDivPresets])

  // Siklus 336: toggle papan via event kustom satu sumber (useWindowEvent)
  useWindowEvent('wfs-toggle-task-board', () => {
    setOpen(prev => {
      if (prev) {
        setSel(null)
        return false
      }
      return true
    })
  })

  // Siklus 337: poll tasks satu sumber via useVisibilityPoll (rid guard bump
  // saat cleanup dipecah ke effect terpisah — deps sama).
  useVisibilityPoll(() => {
    const ac = new AbortController()
    load(ac.signal).finally(() => ac.abort())
  }, 8000, { enabled: open })
  // Siklus 178 (11/12): cleanup HANYA bump rid saat papan ditutup/unmount
  // (deps [open, load]) — dulu deps ikut memuat sel/q/preset creator, sehingga
  // membuka detail task / mengetik pencarian / membuka preset creator SAAT
  // poll menggantung MENGANGGAP semua respons in-flight basi: refresh daftar
  // yang sah dibuang diam-diam dan daftar beku sampai poll 8 dtk berikutnya.
  // Guard out-of-order tetap utuh tanpa ini: load() sendiri menaikkan rid per
  // panggilan (respons lama tak pernah menimpa poll baru), dan tutup-papan
  // tetap membatalkan respons in-flight (bug siklus 131 item 4 tetap tertutup).
  useEffect(() => () => { pollRid.current++ }, [open, load])

  // Fokus ke panel detail saat task dibuka: tombol task yang diklik unmount,
  // tanpa ini fokus jatuh ke <body> — Tab/screen reader mulai lagi dari awal dokumen.
  useEffect(() => {
    if (!open || !sel) return
    const t = setTimeout(() => {
      const h = board.current && board.current.querySelector('h3')
      if (h && !h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1')
      if (h) h.focus()
    }, 30)
    return () => clearTimeout(t)
  }, [open, sel])

  // Siklus 797 — nama proyek readabel: project berupa id ('6') → lookup
  // GET /projects; sudah nama → tampil apa adanya; map kosong/id tak dikenal
  // → fallback nilai mentah (label tetap muncul, tidak pernah blank).
  const projectNamesArr = Array.isArray(projectNames) ? projectNames : []
  const resolveProjectLabel = (raw) => {
    if (!raw) return null
    const s = String(raw).trim()
    if (!s) return null
    if (!/^\d+$/.test(s)) return s
    const hit = projectNamesArr.find(p => String(p?.id) === s)
    return hit?.name ? String(hit.name) : s
  }
  const projectLabel = resolveProjectLabel(detail?.project ?? sel?.project)
  // Siklus 798 — badge proyek di kartu kanban/baris list (parity dialog detail).
  const taskProjectLabel = (t) => resolveProjectLabel(t?.project)

  // Siklus 236 — muat detail lengkap task terbuka (GET /tasks/{id}: brief
  // prompt + result output agen yang tidak ada di list poll ramping).
  // Guard async pola WfsPanel: hanya respons milik task TERBARU yang boleh
  // menulis state; gagal → detail null (modal tetap tampil dari data list,
  // bukan blok "memuat" menggantung atau pesan error palsu).
  useEffect(() => {
    setDetail(null)
    if (!open || !sel) return
    let dead = false
    const my = sel.id
    api(`tasks/${my}`)
      .then(d => { if (!dead && String(d?.id) === String(my)) setDetail(d) })
      .catch(() => { if (!dead) setDetail(null) })
    return () => { dead = true }
  }, [open, sel])

  const run = async (t) => {
    if (runInFlight.current.has(t.id)) return // siklus 492: POST run BERBAYAR — dobel klik/Enter tak mengirim POST kedua
    runInFlight.current = new Set(runInFlight.current).add(t.id)
    try {
      await api(`tasks/${t.id}/run`, { method: 'POST', body: {} })
      onFlash(`Task #${normalizeClipText(t.id)} dijalankan`); load()
    } catch (e) { onFlash(normErr(e.message) || 'Gagal menjalankan task', true) } finally {
      runInFlight.current = new Set(runInFlight.current); runInFlight.current.delete(t.id)
    }
  }
  const ask = (t) => onAsk({ title: `Jalankan task #${String(t.id)}?`, body: `"${normalizeClipText(t.title)}" akan dikerjakan oleh ${String(t.agent_id)} dan memanggil model AI (memakai kuota API).`, ok: 'Jalankan', onOk: () => run(t) })

  const handleMoveTask = useCallback((task, targetColKey) => {
    if (!task || !targetColKey) return
    const curCol = getKanbanColumnKey(task.status)
    if (curCol === targetColKey) return
    const targetCol = KANBAN_COLUMNS.find(c => c.key === targetColKey)
    const targetLabel = targetCol?.label || targetColKey

    setTasks(prev => moveTaskToColumn(prev, task.id, targetColKey))
    setSel(s => (s && String(s.id) === String(task.id) ? { ...s, status: targetColKey } : s))

    // Siklus 235 — PERSIST, bukan lagi optimis-lokal: dulu perpindahan hanya
    // mengubah state React tanpa panggilan API apa pun (endpoint status tak ada
    // → POST .../status live 404) dan poll 8 dtk membalikkan kartu diam-diam.
    // Kini PATCH /tasks/{id}/status (delegasi engine.move_task, approval-gate
    // paritas run). Status dikirim PERSIS status engine (failed tetap failed —
    // bukan dipetakan ke review), flash gagal jujur saat persist ditolak.
    const persistedStatus = normalizeTaskStatus(task.status) === 'failed' && targetColKey === 'review' ? 'failed' : targetColKey
    // siklus 500: PATCH status BERBAYAR (approval-gate paritas run) — dobel drop /
    // pointerup cepat pada kartu yang sama tak mengirim PATCH kedua (lock ref per-task).
    if (statusInFlight.current.has(task.id)) return
    statusInFlight.current = new Set(statusInFlight.current).add(task.id)
    api(`tasks/${task.id}/status`, { method: 'PATCH', body: { status: persistedStatus } })
      .catch(e => {
        if (onFlash) onFlash(`Gagal memindahkan task #${normalizeClipText(task.id)}: ${normErr(e.message) || 'server menolak'}`, true)
      })
      .finally(() => {
        statusInFlight.current = new Set(statusInFlight.current); statusInFlight.current.delete(task.id)
      })

    if (onFlash) onFlash(formatDragDropNotification(task, targetColKey, targetLabel))

    // Audio feedback interaktif (satu sumber: lib/sfx.js)
    playDropFor({ status: targetColKey, priority: task.priority })
  }, [onFlash])

  const handleDragStart = useCallback((e, t) => {
    if (!t) return
    setDraggedTaskId(t.id)
    if (e.dataTransfer) {
      setupCardDragData(e.dataTransfer, t)
    }
    sfx.playCardPickup()
  }, [])

  const handleDragEnd = useCallback(() => {
    setDraggedTaskId(null)
    setDragOverCol(null)
  }, [])

  const handleDragOver = useCallback((e, colKey) => {
    e.preventDefault()
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move'
    }
    setDragOverCol(prev => (prev === colKey ? prev : colKey))
  }, [])

  const handleDragLeave = useCallback((e, colKey) => {
    if (e.currentTarget.contains(e.relatedTarget)) return
    setDragOverCol(prev => (prev === colKey ? null : prev))
  }, [])

  const handleDrop = useCallback((e, targetColKey) => {
    e.preventDefault()
    let taskId = null
    if (e.dataTransfer) {
      taskId = e.dataTransfer.getData('text/plain')
    }
    if (!taskId) taskId = draggedTaskId
    setDraggedTaskId(null)
    setDragOverCol(null)
    if (!taskId || !tasks) return
    const task = tasks.find(t => String(t.id) === String(taskId))
    // Siklus 594 — satu sumber: delegasi ke canMoveTaskToColumn (kanban_spec,
    // ternormalisasi via getKanbanColumnKey). Pembanding lama membandingkan status
    // mentah dgn peta STATUS_TO_KANBAN_COL sempit — sinonim sah API
    // ('Done'/'working'/'error') jatuh ke 'todo' sehingga drop ke kolom asal
    // (mis. 'Done' → kolom done) diterima lalu langsung diblokir di handleMoveTask.
    if (task && canMoveTaskToColumn(task, targetColKey)) {
      handleMoveTask(task, targetColKey)
    }
  }, [draggedTaskId, tasks, handleMoveTask])

  const divisions = useMemo(() => extractTaskDivisions(tasks), [tasks])
  const allDivPresets = useMemo(() => getAllDivisionPresets(customDivPresets), [customDivPresets])
  const activeDivList = useMemo(() => normalizeDivisionList(division, customDivPresets), [division, customDivPresets])
  const isDivAll = !division || division === 'all' || (Array.isArray(division) && division.includes('all'))
  const isMultiDiv = activeDivList.length > 1 && !activeDivList.includes('all')
  const activeDivision = useMemo(() => {
    if (isDivAll) return null
    if (activeDivList.length === 1) {
      return divisions.find(d => d.key === activeDivList[0]) || null
    }
    return null
  }, [divisions, isDivAll, activeDivList])
  const divisionSummary = useMemo(() => formatDivisionFilterSummary(division, customDivPresets), [division, customDivPresets])
  const divPresetStats = useMemo(() => computeDivisionPresetStats(tasks, allDivPresets, customDivPresets), [tasks, allDivPresets, customDivPresets])

  // Shortcut keyboard cepat switch preset divisi (D / Shift+D dari App.jsx):
  // siklus maju/mundur melewati semua preset divisi bawaan + kustom, lalu kembali ke 'all'.
  // Siklus 336: listener event kustom via useWindowEvent (satu sumber).
  useWindowEvent('wfs-cycle-div-preset', (e) => {
    const backward = Boolean(e?.detail?.backward)
    setOpen(true)
    setDivision((prev) => {
      const next = cycleDivisionPreset(prev, allDivPresets, { backward })
      const summary = formatDivisionFilterSummary(next, customDivPresets)
      if (onFlash) onFlash(backward ? `◀ Preset divisi sebelumnya: ${summary}` : `Preset divisi berikutnya: ${summary} ▶`)
      return next
    })
    sfx.playSelect()
  })

  // Siklus 791 — jumlah di chip tag dihitung dari BASIS filter aktif TANPA
  // dimensi tag itu sendiri (q pencarian, status, rentang tanggal, divisi).
  // Dulu tagCloud hanya memperhitungkan divisi: saat pencarian aktif, chip
  // menampilkan jumlah global padahal hasil terlihat lebih sedikit — dan tag
  // yang tak ada di hasil tetap tampil. Dgn basis ini, angka chip selalu cocok
  // dgn hasil yang terlihat dan tag tanpa kecocokan menghilang dari strip.
  const allPresets = useMemo(() => getAllPresets(customPresets), [customPresets])
  const presetStats = useMemo(() => computePresetStats(tasks, allPresets, division, customDivPresets), [tasks, allPresets, division, customDivPresets])
  const customRange = useMemo(() => {
    if (dateRange !== 'custom') return null
    return { start: customStartDate || null, end: customEndDate || null }
  }, [dateRange, customStartDate, customEndDate])

  const customRangeNorm = useMemo(() => {
    return normalizeCustomDateRange(customRange)
  }, [customRange])
  const tagStatBase = useMemo(
    // tagMode sengaja tak dikirim: tag:'all' tidak menyentuh matchTaskTags (iner)
    () => filterTasks(tasks, { filter: 'all', q, division, sortBy, tag: 'all', dateRange, customRange, customDivPresets }),
    [tasks, q, division, sortBy, dateRange, customRange, customDivPresets]
  )
  const tagCloud = useMemo(() => computeTagCloud(tagStatBase, { divisionFilter: 'all', customDivPresets }), [tagStatBase, customDivPresets])

  const selectableTags = useMemo(() => {
    const map = new Map()
    tagCloud.forEach(t => map.set(t.tag, t.label))
    presetFormTags.forEach(t => {
      if (!map.has(t)) map.set(t, t)
    })
    return Array.from(map.entries()).map(([tag, label]) => ({ tag, label }))
  }, [tagCloud, presetFormTags])

  // Siklus 790 — statistik rentang tanggal di dropdown dihitung dari BASIS
  // filter aktif TANPA rentang tanggal itu sendiri (q pencarian, tag, divisi).
  // Dulu dateStats dihitung dari seluruh tasks: saat pencarian 'Docker' aktif,
  // opsi 'Hari Ini (4)' tetap menampilkan angka global padahal hasil terlihat
  // hanya 2 — angka dropdown tidak cocok dgn list.
  const dateStatBase = useMemo(
    () => filterTasks(tasks, { filter: 'all', q, division, sortBy, tag: selectedTag, tagMode, dateRange: 'all', customRange: undefined, customDivPresets }),
    [tasks, q, division, sortBy, selectedTag, tagMode, customDivPresets]
  )
  const dateStats = useMemo(() => computeDateRangeStats(dateStatBase, { customRange }), [dateStatBase, customRange])
  const kanbanGroups = useMemo(
    () => groupTasksByKanbanColumn(tasks, q, division, sortBy, selectedTag, tagMode, dateRange, undefined, customRange, customDivPresets),
    [tasks, q, division, sortBy, selectedTag, tagMode, dateRange, customRange, customDivPresets]
  )
  const totalKanbanTasks = useMemo(() => {
    return Object.values(kanbanGroups).reduce((acc, grp) => acc + grp.length, 0)
  }, [kanbanGroups])
  const metrics = useMemo(() => computeSprintMetrics(tasks, division, customDivPresets), [tasks, division, customDivPresets])
  const overallMetrics = useMemo(() => computeSprintMetrics(tasks), [tasks])
  // Siklus 790 — tombol 🔥 urgent juga dari BASIS filter aktif (q, tag,
  // rentang tanggal, divisi): saat pencarian aktif, angka 🔥 harus cocok
  // dgn hasil terlihat, bukan jumlah urgent global.
  // Siklus 787 — angka chip filter status kini dihitung dari BASIS filter aktif
  // (q pencarian, tag, rentang tanggal, divisi) TANPA filter status itu sendiri.
  // Dulu count(s) hanya memperhitungkan divisi: saat pencarian/tag/tanggal aktif,
  // chip menampilkan angka global (mis. 'Semua 17') padahal list hanya berisi 2 —
  // angka chip tidak cocok dgn hasil yang terlihat.
  const countBase = useMemo(
    () => filterTasks(tasks, { filter: 'all', q, division, sortBy, tag: selectedTag, tagMode, dateRange, customRange, customDivPresets }),
    [tasks, q, division, sortBy, selectedTag, tagMode, dateRange, customRange, customDivPresets]
  )
  const count = s => (s === 'all' ? countBase.length : countBase.filter(t => normalizeTaskStatus(t.status) === s).length)
  const priorityBreakdown = useMemo(
    () => computePriorityBreakdown(countBase, division, customDivPresets),
    [countBase, division, customDivPresets]
  )
  const searchStats = useMemo(
    () => calcSearchStats(tasks, q, { division, tag: selectedTag, tagMode }),
    [tasks, q, division, selectedTag, tagMode]
  )

  const list = useMemo(
    () => filterTasks(tasks, { filter, q, division, sortBy, tag: selectedTag, tagMode, dateRange, customRange, customDivPresets }),
    [tasks, filter, q, division, sortBy, selectedTag, tagMode, dateRange, customRange, customDivPresets]
  )

  const exportableTasks = useMemo(() => {
    if (!tasks) return []
    if (viewMode === 'list') {
      return list
    }
    return filterTasks(tasks, {
      filter: 'all',
      q,
      division,
      sortBy,
      tag: selectedTag,
      tagMode,
      dateRange,
      customRange,
    })
  }, [tasks, viewMode, list, q, division, sortBy, selectedTag, tagMode, dateRange, customRange])

  const handleExport = useCallback((format) => {
    if (!tasks || exportableTasks.length === 0) {
      if (onFlash) onFlash('Tidak ada task untuk diekspor', true)
      return
    }
    const res = exportTasks(exportableTasks, {
      format,
      division,
      filter: viewMode === 'list' ? filter : 'all',
      tag: selectedTag,
      tagMode,
      dateRange,
      customRange,
      q,
      sortBy,
    })
    if (onFlash) {
      onFlash(`${res.count} task diekspor ke ${format.toUpperCase()}`)
    }
    sfx.playSelect()
  }, [tasks, exportableTasks, viewMode, division, filter, selectedTag, tagMode, dateRange, customRange, q, sortBy, onFlash])

  return (
    <>
      <button type="button" className="ibtn" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="task-board" aria-label="Papan task" title="Papan task (Kanban) — shortcut T">
        <span className="ic"><IconBoard size={19} aria-hidden="true" /></span>
        <span className="lb">Papan</span>
      </button>
      {open && (
        <section ref={board} id="task-board" className={`panel left${viewMode === 'kanban' && !sel ? ' wide-kanban' : ''}`} role="dialog" aria-label="Papan task" aria-modal="true" aria-describedby={err ? 'tb-err' : undefined} aria-busy={!tasks && !err ? 'true' : undefined}>
          <div className="ph">
            <div className="t">
              Papan Task
              <small>
                {tasks ? (
                  !isDivAll ? (
                    `${metrics.total}/${overallMetrics.total} task (${activeDivision?.label || divisionSummary}) · ${metrics.done}/${metrics.total} (${metrics.pct}%) selesai${metrics.running ? ` · ● ${metrics.running} jalan` : ''}`
                  ) : (
                    `${tasks.length} task · ${metrics.done}/${metrics.total} (${metrics.pct}%) selesai${metrics.running ? ` · ● ${metrics.running} jalan` : ''}`
                  )
                ) : 'memuat…'}
              </small>
            </div>
            {!sel && tasks && tasks.length > 0 && (
              <div className="task-export-group" role="group" aria-label="Ekspor task">
                <button
                  type="button"
                  className="task-export-btn"
                  onClick={() => handleExport('csv')}
                  title={`Ekspor ${exportableTasks.length} task ke CSV (Excel / Spreadsheet)`}
                  aria-label={`Ekspor ${exportableTasks.length} task ke CSV`}
                >
                  <IconDownload size={13} />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  className="task-export-btn"
                  onClick={() => handleExport('json')}
                  title={`Ekspor ${exportableTasks.length} task lengkap ke format JSON`}
                  aria-label={`Ekspor ${exportableTasks.length} task ke JSON`}
                >
                  <IconDownload size={13} />
                  <span>JSON</span>
                </button>
              </div>
            )}
            {!sel && (
              <div className="view-switch" role="group" aria-label="Mode tampilan task">
                <button
                  type="button"
                  className={'v-btn' + (viewMode === 'list' ? ' active' : '')}
                  onClick={() => setViewMode('list')}
                  aria-pressed={viewMode === 'list'}
                  title="Tampilan Daftar (List)"
                  aria-label="Tampilan Daftar"
                >
                  <IconList size={14} />
                  <span>Daftar</span>
                </button>
                <button
                  type="button"
                  className={'v-btn' + (viewMode === 'kanban' ? ' active' : '')}
                  onClick={() => setViewMode('kanban')}
                  aria-pressed={viewMode === 'kanban'}
                  title="Tampilan Papan Kolom (Kanban)"
                  aria-label="Tampilan Papan Kolom"
                >
                  <IconKanban size={14} />
                  <span>Kanban</span>
                </button>
              </div>
            )}
            <button type="button" className="x" onClick={() => setOpen(false)} aria-label="Tutup papan task" title="Tutup papan task (Esc)">
              <IconClose size={18} />
              <span aria-hidden="true">✕</span>
            </button>
          </div>
          {/* Sprint Progress Bar (Visual Progress) */}
          {tasks && (
            <div
              className="sprint-progress-container"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={metrics.pct}
              aria-label={`Progres sprint ${normalizeClipText(!isDivAll ? (activeDivision?.fullName || divisionSummary) : 'kampus')}: ${metrics.pct}% selesai`}
              title={`Progres sprint: ${metrics.done}/${metrics.total} task (${metrics.pct}%) selesai`}
            >
              <div
                className="sprint-progress-fill"
                style={{
                  width: `${metrics.pct}%`,
                  background: !isDivAll && (activeDivision?.color || SKY_DIVISION)
                    ? `linear-gradient(90deg, ${activeDivision?.color || SKY_DIVISION}, ${TASK_STATUS_COLORS.review})`
                    : `linear-gradient(90deg, ${TASK_STATUS_COLORS.done}, ${TASK_STATUS_COLORS.review})`,
                }}
              />
            </div>
          )}
          {sel ? (
            <div style={{ padding: 14, overflowY: 'auto' }}>
              <button type="button" className="btn" onClick={() => {
                sfx.playSelect()
                setSel(null)
              }} style={{ marginBottom: 10 }}><span aria-hidden="true">← </span>Kembali</button>
              <h3 style={{ fontSize: 15, marginBottom: 6 }}>#{normalizeClipText(sel.id)} {normalizeClipText(sel.title)}</h3>
              <p className="note" style={{ marginBottom: 8 }}>
                Agent: {normalizeSecondary(sel.agent_id) || '—'} · Role: {normalizeSecondary(sel.role) || '—'} ({getTaskRoleLabel(sel.role)}){projectLabel ? <> · Proyek: <b>{normalizeClipText(projectLabel)}</b></> : null} · Prioritas: <b style={{ color: getTaskPriorityInfo(sel.priority).color }}><span aria-hidden="true">{getTaskPriorityInfo(sel.priority).icon} </span>{getTaskPriorityInfo(sel.priority).label}</b> · <span className="kanban-status-badge" style={{ color: stLookup(sel.status)[1] }}>{stLookup(sel.status)[0] || normalizeSecondary(sel.status)}</span>{parseTaskTimestamp(sel) ? <> · Waktu: <b>{formatTaskDate(sel)}</b></> : null}
              </p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                <button
                  type="button"
                  className="btn"
                  style={{ minHeight: 28, padding: '0 8px', fontSize: 11 }}
                  onClick={() => {
                    const team = findTeamByRole(sel.role) || findTeamByAgent(sel.agent_id)
                    if (team) setDivision(team.key)
                    setSel(null)
                  }}
                  title="Filter Kanban berdasarkan divisi task ini"
                >
                  <span aria-hidden="true">🔍 </span>Filter Divisi {(findTeamByRole(sel.role) || findTeamByAgent(sel.agent_id))?.shortName || 'Terkait'}
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{ minHeight: 28, padding: '0 8px', fontSize: 11 }}
                  onClick={() => {
                    const team = findTeamByRole(sel.role) || findTeamByAgent(sel.agent_id)
                    if (team && typeof window !== 'undefined' && window.__focusTeam) {
                      window.__focusTeam(team.key)
                    }
                  }}
                  title="Fokus kamera 3D ke pod tim pelaksana task ini"
                >
                  <span aria-hidden="true">🎯</span> Fokus Pod Tim 3D <span aria-hidden="true">↗</span>
                </button>
                {sel.agent_id && (
                  <button
                    type="button"
                    className="btn"
                    style={{ minHeight: 28, padding: '0 8px', fontSize: 11 }}
                    onClick={() => {
                      if (typeof window !== 'undefined' && window.__focusAgent) {
                        window.__focusAgent(sel.agent_id)
                      } else if (typeof window !== 'undefined' && window.__wfsSceneSelect) {
                        window.__wfsSceneSelect(sel.agent_id)
                      }
                    }}
                    title={`Fokus kamera 3D langsung ke meja agen ${normalizeClipText(sel.agent_id)}`}
                  >
                    <span aria-hidden="true">🎯</span> Fokus Agen ({normalizeSecondary(sel.agent_id)}) <span aria-hidden="true">↗</span>
                  </button>
                )}
              </div>
              {(() => {
                // Siklus 795 — badge metadata kini membaca detail API juga:
                // list poll ramping bisa tanpa files/review sedangkan
                // GET /tasks/{id} memuat keduanya → gabungkan sumber.
                const mergedBadgesSource = detail ? { ...sel, files: detail.files ?? sel.files, review: detail.review ?? sel.review } : sel
                const detailBadges = getTaskCardBadges(mergedBadgesSource)
                if (!(detailBadges.fileCount > 0 || detailBadges.hasReview)) return null
                return (
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '4px 0 10px', flexWrap: 'wrap' }}>
                    <label className="note" style={{ margin: 0 }}>Metadata</label>
                    {detailBadges.fileCount > 0 && (
                      <span className="kanban-file-badge" title={`${detailBadges.fileCount} file dihasilkan`} aria-label={`${detailBadges.fileCount} file dihasilkan`}>
                        <span aria-hidden="true">📁</span> {detailBadges.fileCount}
                      </span>
                    )}
                    {detailBadges.hasReview && (
                      <span className="kanban-qa-badge" title="Ada ulasan QA" aria-label="Ada ulasan QA">
                        <span aria-hidden="true">💬</span> QA
                      </span>
                    )}
                  </div>
                )
              })()}
              {detail?.review && <><label className="note">Ulasan QA</label><div className="msg" style={{ maxWidth: '100%', marginTop: 4, fontSize: 13 }}>{normalizeSecondary(detail.review)}</div></>}
              {!detail?.review && sel.review && <><label className="note">Ulasan QA</label><div className="msg" style={{ maxWidth: '100%', marginTop: 4, fontSize: 13 }}>{normalizeSecondary(sel.review)}</div></>}
              {/* Siklus 236 — Brief & Hasil Agen: sumber detail GET /tasks/{id}
                  (prompt/result hanya di sana; list poll ramping tanpa keduanya).
                  fallback sel menjaga tampilan bila detail gagal dimuat. */}
              {(detail?.prompt ?? sel.prompt) && <><label className="note">Brief</label><div className="msg" style={{ maxWidth: '100%', marginTop: 4, fontSize: 13, whiteSpace: 'pre-wrap' }}>{normalizeSecondary(detail?.prompt ?? sel.prompt)}</div></>}
              {(() => {
                const resultText = detail?.result ?? sel.result
                if (!resultText) return null
                const failed = normalizeTaskStatus(sel.status) === 'failed'
                const done = normalizeTaskStatus(sel.status) === 'done'
                return (
                  <>
                    <label
                      className="note"
                      style={{ color: failed ? TASK_STATUS_COLORS.failed : done ? TASK_STATUS_COLORS.done : NOTE_TEXT }}
                    >
                      Hasil Agen — {failed ? 'Gagal' : done ? 'Berhasil' : 'Status'}
                    </label>
                    <div
                      className="msg"
                      role={failed ? 'alert' : 'status'}
                      style={{ maxWidth: '100%', marginTop: 4, fontSize: 13, whiteSpace: 'pre-wrap', borderLeft: `3px solid ${failed ? TASK_STATUS_COLORS.failed : done ? TASK_STATUS_COLORS.done : 'transparent'}`, paddingLeft: 8 }}
                    >
                      {normalizeSecondary(resultText)}
                    </div>
                  </>
                )
              })()}
              {(() => {
                const selBadges = getTaskCardBadges(sel)
                return selBadges.tags.length > 0 ? (
                  <div style={{ margin: '8px 0 10px' }}>
                    <label className="note" style={{ display: 'block', marginBottom: 4 }}>Tag & Kategori</label>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {selBadges.tags.map((tg) => {
                        const isChipAct = activeTags.includes(tg.tag)
                        return (
                          <button
                            key={tg.tag}
                            type="button"
                            className={`task-detail-tag-chip${isChipAct ? ' active' : ''}`}
                            style={{ '--tag-color': tg.color }}
                            onClick={(e) => {
                              handleTagClick(tg.tag, e)
                              setSel(null)
                            }}
                            title={`Lihat semua task dengan tag #${normalizeClipText(tg.label)}`}
                            aria-label={`Filter task berdasarkan tag #${normalizeClipText(tg.label)}`}
                          >
                            <span aria-hidden="true">#</span>{tg.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null
              })()}
              <div className="kanban-quick-move-strip" role="group" aria-label="Pindahkan kolom task">
                <span className="kanban-quick-move-label">Pindah Kolom:</span>
                {KANBAN_COLUMNS.map(col => {
                  const isCurrent = getKanbanColumnKey(sel.status) === col.key
                  const canMove = canMoveTaskToColumn(sel, col.key)
                  return (
                    <button
                      key={col.key}
                      type="button"
                      className={'kanban-move-btn' + (isCurrent ? ' current' : '')}
                      style={{ '--btn-accent': col.color }}
                      disabled={!canMove}
                      onClick={() => handleMoveTask(sel, col.key)}
                      title={isCurrent ? `Saat ini di kolom ${normalizeClipText(col.label)}` : `Pindahkan task ke kolom ${normalizeClipText(col.label)}`}
                      aria-label={`Pindahkan task #${normalizeClipText(sel.id)} ke kolom ${normalizeClipText(col.label)}`}
                    >
                      <span aria-hidden="true">{col.icon}</span>
                      <span>{normalizeClipText(col.label)}</span>
                    </button>
                  )
                })}
              </div>
              {normalizeTaskStatus(sel.status) !== 'running' && normalizeTaskStatus(sel.status) !== 'done' && (
                <button type="button" className="btn primary" style={{ marginTop: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => ask(sel)}>
                  <IconPlay size={14} />
                  <span>Jalankan task</span>
                </button>
              )}
              {normalizeTaskStatus(sel.status) === 'done' && (
                <button type="button" className="btn" style={{ marginTop: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => ask(sel)}>
                  <IconRotate size={14} />
                  <span>Jalankan ulang</span>
                </button>
              )}
            </div>
          ) : (
            <>
              <div style={{ padding: '10px 12px 0' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                  <div className="task-search-bar" style={{ flex: 1, position: 'relative' }}>
                    <span className="task-search-icon" aria-hidden="true">
                      <IconSearch size={14} />
                    </span>
                    <input
                      ref={searchInputRef}
                      className="fld task-search-input"
                      style={{ width: '100%', margin: 0, paddingRight: q ? 74 : 10 }}
                      aria-label="Cari task"
                      placeholder="Cari judul, agent, role, prioritas, #tag… (/)"
                      value={q}
                      onChange={e => setQ(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Escape' && q) {
                          e.stopPropagation()
                          setQ('')
                        }
                      }}
                    />
                    {q && (
                      <div style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', gap: 6, zIndex: 2 }}>
                        <span
                          className="task-search-count-badge"
                          aria-live="polite"
                          title={`Ditemukan ${searchStats.matched} task dari total ${searchStats.total} task`}
                        >
                          {searchStats.matched}/{searchStats.total}
                        </span>
                        <button
                          type="button"
                          className="task-search-clear-btn"
                          onClick={() => {
                            setQ('')
                            searchInputRef.current?.focus()
                            sfx.playSelect()
                          }}
                          aria-label="Hapus kata kunci pencarian"
                          title="Hapus pencarian (Esc)"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="task-date-container">
                    <label htmlFor="task-date-select" className="sr-only">Rentang waktu task:</label>
                    <div className="task-date-wrapper">
                      <span className="task-date-icon" aria-hidden="true">
                        <IconCalendar size={13} />
                      </span>
                      <select
                        id="task-date-select"
                        className={`task-date-select${dateRange !== 'all' ? ' active' : ''}`}
                        value={dateRange}
                        onChange={e => {
                          setDateRange(e.target.value)
                          sfx.playSelect()
                        }}
                        aria-label="Rentang waktu task"
                        title={formatDateRangeSummary(dateRange, dateStats[dateRange] ?? 0, { customRange })}
                      >
                        {DATE_RANGE_PRESETS.map(opt => (
                          /* Siklus 889: ikon dihapus dari teks option — emoji terbaca mentah oleh screen reader; ikon visual tetap tampil di ikon kalender wrapper. */
                          <option key={opt.key} value={opt.key} title={opt.icon ? `${opt.icon} ${opt.description || opt.label}` : (opt.description || opt.label)}>
                            {opt.shortLabel} ({dateStats[opt.key] ?? 0})
                          </option>
                        ))}
                      </select>
                      {dateRange !== 'all' && (
                        <button
                          type="button"
                          className="task-date-clear-btn"
                          onClick={() => {
                            setDateRange('all')
                            setCustomStartDate('')
                            setCustomEndDate('')
                            sfx.playSelect()
                          }}
                          aria-label="Reset rentang waktu ke semua"
                          title="Reset filter tanggal"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="task-sort-container">
                    <label htmlFor="task-sort-select" className="sr-only">Urutkan task:</label>
                    <select
                      id="task-sort-select"
                      className="task-sort-select"
                      value={sortBy}
                      onChange={e => setSortBy(e.target.value)}
                      aria-label="Urutkan task"
                      title="Urutan task"
                    >
                      {/* Siklus 889: ikon dihapus dari teks option (emoji terbaca mentah screen reader); label teks tetap informatif. */}
                      {SORT_OPTIONS.map(opt => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {priorityBreakdown.urgent > 0 && (
                    <button
                      type="button"
                      className={`task-priority-quick-btn urgent${sortBy === 'priority' ? ' active' : ''}`}
                      onClick={() => {
                        const nextSort = sortBy === 'priority' ? 'newest' : 'priority'
                        setSortBy(nextSort)
                        if (nextSort === 'priority') sfx.playTaskUrgent()
                      }}
                      title={`Terdapat ${priorityBreakdown.urgent} task urgent — klik untuk ${sortBy === 'priority' ? 'kembalikan ke urutan terbaru' : 'urutkan prioritas ke atas'}`}
                      aria-pressed={sortBy === 'priority'}
                      aria-label={`Filter prioritas urgent (${priorityBreakdown.urgent} task)`}
                    >
                      <span aria-hidden="true">🔥</span> {priorityBreakdown.urgent}
                    </button>
                  )}
                </div>
                {/* Panel Rentang Tanggal Kustom */}
                {dateRange === 'custom' && (
                  <div className="task-custom-date-bar" role="region" aria-label="Pengaturan rentang tanggal kustom">
                    <div className="task-custom-date-inputs">
                      <label htmlFor="task-custom-start" className="task-custom-date-label">Dari:</label>
                      <input
                        id="task-custom-start"
                        type="date"
                        className={`task-date-input${customRangeNorm.isReversed ? ' invalid' : ''}`}
                        value={customStartDate}
                        onChange={e => {
                          setCustomStartDate(e.target.value)
                          sfx.playSelect()
                        }}
                        aria-label="Tanggal awal kustom"
                        aria-invalid={customRangeNorm.isReversed ? 'true' : undefined}
                        aria-describedby={customRangeNorm.isReversed ? 'tb-date-err' : undefined}
                        title="Pilih tanggal awal filter"
                      />
                      <label htmlFor="task-custom-end" className="task-custom-date-label">s/d:</label>
                      <input
                        id="task-custom-end"
                        type="date"
                        className={`task-date-input${customRangeNorm.isReversed ? ' invalid' : ''}`}
                        value={customEndDate}
                        onChange={e => {
                          setCustomEndDate(e.target.value)
                          sfx.playSelect()
                        }}
                        aria-label="Tanggal akhir kustom"
                        aria-invalid={customRangeNorm.isReversed ? 'true' : undefined}
                        aria-describedby={customRangeNorm.isReversed ? 'tb-date-err' : undefined}
                        title="Pilih tanggal akhir filter"
                      />
                      {(customStartDate || customEndDate) && (
                        <button
                          type="button"
                          className="task-custom-date-reset-btn"
                          onClick={() => {
                            setCustomStartDate('')
                            setCustomEndDate('')
                            sfx.playSelect()
                          }}
                          title="Kosongkan tanggal kustom"
                          aria-label="Kosongkan tanggal kustom"
                        >
                          ✕ Kosongkan
                        </button>
                      )}
                    </div>
                    <div className="task-custom-date-info">
                      {customRangeNorm.isReversed ? (
                        <span id="tb-date-err" className="task-custom-date-error" role="alert">
                          ⚠️ Tanggal awal tidak boleh melebihi tanggal akhir
                        </span>
                      ) : (
                        <span className="task-custom-date-summary">
                          {formatCustomDateRange(customRange)}
                          {dateStats.custom != null ? ` · ${dateStats.custom} task cocok` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {/* Strip Filter Divisi / Tim Kampus */}
                {tasks && (
                  <div className="division-filter-strip" role="group" aria-label="Filter berdasarkan divisi kerja">
                    {divisions.map((div) => {
                      const isActive = div.key === 'all'
                        ? isDivAll
                        : (!isDivAll && activeDivList.includes(div.key))
                      return (
                        <button
                          key={div.key}
                          type="button"
                          className={'div-chip' + (isActive ? ' active' : '')}
                          onClick={(e) => handleDivisionClick(div.key, e)}
                          aria-pressed={isActive}
                          aria-label={div.key === 'all' ? 'Tampilkan semua divisi' : `Filter divisi ${normalizeClipText(div.fullName || div.label)}`}
                          title={div.key === 'all' ? 'Tampilkan semua divisi' : `Filter ${normalizeClipText(div.fullName || div.label)}: ${div.count} task (${div.done || 0} selesai)`}
                        >
                          <span className="div-chip-dot" style={{ background: div.color }} aria-hidden="true" />
                          <span className="div-chip-label">{normalizeClipText(div.label)}</span>
                          <span className="div-chip-count">
                            {div.count}
                          </span>
                        </button>
                      )
                    })}
                    {!isDivAll && (
                      <button
                        type="button"
                        className="div-chip-focus-btn"
                        onClick={() => {
                          if (typeof window !== 'undefined') {
                            if (activeDivList.length === 1 && window.__focusTeam) {
                              window.__focusTeam(activeDivList[0])
                            } else if (window.__resetFocus) {
                              window.__resetFocus()
                            } else if (window.__cam && window.__cam.reset) {
                              window.__cam.reset()
                            }
                          }
                        }}
                        title={activeDivList.length === 1 ? `Fokus kamera 3D ke pod ${normalizeClipText(activeDivision?.fullName || activeDivList[0])}` : 'Fokus kamera 3D ke gambaran kampus'}
                        aria-label={activeDivList.length === 1 ? `Fokus kamera 3D ke pod ${normalizeClipText(activeDivision?.fullName || activeDivList[0])}` : 'Fokus kamera 3D ke gambaran kampus'}
                      >
                        <span>{activeDivList.length === 1 ? 'Fokus Pod 3D ' : 'Fokus Kampus 3D '}<span aria-hidden="true">↗</span></span>
                      </button>
                    )}
                  </div>
                )}
                {/* Strip Preset Kombinasi Divisi */}
                {tasks && (
                  <div className="div-preset-strip" role="group" aria-label="Preset kombinasi divisi">
                    <span className="div-preset-strip-label">Preset Divisi:</span>
                    {allDivPresets.map((preset) => {
                      const isPresetOn = isDivisionPresetActive(preset.key, division, customDivPresets)
                      const stat = divPresetStats.find((s) => s.key === preset.key)
                      const count = stat ? stat.count : 0
                      return (
                        <div
                          key={preset.key}
                          className={`div-preset-chip${isPresetOn ? ' active' : ''}${preset.isCustom ? ' is-custom' : ''}`}
                          style={{ '--preset-color': preset.color }}
                        >
                          <button
                            type="button"
                            className="div-preset-chip-main"
                            onClick={() => handleDivPresetClick(preset.key)}
                            aria-pressed={isPresetOn}
                            title={preset.desc || preset.label}
                            aria-label={`Preset ${normalizeClipText(preset.label)}: ${count} task`}
                          >
                            <span className="div-preset-icon">{preset.icon}</span>
                            <span className="div-preset-label">{normalizeClipText(preset.label)}</span>
                            <span className="div-preset-count">{count}</span>
                          </button>
                          {preset.isCustom && (
                            <button
                              type="button"
                              className="div-preset-del-btn"
                              onClick={(e) => handleDeleteCustomDivPreset(preset.key, e)}
                              title={`Hapus preset kustom ${normalizeClipText(preset.label)}`}
                              aria-label={`Hapus preset kustom ${normalizeClipText(preset.label)}`}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      )
                    })}
                    <button
                      type="button"
                      className={`div-preset-add-btn${showDivPresetCreator ? ' active' : ''}`}
                      onClick={handleOpenDivPresetCreator}
                      title="Buat preset kombinasi divisi baru"
                      aria-label="Buat preset divisi baru"
                    >
                      <span>+ {isMultiDiv ? `Simpan (${activeDivList.length} Divisi)` : 'Preset Baru'}</span>
                    </button>
                  </div>
                )}

                {/* Panel Pembuat Preset Divisi Kustom */}
                {showDivPresetCreator && (
                  <div
                    className="div-preset-creator"
                    role="form"
                    aria-label="Form pembuatan preset divisi kustom"
                  >
                    <div className="div-preset-creator-header">
                      <span>🏢 Buat Preset Divisi Kustom</span>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '0 4px', height: 20, minWidth: 20 }}
                        onClick={() => setShowDivPresetCreator(false)}
                        aria-label="Tutup form preset divisi"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="div-preset-creator-row">
                      <input
                        type="text"
                        className="div-preset-input"
                        placeholder="Nama preset (mis. Mobile Squad, Core Stack…)"
                        aria-label="Nama preset divisi kustom"
                        value={divPresetFormName}
                        onChange={(e) => setDivPresetFormName(e.target.value)}
                        maxLength={24}
                        autoFocus
                      />

                      <div className="div-preset-icon-picker" role="group" aria-label="Pilih ikon preset divisi">
                        {DIVISION_PRESET_ICONS.map((icon) => (
                          <button
                            key={icon}
                            type="button"
                            className={`div-preset-icon-btn${divPresetFormIcon === icon ? ' active' : ''}`}
                            onClick={() => setDivPresetFormIcon(icon)}
                            aria-label={`Ikon ${normalizeClipText(icon)}`}
                          >
                            {icon}
                          </button>
                        ))}
                      </div>

                      <div className="div-preset-color-picker" role="group" aria-label="Pilih warna preset divisi">
                        {TAG_PALETTE.map((c) => (
                          <button
                            key={c}
                            type="button"
                            className={`div-preset-color-btn${divPresetFormColor === c ? ' active' : ''}`}
                            style={{ background: c, '--dot-color': c }}
                            onClick={() => setDivPresetFormColor(c)}
                            aria-label={`Warna ${normalizeClipText(c)}`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="div-preset-divisions-selector" role="group" aria-label="Pilih divisi untuk preset">
                      {TEAMS.map((team) => {
                        const isSelected = divPresetFormDivisions.includes(team.key)
                        return (
                          <button
                            key={team.key}
                            type="button"
                            className={`div-preset-division-toggle${isSelected ? ' selected' : ''}`}
                            onClick={() => {
                              setDivPresetFormDivisions((prev) =>
                                prev.includes(team.key) ? prev.filter((k) => k !== team.key) : [...prev, team.key]
                              )
                            }}
                            aria-pressed={isSelected}
                            aria-label={`Divisi ${normalizeClipText(team.shortName)}`}
                          >
                            <span className="div-selector-dot" style={{ background: team.color }} aria-hidden="true" />
                            <span>{team.shortName}</span>
                            {isSelected && <span aria-hidden="true">✓</span>}
                          </button>
                        )
                      })}
                    </div>

                    <div className="div-preset-creator-actions">
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ height: 24, padding: '0 8px', fontSize: 11 }}
                        onClick={() => setShowDivPresetCreator(false)}
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        className="btn"
                        style={{ height: 24, padding: '0 10px', fontSize: 11 }}
                        disabled={!divPresetFormName.trim() || divPresetFormDivisions.length === 0}
                        onClick={handleSaveCustomDivPreset}
                      >
                        Simpan Preset
                      </button>
                    </div>
                  </div>
                )}
              {/* Strip Filter Tag Kustom */}
              {tasks && tagCloud.length > 0 && (
                <div
                  className="task-tag-strip"
                  role="group"
                  aria-label="Filter berdasarkan tag task"
                  title={activeTags.length > 0 ? formatTagFilterSummary(selectedTag, tagMode) : undefined}
                >
                  <span className="task-tag-strip-label">Tag:</span>
                  <button
                    type="button"
                    className={`task-tag-chip${activeTags.length === 0 ? ' active' : ''}`}
                    onClick={(e) => handleTagClick('all', e)}
                    aria-pressed={activeTags.length === 0}
                    aria-label="Tampilkan semua tag"
                  >
                    Semua
                  </button>
                  {tagCloud.map((item) => {
                    const isAct = activeTags.includes(item.tag)
                    return (
                      <button
                        key={item.tag}
                        type="button"
                        className={`task-tag-chip${isAct ? ' active' : ''}`}
                        style={{ '--chip-accent': item.color, '--chip-text-color': item.textColor || CHIP_TEXT }}
                        onClick={(e) => handleTagClick(item.tag, e)}
                        aria-pressed={isAct}
                        title={`Filter task #${normalizeClipText(item.label)} (${item.count} task) — Shift+Klik untuk multi-pilih`}
                        aria-label={`Filter tag ${normalizeClipText(item.label)}: ${item.count} task`}
                      >
                        <span className="task-tag-chip-hash" aria-hidden="true">#</span>
                        <span className="task-tag-chip-name">{normalizeClipText(item.label)}</span>
                        <span className="task-tag-chip-count">{item.count}</span>
                      </button>
                    )
                  })}
                  {activeTags.length > 1 && (
                    <button
                      type="button"
                      className="task-tag-mode-btn"
                      onClick={toggleTagMode}
                      title={tagMode === 'all' ? 'Mode pencocokan: DAN (harus cocok semua tag). Klik untuk ganti ke ATAU' : 'Mode pencocokan: ATAU (cocok salah satu tag). Klik untuk ganti ke DAN'}
                      aria-label={`Ganti mode filter tag (saat ini ${tagMode === 'all' ? 'DAN' : 'ATAU'})`}
                    >
                      {tagMode === 'all' ? 'Mode: DAN' : 'Mode: ATAU'}
                    </button>
                  )}
                  {activeTags.length > 0 && (
                    <button
                      type="button"
                      className="task-tag-clear-btn"
                      onClick={(e) => handleTagClick('all', e)}
                      title="Reset filter tag"
                      aria-label="Reset filter tag"
                    >
                      ✕ Reset{activeTags.length > 1 ? ` (${activeTags.length})` : ''}
                    </button>
                  )}
                </div>
              )}
              {/* Strip Preset Kombinasi Tag */}
              {tasks && (
                <div className="task-preset-strip" role="group" aria-label="Preset kombinasi tag">
                  <span className="task-preset-strip-label">Preset:</span>
                  {presetStats.map((p) => {
                    const isAct = isPresetActive(p.key, selectedTag, customPresets)
                    if (p.isCustom) {
                      return (
                        <div
                          key={p.key}
                          className={`task-preset-chip is-custom${isAct ? ' active' : ''}`}
                          style={{ '--preset-color': p.color }}
                        >
                          <button
                            type="button"
                            className="task-preset-chip-main"
                            onClick={() => handlePresetClick(p.key)}
                            aria-pressed={isAct}
                            title={`${normalizeClipText(p.label)}: [${p.tags.map(t => '#' + normalizeClipText(t)).join(', ')}] — ${normalizeClipText(p.desc)} (${p.count} task)`}
                            aria-label={`Preset ${normalizeClipText(p.label)}: ${p.count} task`}
                          >
                            <span className="task-preset-icon" aria-hidden="true">{p.icon}</span>
                            <span className="task-preset-label">{normalizeClipText(p.label)}</span>
                            {p.count > 0 && <span className="task-preset-count">{p.count}</span>}
                          </button>
                          <button
                            type="button"
                            className="task-preset-del-btn"
                            onClick={(e) => handleDeleteCustomPreset(p.key, e)}
                            title={`Hapus preset kustom ${normalizeClipText(p.label)}`}
                            aria-label={`Hapus preset kustom ${normalizeClipText(p.label)}`}
                          >
                            ✕
                          </button>
                        </div>
                      )
                    }
                    return (
                      <button
                        key={p.key}
                        type="button"
                        className={`task-preset-chip${isAct ? ' active' : ''}`}
                        style={{ '--preset-color': p.color }}
                        onClick={() => handlePresetClick(p.key)}
                        aria-pressed={isAct}
                        title={`${normalizeClipText(p.label)}: [${p.tags.map(t => '#' + normalizeClipText(t)).join(', ')}] — ${normalizeClipText(p.desc)} (${p.count} task)`}
                        aria-label={`Preset ${normalizeClipText(p.label)}: ${p.count} task`}
                      >
                        <span className="task-preset-icon" aria-hidden="true">{p.icon}</span>
                        <span className="task-preset-label">{normalizeClipText(p.label)}</span>
                        {p.count > 0 && <span className="task-preset-count">{p.count}</span>}
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    className={`task-preset-add-btn${showPresetCreator ? ' active' : ''}`}
                    onClick={() => {
                      if (!showPresetCreator) {
                        setPresetFormName('')
                        if (activeTags.length > 0) {
                          setPresetFormTags([...activeTags])
                        } else if (tagCloud.length > 0) {
                          setPresetFormTags([tagCloud[0].tag])
                        } else {
                          setPresetFormTags([])
                        }
                      }
                      setShowPresetCreator(prev => !prev)
                      sfx.playSelect()
                    }}
                    title={activeTags.length > 0 ? `Simpan ${activeTags.length} tag aktif sebagai preset baru` : 'Buat preset kombinasi tag baru'}
                    aria-label="Buat preset tag baru"
                    aria-expanded={showPresetCreator}
                  >
                    <span>{showPresetCreator ? '✕ Tutup' : (activeTags.length > 0 ? `+ Simpan (${activeTags.length} tag)` : '+ Preset Baru')}</span>
                  </button>
                </div>
              )}
              {/* Creator Form Preset Kustom */}
              {tasks && showPresetCreator && (
                <form
                  className="task-preset-creator"
                  onSubmit={handleSaveCustomPreset}
                  aria-label="Form pembuatan preset tag kustom"
                >
                  <div className="task-preset-creator-header">
                    <span>✨ Simpan Preset Tag Kustom</span>
                    <button
                      type="button"
                      className="task-date-clear-btn"
                      onClick={() => setShowPresetCreator(false)}
                      title="Batal / Tutup (Esc)"
                      aria-label="Tutup form preset"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="task-preset-creator-row">
                    <input
                      type="text"
                      className="task-preset-input"
                      placeholder="Nama preset (misal: Cloud & Infra)..."
                      aria-label="Nama preset task kustom"
                      value={presetFormName}
                      onChange={(e) => setPresetFormName(e.target.value)}
                      maxLength={32}
                      autoFocus
                    />
                    <div className="task-preset-icon-picker" role="group" aria-label="Pilih ikon preset">
                      {PRESET_ICONS.slice(0, 8).map((ic) => (
                        <button
                          key={ic}
                          type="button"
                          className={`task-preset-icon-btn${presetFormIcon === ic ? ' active' : ''}`}
                          onClick={() => setPresetFormIcon(ic)}
                          aria-label={`Pilih ikon ${normalizeClipText(ic)}`}
                          aria-pressed={presetFormIcon === ic}
                        >
                          {ic}
                        </button>
                      ))}
                    </div>
                    <div className="task-preset-color-picker" role="group" aria-label="Pilih warna preset">
                      {TAG_PALETTE.slice(0, 6).map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={`task-preset-color-btn${presetFormColor === c ? ' active' : ''}`}
                          style={{ background: c, '--dot-color': c }}
                          onClick={() => setPresetFormColor(c)}
                          aria-label={`Pilih warna ${normalizeClipText(c)}`}
                          aria-pressed={presetFormColor === c}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="task-preset-tags-section">
                    <span className="task-tag-strip-label" style={{ marginBottom: 4, display: 'inline-block' }}>
                      Pilih Tag ({presetFormTags.length} dipilih):
                    </span>
                    <div className="task-preset-tags-selector" role="group" aria-label="Pilihan tag untuk preset">
                      {selectableTags.map((item) => {
                        const isSel = presetFormTags.includes(item.tag)
                        return (
                          <button
                            key={item.tag}
                            type="button"
                            className={`task-preset-tag-toggle${isSel ? ' selected' : ''}`}
                            onClick={() => {
                              setPresetFormTags((prev) =>
                                prev.includes(item.tag)
                                  ? prev.filter((t) => t !== item.tag)
                                  : [...prev, item.tag]
                              )
                            }}
                            aria-pressed={isSel}
                            aria-label={`Tag #${normalizeClipText(item.label)}`}
                          >
                            <span>#{item.label}</span>
                            {isSel && <span aria-hidden="true"> ✓</span>}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                  <div className="task-preset-creator-actions">
                    <button
                      type="button"
                      className="btn"
                      style={{ minHeight: 28, fontSize: 11 }}
                      onClick={() => setShowPresetCreator(false)}
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="btn primary"
                      style={{ minHeight: 28, fontSize: 11 }}
                      disabled={!presetFormName.trim() || presetFormTags.length === 0}
                    >
                      Simpan Preset
                    </button>
                  </div>
                </form>
              )}
                {viewMode === 'list' && (
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
                    {FILTERS.map(([k, l]) => <button type="button" key={k} className={'btn' + (filter === k ? ' primary' : '')} style={{ minHeight: 34, padding: '0 10px', fontSize: 12 }} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l} {count(k)}</button>)}
                  </div>
                )}
              </div>
              {err && <div id="tb-err" style={{ padding: '0 12px 8px' }}><div className="msg err" role="alert">Gagal memuat task. <button type="button" className="btn" onClick={() => load()}>Coba lagi</button></div></div>}
              {!tasks && !err && <div style={{ padding: '0 12px 12px' }} aria-busy="true"><div className="skeleton" role="status" aria-busy="true">Memuat task…</div></div>}
              {tasks && <div role="status" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>{`${list.length} task ditampilkan`}</div>}
              {tasks && list.length === 0 && <div style={{ padding: '0 12px 12px' }}><div className="skeleton" role="status">Tidak ada task yang cocok.</div></div>}

              {viewMode === 'kanban' && tasks && (
                totalKanbanTasks === 0 && q.trim() ? (
                  <div className="kanban-empty-board-banner" role="status">
                    <span className="kanban-empty-board-icon" aria-hidden="true">🔍</span>
                    <div className="kanban-empty-board-title">
                      Tidak ada task yang cocok dengan &ldquo;{q}&rdquo;
                    </div>
                    <div className="kanban-empty-board-sub">
                      Periksa kata kunci pencarian atau sesuaikan filter divisi dan tag aktif.
                    </div>
                    <button
                      type="button"
                      className="btn primary"
                      style={{ marginTop: 10, fontSize: 12, minHeight: 30 }}
                      onClick={() => {
                        setQ('')
                        searchInputRef.current?.focus()
                        sfx.playSelect()
                      }}
                    >
                      ✕ Bersihkan Pencarian
                    </button>
                  </div>
                ) : (
                  <div className="kanban-board-container" role="region" aria-label="Papan kanban sprint">
                    {KANBAN_COLUMNS.map(col => {
                      const colTasks = kanbanGroups[col.key] || []
                      const dist = computeColumnDistribution(colTasks.length, metrics.total)
                      const emptyState = getKanbanColumnSearchEmptyState(col.key, {
                        isSearching: Boolean(q.trim()),
                        columnLabel: col.label,
                      })
                      return (
                      <div
                        key={col.key}
                        className={`kanban-col${dragOverCol === col.key ? ' drag-over' : ''}`}
                        role="region"
                        aria-label={`Kolom ${normalizeClipText(col.label)}`}
                        style={{ '--col-color': col.color }}
                        onDragOver={(e) => handleDragOver(e, col.key)}
                        onDragLeave={(e) => handleDragLeave(e, col.key)}
                        onDrop={(e) => handleDrop(e, col.key)}
                      >
                        <div className="kanban-col-head" style={{ borderTop: `3px solid ${col.color}` }}>
                          <span className="kanban-col-icon" aria-hidden="true">{col.icon}</span>
                          <span className="kanban-col-title">{normalizeClipText(col.label)}</span>
                          <span className="kanban-col-count" style={{ background: col.bg, color: col.color }}>{colTasks.length}</span>
                        </div>
                        <div
                          className="kanban-col-dist-bar"
                          role="progressbar"
                          aria-label={`Distribusi kolom ${normalizeClipText(col.label)}: ${dist.pct}%`}
                          aria-valuenow={dist.pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          title={`${dist.count}/${dist.total} task (${dist.pct}%) di kolom ${normalizeClipText(col.label)}`}
                        >
                          <div
                            className="kanban-col-dist-fill"
                            style={{ width: `${dist.widthPct}%`, background: col.color }}
                          />
                        </div>
                        <div className="kanban-col-body">
                          {colTasks.length === 0 ? (
                            <div className="kanban-col-empty">
                              <span className="kanban-col-empty-icon" aria-hidden="true">{emptyState.icon}</span>
                              <span>{emptyState.text}</span>
                            </div>
                          ) : (
                            colTasks.map((t, idx) => {
                              const badges = getTaskCardBadges(t)
                              const isDragging = draggedTaskId === t.id
                              return (
                                <button
                                  key={`t-${normalizeClipText(t.id)}`}
                                  type="button"
                                  className={`kanban-card${isDragging ? ' is-dragging' : ''}`}
                                  data-dragging={isDragging ? 'true' : undefined}
                                  draggable={true}
                                  onDragStart={(e) => handleDragStart(e, t)}
                                  onDragEnd={handleDragEnd}
                                  onClick={() => {
                                    if (getTaskPriorityInfo(t.priority).key === 'urgent') sfx.playTaskUrgent()
                                    else sfx.playSelect()
                                    setSel(t)
                                  }}
                                  style={{
                                    borderLeft: `3px solid ${stLookup(t.status)[1] || col.color}`,
                                    animationDelay: `${Math.min(idx * 30, 240)}ms`,
                                  }}
                                  aria-label={`Task #${normalizeClipText(t.id)}: ${normalizeClipText(t.title)}`}
                                  title={`Buka task #${normalizeClipText(t.id)}: ${normalizeClipText(t.title)} (geser untuk pindah kolom)`}
                                >
                                  <div className="kanban-card-top">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                      <span className="kanban-card-id">#{normalizeClipText(t.id)}</span>
                                      {t.priority && badges.priority.key !== 'normal' && (
                                        <span
                                          className="kanban-priority-badge"
                                          style={{ color: badges.priority.color, background: badges.priority.bg }}
                                          title={`Prioritas: ${normalizeClipText(badges.priority.label)}`}
                                        >
                                          <span aria-hidden="true">{badges.priority.icon}</span>
                                          <span>{badges.priority.label}</span>
                                        </span>
                                      )}
                                    </div>
                                    {t.agent_id && (
                                      <span
                                        role="button"
                                        tabIndex={0}
                                        className="kanban-card-agent-btn"
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          if (typeof window !== 'undefined' && window.__focusAgent) {
                                            window.__focusAgent(t.agent_id)
                                          } else if (typeof window !== 'undefined' && window.__wfsSceneSelect) {
                                            window.__wfsSceneSelect(t.agent_id)
                                          }
                                        }}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' || e.key === ' ') {
                                            e.stopPropagation()
                                            e.preventDefault()
                                            if (typeof window !== 'undefined' && window.__focusAgent) {
                                              window.__focusAgent(t.agent_id)
                                            } else if (typeof window !== 'undefined' && window.__wfsSceneSelect) {
                                              window.__wfsSceneSelect(t.agent_id)
                                            }
                                          }
                                        }}
                                        title={`Fokus kamera 3D ke meja agen ${normalizeClipText(t.agent_id)}`}
                                        aria-label={`Fokus kamera 3D ke agen ${normalizeClipText(t.agent_id)}`}
                                      >
                                        <span aria-hidden="true">🎯</span>
                                        <span>{normalizeSecondary(t.agent_id)}</span>
                                      </span>
                                    )}
                                  </div>
                                  <div className="kanban-card-title">
                                    {getSearchMatchSegments(normalizeClipText(t.title), q).map((seg, i) =>
                                      seg.match ? (
                                        <mark key={i} className="kanban-search-highlight">
                                          {seg.text}
                                        </mark>
                                      ) : (
                                        seg.text
                                      )
                                    )}
                                  </div>
                                  <div className="kanban-card-meta">
                                    <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                                      <span className="kanban-role-badge" style={{ color: badges.roleColor }}>{badges.roleLabel}</span>
                                      {taskProjectLabel(t) && (
                                        <span className="kanban-project-badge" title={`Proyek: ${normalizeClipText(taskProjectLabel(t))}`}>{normalizeClipText(taskProjectLabel(t))}</span>
                                      )}
                                      {badges.tags.slice(0, 2).map((tg) => {
                                        const isTagAct = activeTags.includes(tg.tag)
                                        return (
                                          <span
                                            key={tg.tag}
                                            className={`kanban-tag-badge${isTagAct ? ' active' : ''}`}
                                            style={{ '--tag-color': tg.color, '--tag-text-color': tg.textColor || CHIP_TEXT }}
                                            title={`Filter berdasarkan tag #${normalizeClipText(tg.label)}`}
                                            role="button"
                                            tabIndex={0}
                                            aria-pressed={isTagAct}
                                            onClick={(e) => {
                                              e.stopPropagation()
                                              handleTagClick(tg.tag, e)
                                            }}
                                            onKeyDown={(e) => {
                                              if (e.key === 'Enter' || e.key === ' ') {
                                                e.stopPropagation()
                                                e.preventDefault()
                                                handleTagClick(tg.tag, e)
                                              }
                                            }}
                                            aria-label={`Filter task berdasarkan tag #${normalizeClipText(tg.label)}`}
                                          >
                                            <span aria-hidden="true">#</span>{tg.label}
                                          </span>
                                        )
                                      })}
                                      {badges.tags.length > 2 && (
                                        <span
                                          className="kanban-tag-badge-more"
                                          title={badges.tags.slice(2).map((tg) => `#${normalizeClipText(tg.label)}`).join(', ')}
                                          aria-label={`+${badges.tags.length - 2} tag lagi: ${badges.tags.slice(2).map((tg) => `#${normalizeClipText(tg.label)}`).join(', ')}`}
                                        >
                                          <span aria-hidden="true">+{badges.tags.length - 2}</span>
                                        </span>
                                      )}
                                      {badges.fileCount > 0 && (
                                        <span className="kanban-file-badge" title={`${badges.fileCount} file dihasilkan`} aria-label={`${badges.fileCount} file dihasilkan`}>
                                          <span aria-hidden="true">📁</span> {badges.fileCount}
                                        </span>
                                      )}
                                      {badges.hasReview && (
                                        <span className="kanban-qa-badge" title="Ada ulasan QA" aria-label="Ada ulasan QA">
                                          <span aria-hidden="true">💬</span> QA
                                        </span>
                                      )}
                                    </div>
                                    <span className="kanban-status-badge" style={{ color: stLookup(t.status)[1] || col.color }}>{stLookup(t.status)[0] || normalizeSecondary(t.status)}</span>
                                  </div>
                                </button>
                              )
                            })
                          )}
                          {dragOverCol === col.key && draggedTaskId && (
                            <div className="kanban-drop-slot" role="status" aria-label={`Lepas di kolom ${normalizeClipText(col.label)}`}>
                              <span aria-hidden="true">{col.icon}</span> Lepas untuk pindah ke {col.label}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ))}

              {viewMode === 'list' && tasks && (
                <div style={{ overflowY: 'auto', padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {list.map(t => {
                    const prio = getTaskPriorityInfo(t.priority)
                    const rowBadges = getTaskCardBadges(t)
                    return (
                      <button
                        key={`t-${normalizeClipText(t.id)}`}
                        type="button"
                        className="taskrow"
                        aria-label={`Task #${normalizeClipText(t.id)}: ${normalizeClipText(t.title)}`}
                        title={`Buka task #${normalizeClipText(t.id)}: ${normalizeClipText(t.title)}`}
                        onClick={() => {
                          if (getTaskPriorityInfo(t.priority).key === 'urgent') sfx.playTaskUrgent()
                          else sfx.playSelect()
                          setSel(t)
                        }}
                        style={{ borderLeft: `4px solid ${stLookup(t.status)[1] || UNKNOWN_STROKE}` }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.35 }}>
                            #{normalizeClipText(t.id)}{' '}
                            {getSearchMatchSegments(normalizeClipText(t.title), q).map((seg, i) =>
                              seg.match ? (
                                <mark key={i} className="kanban-search-highlight">
                                  {seg.text}
                                </mark>
                              ) : (
                                seg.text
                              )
                            )}
                          </div>
                          {t.priority && prio.key !== 'normal' && (
                            <span
                              className="kanban-priority-badge"
                              style={{ color: prio.color, background: prio.bg, flexShrink: 0 }}
                              title={`Prioritas: ${normalizeClipText(prio.label)}`}
                            >
                              <span aria-hidden="true">{prio.icon}</span> {prio.label}
                            </span>
                          )}
                        </div>
                        <div className="note">{normalizeSecondary(t.agent_id) ? (
                          <span
                            role="button"
                            tabIndex={0}
                            className="kanban-card-agent-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (typeof window !== 'undefined' && window.__focusAgent) window.__focusAgent(t.agent_id)
                              else if (typeof window !== 'undefined' && window.__wfsSceneSelect) window.__wfsSceneSelect(t.agent_id)
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.stopPropagation()
                                e.preventDefault()
                                if (typeof window !== 'undefined' && window.__focusAgent) window.__focusAgent(t.agent_id)
                                else if (typeof window !== 'undefined' && window.__wfsSceneSelect) window.__wfsSceneSelect(t.agent_id)
                              }
                            }}
                            title={`Fokus kamera 3D ke meja agen ${normalizeClipText(t.agent_id)}`}
                            aria-label={`Fokus kamera 3D ke agen ${normalizeClipText(t.agent_id)}`}
                          ><span aria-hidden="true">🎯</span> {normalizeSecondary(t.agent_id)}</span>
                        ) : 'unassigned'}{parseTaskTimestamp(t) ? <> · {formatTaskDate(t)}</> : null}</div>
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap', marginTop: 3 }}>
                          <span className="kanban-role-badge" style={{ color: rowBadges.roleColor }}>{rowBadges.roleLabel}</span>
                          {taskProjectLabel(t) && (
                            <span className="kanban-project-badge" title={`Proyek: ${normalizeClipText(taskProjectLabel(t))}`}>{normalizeClipText(taskProjectLabel(t))}</span>
                          )}
                          <span className="kanban-status-badge" style={{ color: stLookup(t.status)[1] || UNKNOWN_STROKE }}>{stLookup(t.status)[0] || normalizeSecondary(t.status)}</span>
                          {rowBadges.fileCount > 0 && (
                            <span className="kanban-file-badge" title={`${rowBadges.fileCount} file dihasilkan`} aria-label={`${rowBadges.fileCount} file dihasilkan`}>
                              <span aria-hidden="true">📁</span> {rowBadges.fileCount}
                            </span>
                          )}
                          {rowBadges.hasReview && (
                            <span className="kanban-qa-badge" title="Ada ulasan QA" aria-label="Ada ulasan QA">
                              <span aria-hidden="true">💬</span> QA
                            </span>
                          )}
                        </div>
                        {rowBadges.tags.length > 0 ? (
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center', marginTop: 3, flexWrap: 'wrap' }}>
                              {rowBadges.tags.slice(0, 3).map((tg) => {
                                const isTagAct = activeTags.includes(tg.tag)
                                return (
                                  <span
                                    key={tg.tag}
                                    className={`kanban-tag-badge${isTagAct ? ' active' : ''}`}
                                    style={{ '--tag-color': tg.color, '--tag-text-color': tg.textColor || CHIP_TEXT }}
                                    title={`Filter berdasarkan tag #${normalizeClipText(tg.label)}`}
                                    role="button"
                                    tabIndex={0}
                                    aria-pressed={isTagAct}
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleTagClick(tg.tag, e)
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.stopPropagation()
                                        e.preventDefault()
                                        handleTagClick(tg.tag, e)
                                      }
                                    }}
                                    aria-label={`Filter task berdasarkan tag #${normalizeClipText(tg.label)}`}
                                  >
                                    <span aria-hidden="true">#</span>{tg.label}
                                  </span>
                                )
                              })}
                              {rowBadges.tags.length > 3 && (
                                <span
                                  className="kanban-tag-badge-more"
                                  title={rowBadges.tags.slice(3).map((tg) => `#${normalizeClipText(tg.label)}`).join(', ')}
                                  aria-label={`+${rowBadges.tags.length - 3} tag lagi: ${rowBadges.tags.slice(3).map((tg) => `#${normalizeClipText(tg.label)}`).join(', ')}`}
                                >
                                  <span aria-hidden="true">+{rowBadges.tags.length - 3}</span>
                                </span>
                              )}
                            </div>
                          ) : null}
                      </button>
                    )
                  })}
                </div>
              )}
            </>
          )}
          <footer className="panel-footer-hints" role="note" aria-label="Petunjuk pintasan keyboard">
            <span className="hint-item"><kbd className="hint-kbd">Esc</kbd> {sel ? 'Kembali' : 'Tutup'}</span>
            <span className="hint-item"><kbd className="hint-kbd">T</kbd> Toggle Papan</span>
            <span className="hint-item"><kbd className="hint-kbd">/</kbd> Cari</span>
            <span className="hint-item"><kbd className="hint-kbd">D</kbd> Siklus Preset Divisi</span>
            {!sel && <span className="hint-item"><kbd className="hint-kbd">CSV/JSON</kbd> Ekspor</span>}
            {!sel && <span className="hint-item"><kbd className="hint-kbd">Shift+Klik</kbd> Multi-Tag</span>}
          </footer>
        </section>
      )}
    </>
  )
}
