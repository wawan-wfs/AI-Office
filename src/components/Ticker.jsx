import React, { useCallback, useEffect, useRef, useState } from 'react'
import { normalizeClipText } from '../lib/clip.js'
import { api } from '../lib/api'
import { clip } from '../lib/clip.js'
import { tickerPresenceSummary, sceneStateEqual, pollStateEqual, STATUS_HEX } from '../scene/parts/agent_status.js'
import { useVisibilityPoll } from '../lib/dialogA11y'

const OFFLINE_MSGS = [{ text: 'Gateway offline — mencoba lagi…', color: TASK_STATUS_COLORS.failed }]

import { taskStatusColor, taskStatusLabel, TASK_STATUS_COLORS } from '../lib/task_status_colors.js'
import { normalizeTaskStatus } from '../scene/parts/kanban_spec.js'
import { VIOLET_STATS , PURE_TEXT} from '../lib/ui_palette.js'
import { fmtUptime } from '../lib/uptime'

const FALLBACK = [{ text: 'Gateway belum terhubung — menunggu data…', color: TASK_STATUS_COLORS.pending }]
const COL = {
  done: taskStatusColor('done'),
  running: taskStatusColor('running'),
  failed: taskStatusColor('failed'),
  review: taskStatusColor('review'),
  pending: taskStatusColor('pending'),
}
// Titik badge kehadiran — delegasi STATUS_HEX agent_status.js (satu sumber
// dgn chip HUD & scene, siklus 383):
const STATUS_DOT = STATUS_HEX

// Ticker berisi data NYATA dari gateway (task, agent, resource host).
// Ticker live: lemaribaca screen reader diperbarui via region aria-live polite
// (TICKER_LIVE), sementara track animasi (marquee visual) aria-hidden penuh —
// teks bergerak tidak dibacakan, status terbaru tetap diumumkan tiap refresh.
// Prop opsional `conn` = badge koneksi dari connection_spec (shape sama dgn chip
// HUD: { state, label, detail, tone }) — dirender sebagai chip statis di tepi
// kiri pita, sejajar info gateway yang sudah ada di HUD.
export default function Ticker({ conn }) {
  const [msgs, setMsgs] = useState(FALLBACK)
  // Siklus 149: kehadiran agen LIVE dari scene (window.__agentData) — polling
  // 1 dtk tanpa timer baru terpisah (pola FloorNavigator siklus 143). null =
  // scene belum siap / 0 agen → baris disembunyikan (bukan teks kosong palsu).
  const [presence, setPresence] = useState(null)

  // Siklus 337: poll presence satu sumber via useVisibilityPoll.
  let v
  useVisibilityPoll(() => setPresence(p => sceneStateEqual(p, (v = tickerPresenceSummary(window.__agentData))) ? p : v), 1000)

  // Siklus 337: poll API ticker satu sumber via useVisibilityPoll. Guard
  // out-of-order (pola TaskBoard siklus 131) via ref di level komponen:
  // poll #2 menyusul saat #1 menggantung → batch LAMA tak menimpa batch
  // BARU, kegagalan batch basi tak menampilkan "Gateway offline" palsu.
  const apiRid = useRef(0)
  const apiStop = useRef(false)
  useEffect(() => { apiStop.current = false; return () => { apiStop.current = true } }, [])
  // Siklus 805 — peta id→nama proyek (GET /projects): field task.project bisa
  // berupa id numerik ('6') sementara nama readabel ada hanya di /projects.
  // Gagal/empty map → id tampil apa adanya (fallback nilai mentah, tak pernah blank).
  const projectNames = useRef(null)
  const resolveProjectLabel = (raw) => {
    if (!raw) return null
    const s = String(raw).trim()
    if (!s) return null
    if (!/^\d+$/.test(s)) return s
    const arr = Array.isArray(projectNames.current) ? projectNames.current : []
    const hit = arr.find(p => String(p?.id) === s)
    return hit?.name ? String(hit.name) : s
  }
  const load = useCallback(async () => {
    const my = ++apiRid.current
    try {
      const [t, a, s] = await Promise.all([api('tasks'), api('agents'), api('status')])
      if (apiStop.current || my !== apiRid.current) return
      // Siklus 805: nama proyek diambil sekali (best-effort), tak blokir ticker.
      if (projectNames.current == null) {
        api('projects').then(d => {
          const arr = Array.isArray(d?.projects) ? d.projects : Array.isArray(d) ? d : []
          if (arr.length) projectNames.current = arr
        }).catch(() => {})
      }
      const agents = Array.isArray(a) ? a : (a.agents || [])
        const name = Object.fromEntries(agents.map(x => [x.id, x.name]))
        const tasks = t.tasks || []
        const out = []
        const cnt = {}
        // Siklus 599: status ternormalisasi satu sumber (paritas 586-598) —
        // sinonim sah ('in_progress'/'Done'/'error') ikut terhitung/diwarnai,
        // bukan baris teks status mentah tanpa warna.
        tasks.forEach(x => { const st = normalizeTaskStatus(x.status); cnt[st] = (cnt[st] || 0) + 1 })
        out.push({ text: `${tasks.length} task · ${cnt.done || 0} done · ${cnt.running || 0} running · ${cnt.pending || 0} pending · ${cnt.failed || 0} failed · ${cnt.review || 0} review`, color: taskStatusColor('review') || PURE_TEXT })
        tasks.slice(-8).reverse().forEach(x => {
          const st = normalizeTaskStatus(x.status)
          const proj = resolveProjectLabel(x.project)
          return out.push({
            text: `${x.agent_id ? clip(normalizeClipText(name[x.agent_id] || x.agent_id), 24) : 'Tanpa agen'} — ${clip(normalizeClipText(x.title), 48)}${proj ? ` · ${clip(proj, 20)}` : ''} [${taskStatusLabel(st) || st}]`,
            color: COL[st] || PURE_TEXT,
          })
        })
        // Siklus 777: notice truncation — daftar task terbaru ticker memakai
        // slice(-8); saat total > 8, task lebih lama hilang diam-diam. Baris
        // notice eksplisit (pola guard 772-776) agar jumlah penuh terlihat.
        if (tasks.length > 8) out.push({ text: `Menampilkan 8 task terbaru dari ${tasks.length} — sisanya di papan kanban`, color: PURE_TEXT })
        // Siklus 759: jumlah agen task engine (agents di /api/status) ikut
        // ticker — paritas chip SysMeter 'N agen task engine' (siklus 524 &
        // chip agen). Non-finite/null → baris dilewati; negatif di-clamp 0.
        if (s && s.agents != null && Number.isFinite(Number(s.agents))) out.push({ text: `Host ${Math.max(0, Math.round(Number(s.agents)))} agen task engine`, color: VIOLET_STATS })
        // Siklus 755: CPU% (cpu_pct) ikut ticker — paritas chip SysMeter 754 &
        // papan 3D 545. None (poll pertama delta /proc/stat belum siap) → CPU
        // dilewati (bukan 'CPU None%'); non-finite juga dilewati (anti-poisoning).
        if (s && s.cpu_pct != null && Number.isFinite(Number(s.cpu_pct))) out.push({ text: `Host CPU ${Number(s.cpu_pct)}%`, color: VIOLET_STATS })
        // Siklus 756: NET throughput (net_rx_mb_s/net_tx_mb_s) ikut ticker —
        // paritas strip HOST papan 3D 544 & footer sysdash 554: rx+tx ≥1 MB/s →
        // 'N.NM', <1 → KB. rx/tx tak valid/negatif → baris NET dilewati (tanpa
        // 'NET NaN'; negatif di-clamp 0, paritas papan).
        // null khususnya dikecualikan (Number(null)=0 → baris 'NET 0K' palsu).
        const hasRx = s && s.net_rx_mb_s != null && Number.isFinite(Number(s.net_rx_mb_s))
        const hasTx = s && s.net_tx_mb_s != null && Number.isFinite(Number(s.net_tx_mb_s))
        if (hasRx && hasTx) {
          const mb = Math.max(0, Number(s.net_rx_mb_s)) + Math.max(0, Number(s.net_tx_mb_s))
          out.push({ text: `Host NET ${mb >= 1 ? mb.toFixed(1) + 'M' : Math.max(0, Math.round(mb * 1024)) + 'K'}`, color: VIOLET_STATS })
        }
        // Siklus 757: UPTIME (uptime_s) ikut ticker — paritas chip SysMeter
        // (fmtUptime lib 753) & papan 3D 'UP Nd' (551). Formatter satu sumber
        // lib/uptime (menangani null/non-finite → '—'), tapi baris UP hanya
        // ditambahkan bila hasil valid — teks fallback '—' tidak dikirim
        // (tanpa 'Host UP —' saat uptime belum tersedia).
        // Siklus 758: LOAD average (load, 1-mnt /proc/loadavg) ikut ticker —
        // paritas chip SysMeter ⚡ & papan 3D (546). Non-finite/null → baris
        // dilewati (tanpa 'Load None'); negatif di-clamp 0.
        if (s && s.load != null && Number.isFinite(Number(s.load))) out.push({ text: `Host LOAD ${Math.max(0, Number(s.load)).toFixed(2)}`, color: VIOLET_STATS })
        // Siklus 761: jumlah agen dgn API key kustom (custom_cfg, gateway sum
        // load_cfg key) ikut ticker — paritas segmen CFG papan 3D (552) & footer
        // sysdash (552). Non-finite/null → baris dilewati (tanpa 'CFG NaN');
        // negatif di-clamp 0, pecahan di-round.
        if (s && s.custom_cfg != null && Number.isFinite(Number(s.custom_cfg))) out.push({ text: `Host CFG ${Math.max(0, Math.round(Number(s.custom_cfg)))} agen custom`, color: VIOLET_STATS })
        const upTxt = fmtUptime(s && s.uptime_s)
        if (upTxt && upTxt !== '—') out.push({ text: `Host UP ${upTxt}`, color: VIOLET_STATS })
        // Siklus 760: baris RAM/disk dibagi dua agar paritas papan — papan 3D
        // menampilkan MEM sebagai persen terpakai (545) & DISK persen (host-
        // segments), bukan angka mentah; Ticker lama melukis '4200/8000 MB'
        // (available, bukan terpakai — label menyesatkan) dlm satu baris panjang.
        const tot = s && Number(s.mem_total_mb), av = s && Number(s.mem_available_mb)
        if (tot > 0 && av != null && Number.isFinite(av)) {
          const pct = Math.min(99, Math.max(1, Math.round(100 * (tot - av) / tot)))
          out.push({ text: `Host RAM terpakai ${pct}% (${normalizeClipText(tot - av)}/${normalizeClipText(tot)} MB)`, color: VIOLET_STATS })
        }
        const dT = s && Number(s.disk_total_gb), dU = s && Number(s.disk_used_gb)
        if (dT > 0 && dU != null && Number.isFinite(dU)) {
          const pct = Math.min(99, Math.max(1, Math.round(100 * dU / dT)))
          out.push({ text: `Host DISK terpakai ${pct}% (${normalizeClipText(dU)}/${normalizeClipText(dT)} GB)`, color: VIOLET_STATS })
        }
      if (!apiStop.current && my === apiRid.current) setMsgs(p => pollStateEqual(p, out) ? p : out)
    } catch {
      if (!apiStop.current && my === apiRid.current) setMsgs(p => pollStateEqual(p, OFFLINE_MSGS) ? p : OFFLINE_MSGS)
    }
  }, [])
  useVisibilityPoll(load, 20000)

  const list = [...msgs, ...msgs]
  const liveText = [conn && normalizeClipText(conn.label), ...msgs.map(m => m.text)].filter(Boolean).join(' · ')
  const livePresence = presence ? presence.map(s => `${normalizeClipText(s.count)} ${normalizeClipText(s.label)}`).join(' · ') : null
  return (
    <>
      <div id="ticker-live" role="status" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>{[livePresence, liveText].filter(Boolean).join(' · ')}</div>
      <div className="ticker" role="presentation" aria-hidden="true">
        {presence && presence.length > 0 && (
          <span className="ticker-presence" role="presentation">
            {presence.map((s) => (
              <span key={s.key} className="ticker-presence-item">
                {!s.first && <span className="ticker-presence-sep" aria-hidden="true">·</span>}
                <i style={{ background: STATUS_DOT[s.key] }} aria-hidden="true" />
                {normalizeClipText(s.count)} {normalizeClipText(s.label)}
              </span>
            ))}
          </span>
        )}
        {conn && (
          <span
            className={`ticker-conn ticker-conn-${conn.tone || 'ok'}`}
            role="status"
            title={normalizeClipText(conn.detail)}
            aria-label={normalizeClipText(conn.detail)}
          >
            <i aria-hidden="true" />
            <span>{normalizeClipText(conn.label)}</span>
          </span>
        )}
        <div className="ticker-window"><div className="track">
          {list.map((m, i) => {
            // Dua salinan track (efek marquee); key harus unik antar salinan
            // supaya tidak ada peringatan React "duplicate key" tiap render.
            const k = i < msgs.length ? 'f' + i : 's' + (i - msgs.length)
            return <span key={k} style={{ color: m.color }} aria-hidden="true">▸ {m.text}</span>
          })}
        </div></div>
      </div>
    </>
  )
}
