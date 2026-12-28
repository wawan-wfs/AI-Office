import React, { useRef, useState, useEffect } from 'react'
import { normalizeClipText } from '../lib/clip.js'
import { normalizeSecondary } from '../lib/normalize_secondary.js' // siklus 579: satu sumber
import { IconClose, IconChat, IconUser } from './Icons'
import { getAgentCompetency } from '../scene/parts/agent_competencies.js'
import { TASK_STATUS_COLORS } from '../lib/task_status_colors.js'
import { ACCENT_BLUE, accentAlpha, amberAlpha, cyanAlpha, greenAlpha, whiteAlpha, AVATAR_TEXT, PANEL_SOFT_TEXT , PURE_TEXT, agentHexSafe} from '../lib/ui_palette.js'
import { resolveAgentId } from '../scene/parts/running_tasks.js'
import { findTeamByAgent } from '../scene/parts/team_spec.js'
import { agentLiveStatus, findAgentLiveEntry, agentLiveLevel, floorZonePrefix, FLOOR_ZONE_PREFIX, pollStateEqual } from '../scene/parts/agent_status.js'
import { normalizeTaskStatus } from '../scene/parts/projectboard_data.js' // siklus 802: satu sumber status
import { taskStatusLabel, taskStatusColor } from '../lib/task_status_colors.js'
import { dispatchTaskBoardEvent } from '../lib/taskboard_gate.js'
import { useModalFlag } from '../lib/modal'
import { api } from '../lib/api'
import { useDialogA11y, useEscapeClose, useVisibilityPoll } from '../lib/dialogA11y'

/* Siklus 515: field sekunder agent non-string (bentuk sah API) → aman sebagai
   React child; konsisten dgn normalizeSecondary TaskBoard/ShConsole. */
// Kartu Inspektur Agen Interaktif — Tampil saat agen 3D diklik di ruangan
export default function AgentInspector({ agent, onClose, onChatWith, onFocusFloor, onOpenConsole }) {
  // Siklus 529: badge lantai satu sumber + aman non-angka (objek bentuk sah API)
  const [live, setLive] = useState(null)
  // Lantai LIVE (siklus 142): dulu badge "Lokasi Lantai" statis dari agent.floor
  // (posisi MEJA saat scene build) — agen rapat (L1), makan siang kafe (L3),
  // jalan kampus, pulang tetap dilabeli lantai meja → tombol FOKUS membawa kamera
  // ke lantai kosong. Kini dibaca dari posisi karakter scene tiap polling.
  const [liveFloor, setLiveFloor] = useState(null)
  // Siklus 337: poll status live satu sumber via useVisibilityPoll (deps
  // [agent] — hook menangani gerbang visibilityState + refresh segera saat
  // tab kembali visible, paritas siklus 315-317). Poll tak jalan saat kartu
  // tertutup: read hanya di-pass bila agent ada — tetap aman, setState ke
  // state yang tak dirender saat kartu tertutup.
  useVisibilityPoll(() => {
    if (!agent) return
    const entry = findAgentLiveEntry(window.__agentData, agent && agent.name)
    const st = agentLiveStatus(entry)
    setLive(p => pollStateEqual(p, st) ? p : st)
    const lv = agentLiveLevel(entry)
    setLiveFloor(n => (n === lv ? n : lv))
  }, 1000)
  // Siklus 327: kartu inspektur wajib mendaftar di flag modal TERPUSAT
  // (useModalFlag) — sebelumnya satu-satunya overlay yang lolos: saat kartu
  // terbuka, shortcut global & orbit panah scene tetap jalan di balik kartu
  // (panel lain terbuka tersembunyi, kamera berputar di balik profil agen).
  useModalFlag(!!agent)
  // Siklus 334: satu sumber Escape (hook siklus 333) — dulu salinan inline
  // handler window keydown stopPropagation+onClose; kontrak stopPropagation
  // kini milik useEscapeClose.
  useEscapeClose(!!agent, onClose, { stopPropagation: true })
  // Siklus 580: kartu kini role=dialog + aria-modal (paritas panel lain). Fokus
  // awal ke tombol tutup & dikembalikan ke pemicu (klik agent 3D / dock) saat
  // tertutup. DUA ref: `cardRef` = elemen dialog (sumber focus-trap & aria),
  // `closeRef` = initialFocus. (Pelajaran: ref ke tombol membuat trap tak punya
  // akar → Tab lolos keluar dialog.)
  const cardRef = useRef(null)
  const closeRef = useRef(null)
  useDialogA11y({ open: !!agent, onClose, ref: cardRef, initialFocus: closeRef })

  // Siklus 802 — badge proyek & status readabel di kartu task aktif (parity
  // TaskBoard 797/798 / Dashboard 799 / TeamStats 800): task.project bisa id
  // numerik → lookup GET /projects; status mentah ('done') → label readabel
  // satu sumber task_status_colors. Fallback nilai mentah, tak pernah blank.
  // CATATAN: hook HARUS sebelum early return `if (!agent) return null`.
  const [projectNames, setProjectNames] = useState(null)
  useEffect(() => {
    if (!agent || projectNames) return
    let dead = false
    api('projects')
      .then(d => { if (!dead) setProjectNames(Array.isArray(d?.projects) ? d.projects : Array.isArray(d) ? d : []) })
      .catch(() => { if (!dead) setProjectNames([]) })
    return () => { dead = true }
  }, [agent, projectNames])

  if (!agent) return null

  const comp = getAgentCompetency(agent)
  const runningByAgent = window.__wfsRunningTasks?.byAgent || {}
  const agentGid = resolveAgentId(agent.name, window.__wfsAgentIdList)
  const activeTask = agentGid ? runningByAgent[agentGid] : null
  const resolveProjectLabel = (raw) => {
    if (!raw) return null
    const s = String(raw).trim()
    if (!s) return null
    if (!/^\d+$/.test(s)) return s
    const hit = (Array.isArray(projectNames) ? projectNames : []).find(p => String(p?.id) === s)
    return hit?.name ? String(hit.name) : s
  }
  const activeProjectLabel = resolveProjectLabel(activeTask?.project)
  const activeSt = activeTask ? normalizeTaskStatus(activeTask.status) : null
  const isFounder = comp.isFounder || agent.name === 'Wahyu FS'
  // Siklus 529: badge lantai satu sumber + aman non-angka (objek bentuk sah API)
  const floorBadge = liveFloor || agent.floor || (isFounder ? 3 : 1)
  // Siklus 611: fallback lantai statis delegasi floorZonePrefix (satu sumber
  // 377) — dulu label live hardcode template L-liveFloor + floorZoneName dan
  // fallback founder hardcode string L3-Executive. Bentuk sah API floor '3'
  // (string) dulu lolos `agent.floor` truthy lalu `floorZonePrefix('3')`
  // mengembalikan null → badge kosong; kini floorBadge dikoerce Number di
  // SATU titik dan kedua jalur memakai prefix yang sama.
  const floorBadgeNum = Number(floorBadge)
  const floorBadgeLabel = Number.isFinite(floorBadgeNum)
    ? floorZonePrefix(floorBadgeNum)
    : floorZonePrefix(floorBadge)
  const floorBadgeText = floorBadgeLabel
    || (isFounder ? floorZonePrefix(3) : 'Lantai tidak diketahui')

  return (
    <aside
      className="agent-inspector panel"
      ref={cardRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Profil ${normalizeClipText(agent.name)}`}
      style={{
        position: 'fixed',
        right: 18,
        top: 116,
        bottom: 'auto',
        width: 'min(330px, calc(100vw - 36px))',
        zIndex: 'var(--z-panel)',
        animation: 'fadeUp .25s cubic-bezier(0.16, 1, 0.3, 1) both',
      }}
    >
      <div className="ph" style={{ padding: '12px 14px', borderBottom: `1px solid ${whiteAlpha(0.08)}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: `linear-gradient(135deg, ${agentHexSafe(agent)}, ${accentAlpha(0.3)})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: AVATAR_TEXT,
              fontWeight: 800,
              fontSize: 16,
              boxShadow: `0 0 16px ${agentHexSafe(agent)}44`,
            }}
          >
            {agent.name ? normalizeSecondary(String(agent.name).slice(0, 2)).toUpperCase() : <IconUser size={18} />}
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: PURE_TEXT, letterSpacing: 0.3 }}>
              {normalizeSecondary(agent.name)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 500, marginTop: 1 }}>
              {normalizeSecondary(agent.role) || 'AI Specialist'}
            </div>
          </div>
        </div>
        <button type="button"
          className="x"
          ref={closeRef}
          onClick={onClose}
          aria-label="Tutup kartu agen"
          title="Tutup profil agen (Esc)"
          style={{ minWidth: 36, minHeight: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <IconClose size={16} />
        </button>
      </div>

      <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Status Chip & Lokasi Lantai */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div style={{ background: whiteAlpha(0.04), border: `1px solid ${whiteAlpha(0.06)}`, borderRadius: 12, padding: '8px 10px' }}>
            <span style={{ fontSize: 10, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', marginBottom: 3 }}>Status</span>
            {(() => {
              // Status live dari state machine scene; scene belum ada → Standby (bukan klaim palsu)
              const st = live || agentLiveStatus(null)
              return (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: st.hex, fontWeight: 600 }}>
                  <i style={{ width: 6, height: 6, borderRadius: '50%', background: st.hex, boxShadow: `0 0 8px ${st.hex}` }} />
                  {st.label}
                </div>
              )
            })()}
          </div>
          <button
            type="button"
            className="agent-floor-badge-btn"
            onClick={() => onFocusFloor && onFocusFloor(floorBadge)}
            title={`Fokus kamera ke Lantai ${normalizeClipText(floorBadge)}`}
            aria-label={`Fokus kamera ke Lantai ${normalizeClipText(floorBadge)}`}
            style={{
              background: whiteAlpha(0.04),
              border: `1px solid ${whiteAlpha(0.06)}`,
              borderRadius: 12,
              padding: '8px 10px',
              textAlign: 'left',
              cursor: onFocusFloor ? 'pointer' : 'default',
              transition: 'background .15s, border-color .15s',
              color: 'inherit',
              font: 'inherit',
            }}
            onMouseEnter={(e) => {
              if (onFocusFloor) {
                e.currentTarget.style.borderColor = 'var(--teal)'
                e.currentTarget.style.background = cyanAlpha(0.08)
              }
            }}
            onMouseLeave={(e) => {
              if (onFocusFloor) {
                e.currentTarget.style.borderColor = whiteAlpha(0.06)
                e.currentTarget.style.background = whiteAlpha(0.04)
              }
            }}
          >
            <span style={{ fontSize: 10, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: 0.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 }}>
              <span>Lokasi Lantai</span>
              {onFocusFloor && <span style={{ fontSize: 9, color: 'var(--teal)', fontWeight: 700 }} aria-hidden="true">FOKUS ↗</span>}
            </span>
            <div style={{ fontSize: 12, color: PURE_TEXT, fontWeight: 600 }}>
              {floorBadgeText}
            </div>
          </button>
        </div>

        {/* Live Active Task (bila ada task aktif yang dikerjakan) */}
        {activeTask && activeTask.id && activeTask.id !== '?' ? (
          <button
            type="button"
            className="agent-active-task-btn"
            onClick={() => {
              try {
                dispatchTaskBoardEvent('wfs-open-task-board', { taskId: activeTask.id, view: 'kanban' })
              } catch { /* ignore */ }
              onClose()
            }}
            title={`Buka task #${normalizeClipText(activeTask.id)} di Papan Kanban`}
            aria-label={`Mengerjakan Task #${normalizeClipText(activeTask.id)}: ${normalizeClipText(activeTask.title)}. Klik untuk buka detail di Papan Kanban.`}
            style={{
              textAlign: 'left',
              width: '100%',
              background: greenAlpha(0.08),
              border: `1px solid ${greenAlpha(0.25)}`,
              borderRadius: 12,
              padding: '10px 12px',
              cursor: 'pointer',
              color: 'inherit',
              font: 'inherit',
              transition: 'background .15s, border-color .15s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: 'var(--green)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--green)', boxShadow: '0 0 8px var(--green)' }} />
                Mengerjakan Task #{normalizeClipText(activeTask.id)}
              </div>
              {/* Siklus 802 — badge status readabel (parity kanban/list/panel lain). */}
              <span
                className="kanban-status-badge"
                style={{ color: taskStatusColor(activeSt) }}
                data-testid="agent-active-task-status"
              >
                {taskStatusLabel(activeSt) || normalizeClipText(activeTask.status)}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 12, color: PURE_TEXT, fontWeight: 600, lineHeight: 1.35, flex: 1, minWidth: 0 }}>
                {normalizeClipText(activeTask.title)}
              </div>
              {/* Siklus 802 — badge proyek readabel: id numerik → nama dari GET /projects. */}
              {activeProjectLabel ? (
                <span
                  className="kanban-project-badge"
                  style={{ flexShrink: 0 }}
                  title={`Proyek: ${normalizeClipText(activeProjectLabel)}`}
                  data-testid="agent-active-task-project"
                >
                  {normalizeClipText(activeProjectLabel)}
                </span>
              ) : null}
            </div>
          </button>
        ) : null}

        {/* Profil Kompetensi & Stack Teknologi */}
        <div style={{ background: whiteAlpha(0.03), border: `1px solid ${whiteAlpha(0.06)}`, borderRadius: 12, padding: '10px 12px' }}>
          <div style={{ fontSize: 10, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
            Kompetensi & Spesialisasi
          </div>
          <div style={{ fontSize: 12, color: PURE_TEXT, fontWeight: 600, marginBottom: 4 }}>
            {comp.domain}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.4, marginBottom: 8 }}>
            {comp.summary}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {comp.tags.map((tag) => (
              <span
                key={tag}
                style={{
                  fontSize: 10,
                  background: whiteAlpha(0.05),
                  border: `1px solid ${whiteAlpha(0.08)}`,
                  borderRadius: 6,
                  padding: '2px 7px',
                  color: PANEL_SOFT_TEXT,
                  fontWeight: 500,
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* AI Engine, Proyek & Sandbox */}
        <div style={{ background: whiteAlpha(0.03), border: `1px solid ${whiteAlpha(0.06)}`, borderRadius: 12, padding: '10px 12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>
            <span>Proyek</span>
            <span style={{ color: PURE_TEXT, fontWeight: 600 }}>WFS PROJECT</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>
            <span>Model AI</span>
            <span style={{ color: 'var(--teal)', fontWeight: 600 }}>OmniRoute / GLM-5</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-tertiary)' }}>
            <span>Runtime</span>
            <span style={{ color: PURE_TEXT, fontWeight: 500 }}>Docker Sandbox</span>
          </div>
        </div>

        {/* Quick Actions */}
        {isFounder && onOpenConsole && (
          <button
            type="button"
            className="btn"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              width: '100%',
              fontWeight: 700,
              background: amberAlpha(0.12),
              border: `1px solid ${amberAlpha(0.3)}`,
              color: TASK_STATUS_COLORS.running,
              borderRadius: 8,
              padding: '8px 12px',
            }}
            onClick={() => {
              onOpenConsole()
              onClose()
            }}
            title="Buka konsol manajemen proyek software house WFS"
            aria-label="Buka Konsol Software House"
          >
            <span aria-hidden="true">🖥️ </span>Buka Konsol Software House
          </button>
        )}

        <button
          type="button"
          className="btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            width: '100%',
            fontWeight: 600,
            background: whiteAlpha(0.05),
            border: `1px solid ${whiteAlpha(0.1)}`,
            color: PANEL_SOFT_TEXT,
          }}
          onClick={() => {
            const team = findTeamByAgent(agent.name)
            try {
              dispatchTaskBoardEvent('wfs-open-task-board', { view: 'kanban', division: team?.key || 'all' })
            } catch { /* ignore */ }
            onClose()
          }}
          title={`Buka papan sprint kanban untuk divisi ${normalizeClipText(findTeamByAgent(agent.name)?.name || agent.name)}`}
          aria-label={`Papan Kanban ${findTeamByAgent(agent.name)?.shortName ? `(${normalizeClipText(findTeamByAgent(agent.name).shortName)})` : ''}`}
        >
          <span aria-hidden="true">📋</span> Papan Kanban {findTeamByAgent(agent.name)?.shortName ? `(${normalizeClipText(findTeamByAgent(agent.name).shortName)})` : ''}
        </button>

        <button type="button"
          className="btn primary"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            width: '100%',
            fontWeight: 700,
          }}
          onClick={() => {
            if (onChatWith) onChatWith(agent)
            onClose()
          }}
          aria-label={`Buka Chat dengan ${agent.name ? normalizeSecondary(agent.name).split(' ')[0] || 'Agen' : 'Agen'}`}
        >
          <IconChat size={16} />
          Buka Chat dengan {agent.name ? normalizeSecondary(agent.name).split(' ')[0] || 'Agen' : 'Agen'}
        </button>
      </div>
    </aside>
  )
}
