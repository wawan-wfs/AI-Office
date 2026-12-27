import React, { useState, useRef, useEffect } from 'react'
import { fmtMicroUSD } from '../lib/format_time.js'
import { fetchWithTimeout } from '../lib/fetch_timeout.js' // siklus 505: satu sumber jaringan dgn deadline
import { normalizeClipText } from '../lib/clip.js'
import { normalizeSecondary } from '../lib/normalize_secondary.js' // siklus 579: satu sumber
import { normalizeTaskStatus } from '../scene/parts/projectboard_data.js' // siklus 601: satu sumber status
import { taskStatusLabel } from '../lib/task_status_colors.js' // siklus 610: label status satu sumber (373)

// Siklus 518 — ANTI-POISONING: field non-string (bentuk sah API) dirender
// mentah sebagai React child → "Objects are not valid as a React child"
// atau "[object Object]". Normalisasi konsisten dgn siklus 512-515.
// Normalisasi delegasi satu sumber (siklus 579) — perilaku lokal sebelumnya
// (NaN → '') diambil alih lib: NaN dirender 'NaN' vs ''. Perbedaan kosmetik
// pada field angka tak-valid; konsistensi lintas komponen lebih penting.

const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/
const SAFE_NUMBER = /^[0-9]{1,10}$/

function readableError(error) {
  if (error?.name === 'AbortError') return 'Permintaan dibatalkan.'
  if (error?.name === 'TimeoutError') return 'Gateway tidak merespons (deadline terlampaui) — coba lagi.'
  return String(error?.message || 'Layanan tidak dapat dihubungi.').slice(0, 180)
}

/**
 * Authenticated Phase 5 project control surface. No fake metrics, no local
 * token storage, and never sends bearer tokens to legacy gateway endpoints.
 */
export default function SecureProjectPanel() {
  const [expanded, setExpanded] = useState(false)
  const [project, setProject] = useState('')
  const [token, setToken] = useState('')
  const [taskId, setTaskId] = useState('')
  const [briefTitle, setBriefTitle] = useState('')
  const [briefText, setBriefText] = useState('')
  const [codeRole, setCodeRole] = useState('backend')
  const [jobs, setJobs] = useState(null)
  const [budget, setBudget] = useState(null)
  const [events, setEvents] = useState(null)
  const [evidence, setEvidence] = useState(null)
  const [previewCheck, setPreviewCheck] = useState(null)
  const [invoiceCheck, setInvoiceCheck] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // Siklus 812 — a11y state validasi: field mana yang menyebabkan error
  // terakhir ('project'|'token'|'taskId'|'title'|'brief'|null). Input
  // terkait menerima aria-invalid + aria-describedby ke alert, paritas
  // TaskModal 85 (aria-invalid) & ShConsole 486 (aria-busy).
  const [errorField, setErrorField] = useState(null)
  const fail = (field, msg) => { setErrorField(field); setError(msg) }
  const [notice, setNotice] = useState('')
  const pending = useRef(null)
  const actInFlight = useRef(false) // siklus 497: lock ref reentrancy act()
  const briefKey = useRef(null)

  useEffect(() => () => pending.current?.abort(), [])

  const close = () => {
    pending.current?.abort()
    briefKey.current = null
    setToken('')
    setBriefTitle('')
    setBriefText('')
    setJobs(null)
    setBudget(null)
    setEvents(null)
    setEvidence(null)
    setPreviewCheck(null)
    setInvoiceCheck(null)
    setError('')
    setNotice('')
    setBusy(false)
    setExpanded(false)
  }

  const request = async (suffix, method = 'GET', ctrl, body = null, extraHeaders = {}) => {
    const base = '/api/v4/projects/' + encodeURIComponent(project)
    // siklus 505: fetchWithTimeout — satu sumber jaringan dgn deadline transport
    // (TimeoutError ≤ 2× deadline) + abort pemanggil tetap menang. Kontrak lama
    // utuh: credentials omit, cache no-store, headers auth + Idempotency-Key.
    const response = await fetchWithTimeout(base + suffix, {
      method, credentials: 'omit', cache: 'no-store', signal: ctrl.signal, timeoutMs: 20000,
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}), ...extraHeaders },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    if (!response.ok) {
      throw new Error(response.status === 401 ? 'Token tidak valid atau telah kedaluwarsa.'
        : response.status === 404 ? 'Proyek tidak ditemukan atau akses ditolak.'
        : 'Server mengembalikan HTTP ' + response.status)
    }
    return response.json()
  }

  const act = async (kind, value) => {
    if (!SAFE_ID.test(project)) { fail('project', 'Project ID tidak valid — masukkan ID sah, lalu bearer token dari operator.'); return }
    if (token.length < 20) { fail('token', 'Masukkan bearer token dari operator yang sah (project ID sudah terisi).'); return }
    if (kind === 'create' && (briefTitle.trim().length < 3 || briefText.trim().length < 30 ||
      briefTitle.length > 120 || briefText.length > 12000)) {
      fail(briefTitle.trim().length < 3 || briefTitle.length > 120 ? 'title' : 'brief',
        'Judul minimal 3 karakter dan brief minimal 30 karakter (maks. 12.000).')
      return
    }
    if (kind === 'enqueue' && !SAFE_NUMBER.test(taskId)) {
      fail('taskId', 'Task ID harus berupa angka.')
      return
    }
    if (actInFlight.current) return // siklus 497: lock dobel klik — abort ctrl lama tak menahan POST baru
    actInFlight.current = true
    pending.current?.abort()
    const ctrl = new AbortController()
    pending.current = ctrl
    setBusy(true)
    setError('')
    setErrorField(null)
    setNotice('')
    try {
      if (kind === 'refresh') {
        // Siklus 812: 'refresh' tidak punya cabang — hanya memuat jobs/budget/events.
      } else if (kind === 'create') {
        if (!briefKey.current) {
          if (typeof crypto?.randomUUID !== 'function') {
            throw new Error('Browser tidak menyediakan ID aman; gunakan koneksi HTTPS.')
          }
          briefKey.current = 'brief-' + crypto.randomUUID()
        }
        const result = await request('/briefs', 'POST', ctrl, {
          title: briefTitle.trim(), brief: briefText.trim(), role: codeRole,
        }, { 'Idempotency-Key': briefKey.current })
        briefKey.current = null
        setTaskId(String(result.task_id))
        setNotice('Brief tersimpan sebagai task #' + normalizeSecondary(result.task_id) +
          ', job ' + normalizeSecondary(result.job_id) + '. Menunggu worker terotorisasi & Docker QA; preview belum dipublikasikan.')
      } else if (kind === 'enqueue') {
        const result = await request('/tasks/' + encodeURIComponent(taskId) + '/enqueue', 'POST', ctrl)
        setNotice('Task masuk antrean: ' + normalizeSecondary(result.job_id) + '. Belum berarti sedang dieksekusi.')
      } else if (kind === 'evidence') {
        if (!SAFE_ID.test(value)) throw new Error('Job ID tidak valid.')
        const result = await request('/jobs/' + encodeURIComponent(value) + '/artifacts', 'GET', ctrl)
        setEvidence(result)
        setNotice('Manifest QA terverifikasi untuk job ' + normalizeSecondary(value) + '. Tidak berarti preview aplikasi aktif.')
      } else if (kind === 'preview') {
        const result = await request('/preview/api/health', 'GET', ctrl)
        setPreviewCheck(result)
        setNotice('Healthcheck berasal dari backend preview yang diizinkan operator.')
      } else if (kind === 'invoice') {
        const result = await request('/billing/reconciliation', 'GET', ctrl)
        setInvoiceCheck(result)
        setNotice('Audit invoice hanya memeriksa bukti lokal; tidak membuktikan tagihan provider resmi.')
      } else if (kind === 'cancel') {
        if (!SAFE_ID.test(value)) throw new Error('Job ID tidak valid.')
        const result = await request('/jobs/' + encodeURIComponent(value) + '/cancel', 'POST', ctrl)
        setNotice('Permintaan pembatalan tersimpan: ' + normalizeSecondary(result.status))
      }
      const [j, b, e] = await Promise.all([
        request('/jobs', 'GET', ctrl),
        request('/budget', 'GET', ctrl),
        request('/events', 'GET', ctrl),
      ])
      if (!ctrl.signal.aborted) {
        setJobs(j.jobs)
        setBudget(b)
        setEvents(e.events)
      }
    } catch (e) {
      if (!ctrl.signal.aborted) setError(readableError(e))
    } finally {
      if (pending.current === ctrl) {
        pending.current = null
        setBusy(false)
      }
      actInFlight.current = false // siklus 497: lock dilepas di semua jalur
    }
  }

  return (
    <section className="wfs-secure-panel" aria-label="Kontrol proyek terautentikasi">
      <div className="wfs-secure-heading">
        <div>
          <strong>WFS Secure Control</strong>
          <small>Brief coding, QA artifact, preview inspection & billing audit · backend nyata · Phase 7</small>
        </div>
        <button type="button" className="btn" onClick={() => expanded ? close() : setExpanded(true)}
          aria-expanded={expanded} aria-controls="wfs-secure-body">
          {expanded ? 'Tutup & hapus token' : 'Buka kontrol proyek'}
        </button>
      </div>
      {expanded && (
        <div id="wfs-secure-body" className="wfs-secure-body">
          <p className="wfs-secure-note">Token hanya digunakan selama panel terbuka, tidak disimpan di browser.
            Jalur API lama sengaja ditutup dalam mode aman. Status offline bukan simulasi agent.</p>
          <div className="wfs-secure-inputs">
            <label>Project ID
              <input aria-label="Project ID terautentikasi" autoComplete="off" value={project}
                aria-invalid={errorField === 'project' ? 'true' : undefined}
                aria-describedby={errorField === 'project' ? 'wfs-secure-err' : undefined}
                onChange={e => setProject(e.target.value)} placeholder="project-001" />
            </label>
            <label>Bearer token
              <input type="password" aria-label="Bearer token operator" autoComplete="off"
                spellCheck={false} value={token}
                aria-invalid={errorField === 'token' ? 'true' : undefined}
                aria-describedby={errorField === 'token' ? 'wfs-secure-err' : undefined}
                onChange={e => setToken(e.target.value)}
                placeholder="Token dari operator lokal" />
            </label>
            <button type="button" className="btn" onClick={() => act('refresh')} disabled={busy}>
              {busy ? 'Menghubungkan…' : 'Muat data nyata'}
            </button>
          </div>
          <div className="wfs-secure-brief">
            <strong>Buat aplikasi dari brief</strong>
            <p>Hanya Python backend yang dapat diantrekan saat worker QA telah disetujui. Pembuatan file, pengujian Docker dan publikasi preview adalah tahap terpisah, bukan simulasi instan.</p>
            <label>Judul tugas
              <input aria-label="Judul brief coding" value={briefTitle} maxLength={120}
                aria-invalid={errorField === 'title' ? 'true' : undefined}
                aria-describedby={errorField === 'title' ? 'wfs-secure-err' : undefined}
                onChange={e => { briefKey.current = null; setBriefTitle(e.target.value) }} placeholder="API inventori dengan tes unittest" />
            </label>
            <label>Instruksi aplikasi
              <textarea aria-label="Instruksi brief coding" value={briefText} maxLength={12000}
                aria-invalid={errorField === 'brief' ? 'true' : undefined}
                aria-describedby={errorField === 'brief' ? 'wfs-secure-err' : undefined}
                onChange={e => { briefKey.current = null; setBriefText(e.target.value) }} rows={4}
                placeholder="Jelaskan fitur API, format data dan kebutuhan tes objektif…" />
            </label>
            <div className="wfs-secure-brief-footer">
              <label>Agent
                <select aria-label="Peran coding" value={codeRole}
                  onChange={e => { briefKey.current = null; setCodeRole(e.target.value) }}>
                  <option value="backend">Python Backend</option>
                  <option value="backend2">Python Backend 2</option>
                </select>
              </label>
              <button type="button" className="btn" disabled={busy} onClick={() => act('create')}>
                Buat task & antrekan
              </button>
            </div>
          </div>
          {/* Siklus 812 — alert diberi id: input field bermasalah dirujuk via
              aria-describedby (pola TaskModal tm-err) — screen reader membacakan
              error kontekstual, bukan alert mengambang tanpa asosiasi. */}
          {error && <p id="wfs-secure-err" className="wfs-secure-error" role="alert">{error}</p>}
          {notice && <p className="wfs-secure-notice" role="status">{notice}</p>}
          {budget && <div className="wfs-secure-budget" aria-label="Budget proyek">
            <b>{budget.approved ? 'Approved' : 'Belum disetujui'}</b>
            <span>Cap: {normalizeSecondary(fmtMicroUSD(budget.cap_microusd) ?? '—')} µUSD</span>
            <span>Sisa: {normalizeSecondary(fmtMicroUSD(budget.remaining_microusd) ?? '—')} µUSD</span>
          </div>}
          {jobs !== null && <div className="wfs-secure-inspector" aria-label="Inspeksi backend nyata">
            <div>
              <button type="button" className="btn" onClick={() => act('preview')} disabled={busy}>
                Periksa preview read-only
              </button>
              <button type="button" className="btn" onClick={() => act('invoice')} disabled={busy}>
                Audit invoice proyek
              </button>
            </div>
            {previewCheck && <p role="status">
              Preview health: {normalizeSecondary(previewCheck.ok ? 'server terhubung' : 'server belum sehat')}.
              Ini bukan preview kode AI yang baru dibuat.
            </p>}
            {invoiceCheck && <p role="status">
              Rekonsiliasi lokal: {normalizeSecondary(invoiceCheck.matched)} cocok;
              {' '}{normalizeSecondary(invoiceCheck.requires_review)} butuh pemeriksaan.
              Invoice provider resmi: {normalizeSecondary(invoiceCheck.provider_invoice_verified ? 'terverifikasi' : 'belum diverifikasi')}.
            </p>}
            {evidence && <div aria-label="Manifest QA terverifikasi">
              <strong>Hasil QA: {normalizeSecondary(evidence.tests_passed)} tes lulus</strong>
              {Array.isArray(evidence.files) && evidence.files.map((f, fi) => {
                // Siklus 572: path/sha256 dari manifest API bisa berupa objek
                // bentuk sah → '[object Object]' di UI + duplicate key React.
                const fpath = normalizeSecondary(f && f.path)
                const fsha = normalizeSecondary(f && f.sha256)
                return (
                  <p key={`qa-${fi}-${fpath || fsha || 'file'}`}><code>{fpath}</code> · SHA256: <code>{fsha}</code></p>
                )
              })}
            </div>}
          </div>}
          {jobs !== null && (
            <>
              <div className="wfs-secure-queue-head">
                <strong>Job database ({jobs.length})</strong>
                <div className="wfs-secure-enqueue">
                  <input aria-label="Task ID numerik" value={taskId}
                    aria-invalid={errorField === 'taskId' ? 'true' : undefined}
                    aria-describedby={errorField === 'taskId' ? 'wfs-secure-err' : undefined}
                    onChange={e => setTaskId(e.target.value)} placeholder="Task ID" />
                  <button type="button" className="btn" onClick={() => act('enqueue')} disabled={busy}>Enqueue</button>
                </div>
              </div>
              <div className="wfs-secure-jobs" aria-label="Daftar antrean nyata">
                {jobs.length === 0 && <p role="status">Belum ada job pada proyek ini.</p>}
                {jobs.slice(0, 20).map(job => (
                  <div key={`job-${normalizeClipText(job.id)}`} className="wfs-secure-job">
                    <div><b>{normalizeSecondary(job.role)}</b> <span>{taskStatusLabel(normalizeTaskStatus(job.status)) || normalizeSecondary(job.status)}</span>
                      <small>{normalizeSecondary(job.id)}</small></div>
                    {normalizeTaskStatus(job.status) === 'done' &&
                      <button type="button" className="btn" disabled={busy}
                        onClick={() => act('evidence', job.id)}>Bukti QA</button>}
                    {(normalizeTaskStatus(job.status) === 'pending' || normalizeTaskStatus(job.status) === 'running') &&
                      <button type="button" className="btn" disabled={busy}
                        onClick={() => act('cancel', job.id)}>Batalkan</button>}
                  </div>
                ))}
              </div>
              {/* Siklus 772: job ke-21+ tetap dihitung di judul, tapi daftar
                  dipotong 20 baris — jika terpotong, pengguna diberi tahu
                  eksplisit (sebelumnya baris hilang diam-diam). */}
              {jobs.length > 20 && (
                <p className="wfs-secure-jobs-truncated" role="note">
                  Menampilkan 20 dari {jobs.length} job — gunakan Task ID untuk enqueue atau periksa backend untuk sisanya.
                </p>
              )}
              <p className="wfs-secure-last-events">Audit: {events?.length ?? '—'} event tersimpan untuk proyek ini.</p>
            </>
          )}
        </div>
      )}
    </section>
  )
}
