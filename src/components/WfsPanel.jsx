import React, { useState, useRef, useEffect, useCallback } from 'react'
import { api } from '../lib/api'
import { useModalFlag } from '../lib/modal'
import { useDialogA11y, useEscapeClose, useVisibleLoad, useVisibilityPoll } from '../lib/dialogA11y'
import { IconChat, IconClose, IconGear, IconSave, IconPlay, IconRotate } from './Icons'
import { taskStatusColor, taskStatusLabel } from '../lib/task_status_colors.js'
import { POLL_PANEL_MS } from '../lib/connection_spec.js'
import { normalizeClipText } from '../lib/clip.js'
import { pollStateEqual } from '../scene/parts/agent_status.js'

// Siklus 517 — ANTI-POISONING: field chat/agent bentuk sah API non-string
// (d.reply objek, e.message non-string, sel.name/role numerik) dulu dirender
// mentah → "[object Object]" atau crash "Objects are not valid as a React
// child". Satu sumber normalisasi normalizeClipText (lib/clip.js).

// Navigasi panah tablist (pola WAI-ARIA tabs): Left/Right/Home/End memindahkan
// fokus antar tab; Tab keluar seperti biasa (roving tabindex di render).
// Siklus 487: timer fokus ulang DILACAK via ref — di-clear unmount & sebelum
// jadwal baru (keypress cepat tak menumpuk timer basi; pola 482/484).
const tabKeys = (e, setTab, pendingFocusRef) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
  const tabs = ['chat', 'config']
  const i = tabs.indexOf(document.activeElement?.id === 'wfs-tab-config' ? 'config' : 'chat')
  let n
  if (e.key === 'Home') n = 0
  else if (e.key === 'End') n = tabs.length - 1
  else n = e.key === 'ArrowRight' ? (i + 1) % tabs.length : (e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : i)
  e.preventDefault(); setTab(tabs[n])
  // fokus ulang tab tujuan setelah re-render (roving tabindex berganti)
  if (pendingFocusRef) {
    clearTimeout(pendingFocusRef.current)
    pendingFocusRef.current = setTimeout(() => { const el = document.getElementById('wfs-tab-' + tabs[n]); if (el) el.focus() }, 60)
  } else {
    setTimeout(() => { const el = document.getElementById('wfs-tab-' + tabs[n]); if (el) el.focus() }, 60)
  }
}

// Panel chat AI + konfigurasi per agent — gateway :8787 via /wfs-api
export default function WfsPanel() {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useModalFlag(open)
  const [tab, setTab] = useState('chat')
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [sel, setSel] = useState(null)
  const [logs, setLogs] = useState({})          // riwayat per agent
  const [input, setInput] = useState('')
  const [chatBusy, setChatBusy] = useState(false)
  const [cfgBusy, setCfgBusy] = useState(false)
  const [cfg, setCfg] = useState({ base_url: '', api_key: '', model: '', instructions: '', key_hint: '' })
  const [cfgMsg, setCfgMsg] = useState(null)
  // Siklus 815: null = tanpa pesan; { text, err } memilih semantik live region —
  // sukses → role=status (polite), gagal → role=alert (assertive) agar screen
  // reader tidak mengumumkan error pelan / melewatkannya.
  const [stat, setStat] = useState({})
  const cfgRid = useRef(0)
  const selectedAgentIdRef = useRef(null)
  const logRef = useRef(null)
  const inputRef = useRef(null)
  const agentsRef = useRef([])
  const onCloseRef = useRef(() => setOpen(false))
  // Siklus 487: id timer fokus ulang tablist dilacak (dibersihkan saat unmount)
  const tabFocusTmr = useRef(null)
  useEffect(() => () => { if (tabFocusTmr.current) clearTimeout(tabFocusTmr.current) }, [])
  // Siklus 501: hook window milik panel dibuang saat unmount — pola parity
  // __swUpdateDebug (476). loadAgents memasang __wfsAgentIdList/__wfsSelectAgent
  // tanpa purge: pasca-remount/HMR hook basi menunjuk closure komponen gugur
  // (setOpen komponen mati). Scene membaca dgn guard `if(window.__wfsSelectAgent…)`,
  // jadi menghapusnya aman — scene hanya kehilangan rute ke panel yang memang sudah
  // tidak ada. (Didaftarkan di NON_SCENE_OWNERS guard 481 — pemilik kini purge sendiri.)
  useEffect(() => () => {
    delete window.__wfsAgentIdList
    delete window.__wfsSelectAgent
  }, [])
  // setOpen dari useState stabil, jadi useCallback([]) memberi identitas permanen.
  // Kalau inline closure: effect useDialogA11y re-run tiap render (setTab dsb) —
  // cleanup-nya memindahkan fokus ke tombol pertama (✕) & merusak navigasi tablist.
  const closePanel = useCallback(() => onCloseRef.current(), [])
  useDialogA11y({ open, onClose: closePanel, ref: box, initialFocus: inputRef })

  const log = sel ? (logs[sel.id] || []) : []
  const pushLog = (id, m) => setLogs(l => ({ ...l, [id]: [...(l[id] || []), m] }))

  const loadCfg = useCallback(async (a) => {
    const rid = ++cfgRid.current
    setCfgMsg(null)
    try {
      const d = await api('config/' + a.id)
      // Responses can arrive out of order when switching agents; never show
      // agent A's API key hint/model in agent B's form.
      if (rid !== cfgRid.current || selectedAgentIdRef.current !== a.id) return
      setCfg({ base_url: d.base || '', api_key: '', model: d.model || '', instructions: d.prompt || '', key_hint: d.key_hint || '' })
    } catch (e) {
      if (rid !== cfgRid.current || selectedAgentIdRef.current !== a.id) return
      setCfg({ base_url: '', api_key: '', model: '', instructions: '', key_hint: '' })
      setCfgMsg({ text: 'Gagal memuat konfigurasi: ' + (e && e.message ? e.message : ''), err: true })
    }
  }, [])

  const choose = useCallback((a) => {
    if (!a) return
    selectedAgentIdRef.current = a.id
    setSel(a)
    window.__wfsSceneSelect && window.__wfsSceneSelect(a.name)
  }, [])

  const loadAgents = useCallback(() => {
    setLoading(true); setLoadErr('')
    api('agents').then(d => {
      const list = Array.isArray(d) ? d : (d.agents || [])
      setAgents(p => pollStateEqual(p, list) ? p : list); agentsRef.current = list
      if (list.length) setSel(s => s || list[0])
      window.__wfsAgentIdList = list.map(a => ({ name: a.name, id: a.id }))
      window.__wfsSelectAgent = (id) => {
        const a = agentsRef.current.find(x =>
          x.id === id ||
          x.name === id ||
          (x.name && id && x.name.toLowerCase() === String(id).toLowerCase()) ||
          (x.id && id && x.id.toLowerCase() === String(id).toLowerCase())
        )
        if (a) {
          setOpen(true); setTab('chat'); choose(a)
        } else {
          setOpen(true); setTab('chat')
        }
      }
    }).catch(e => setLoadErr('Gagal memuat daftar agent: ' + normalizeClipText(e.message))).finally(() => setLoading(false))
  }, [choose])

  // Siklus 322→341: mount-time load digerbang visibility (tab dibuka di
  // background tidak memicu fetch saat hidden), dan saat kembali visible
  // daftar agent + status dimuat ulang SEGERA — satu sumber via useVisibleLoad
  // (dua effect berpasangan 322 digabung ke lib).
  useVisibleLoad(loadAgents, { deps: [loadAgents] })
  // Siklus 337: poll status agents satu sumber via useVisibilityPoll.
  useVisibilityPoll(() => api('agents/status').then(d => {
    const v = d.agents || {}
    setStat(p => pollStateEqual(p, v) ? p : v)
  }).catch(() => {}), POLL_PANEL_MS, { enabled: open })
  useEffect(() => { if (sel) { selectedAgentIdRef.current = sel.id; loadCfg(sel) } }, [sel, loadCfg])   // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight }, [logs, chatBusy])
  useEscapeClose(open, () => setOpen(false)) // Siklus 333: satu sumber Escape

  const send = async () => {
    const q = input.trim()
    if (!q || !sel || chatBusy) return
    if (chatInFlight.current) return // siklus 496: dobel klik Kirim sebelum re-render tak mengirim POST chat kedua
    chatInFlight.current = true
    const id = sel.id
    const history = (logs[id] || []).filter(m => m.who !== 'err').map(m => ({ role: m.who === 'me' ? 'user' : 'assistant', content: m.text }))
    setInput(''); setChatBusy(true); pushLog(id, { who: 'me', text: q })
    try {
      const d = await api('chat', { method: 'POST', body: { agent_id: id, message: q, history } })
      if (d && d.ok === false) pushLog(id, { who: 'err', text: normalizeClipText(d.error) || 'Gagal', retry: q })
      else pushLog(id, { who: 'ai', text: d && d.reply != null ? normalizeClipText(d.reply) : '(kosong)' })
    } catch (e) { pushLog(id, { who: 'err', text: normalizeClipText(e.message), retry: q }) }
    chatInFlight.current = false
    setChatBusy(false)
  }

  const chatInFlight = useRef(false) // siklus 496: lock reentrancy send() — dobel klik Kirim tak mengirim POST chat kedua
  const cfgInFlight = useRef(false) // siklus 494: lock reentrancy — dobel klik Simpan/Uji tak mengirim POST config/test kedua
  const saveCfg = async (reset = false) => {
    if (cfgInFlight.current) return
    cfgInFlight.current = true
    setCfgBusy(true); setCfgMsg(null)
    try {
      const body = reset ? { base: '-', key: '-', model: '-', prompt: '-' }
        : { base: cfg.base_url, key: cfg.api_key, model: cfg.model, prompt: cfg.instructions }
      const activeId = sel.id
      const d = await api('config/' + activeId, { method: 'POST', body })
      if (selectedAgentIdRef.current === activeId) {
        await loadCfg(sel)
        if (selectedAgentIdRef.current === activeId) {
          setCfgMsg(d.ok ? { text: reset ? 'Direset ke default' : 'Tersimpan' } : { text: normalizeClipText(d.error) || 'Gagal', err: true })
        }
      }
    } catch (e) { setCfgMsg({ text: normalizeClipText(e.message) || 'Gagal', err: true }) }
    cfgInFlight.current = false
    setCfgBusy(false)
  }

  const testCfg = async () => {
    if (cfgInFlight.current) return
    cfgInFlight.current = true
    setCfgBusy(true); setCfgMsg({ text: 'Menguji…' })
    try {
      const d = await api('test', { method: 'POST', body: { base: cfg.base_url, key: cfg.api_key, model: cfg.model } })
      setCfgMsg(d.ok ? { text: 'OK — ' + (d.models != null ? d.models + ' model tersedia' : 'tersambung') } : { text: normalizeClipText(d.error) || 'Gagal', err: true })
    } catch (e) { setCfgMsg({ text: normalizeClipText(e.message) || 'Gagal', err: true }) }
    cfgInFlight.current = false
    setCfgBusy(false)
  }

  return (
    <>
      <button type="button" className="ibtn" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="wfs-panel" aria-label="Chat AI Team" title="Chat langsung dengan AI Team">
        <span className="ic"><IconChat size={19} aria-hidden="true" /></span><span className="lb">Chat</span>
      </button>
      {open && (
        <div ref={box} id="wfs-panel" className="panel" role="dialog" aria-label="Chat dan konfigurasi agent" aria-modal="true" aria-describedby={loadErr ? 'wp-err' : undefined}>
          <div className="ph">
            <div className="t">{sel ? normalizeClipText(sel.name) : 'Chat AI Team'}<small>{sel ? normalizeClipText(sel.role) : ''} · {tab === 'chat' ? 'percakapan' : 'konfigurasi model'}</small></div>
            <button type="button" className="x" onClick={() => setOpen(false)} aria-label="Tutup panel chat" title="Tutup panel chat (Esc)">
              <IconClose size={18} />
              <span aria-hidden="true">✕</span>
            </button>
          </div>
          <div className="tabs" role="tablist" aria-label="Panel chat / konfigurasi" onKeyDown={e => tabKeys(e, setTab, tabFocusTmr)}>
            <button type="button" role="tab" id="wfs-tab-chat" tabIndex={tab === 'chat' ? 0 : -1} aria-selected={tab === 'chat'} aria-controls="wfs-tabpanel-chat" onClick={() => setTab('chat')} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <IconChat size={15} />
              <span>Chat</span>
            </button>
            <button type="button" role="tab" id="wfs-tab-config" tabIndex={tab === 'config' ? 0 : -1} aria-selected={tab === 'config'} aria-controls="wfs-tabpanel-config" onClick={() => setTab('config')} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <IconGear size={15} />
              <span>Model API</span>
            </button>
          </div>
          <div style={{ padding: '8px 12px 0' }} aria-busy={loading ? 'true' : undefined}>
            {loading && <div className="skeleton" role="status" aria-busy="true">Memuat agent…</div>}
            {loadErr && <div id="wp-err" role="alert" className="msg err" style={{ maxWidth: '100%', marginBottom: 8 }}>{loadErr} <button type="button" className="btn" style={{ minHeight: 32, marginLeft: 6 }} onClick={loadAgents}>Muat ulang</button></div>}
            {agents.length > 0 && (
              <select className="sel" aria-label="Pilih agent" value={sel ? sel.id : ''} onChange={e => choose(agents.find(a => a.id === e.target.value))}>
                {agents.map(a => <option key={a.id} value={a.id}>{normalizeClipText(a.name)} — {normalizeClipText(a.role)}</option>)}
              </select>
            )}
          </div>
          {sel && (() => { const st = stat[sel.id] || {}; const it = [['done'],['running'],['pending'],['review'],['failed']].map(([k]) => [k, taskStatusLabel(k), taskStatusColor(k)]); return (
            <div aria-label="Info agent" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', padding: '8px 14px 0', fontSize: 12.5 }}>
              {it.map(([k, l, c]) => <span key={k}><b style={{ color: c }}>{normalizeClipText(st[k] || 0)}</b> {l}</span>)}
            </div>) })()}
          {tab === 'chat' ? (
            <>
              <div id="wfs-tabpanel-chat" role="tabpanel" aria-labelledby="wfs-tab-chat" style={{ display: 'contents' }}>
              <div ref={logRef} role="log" aria-live="polite" aria-label="Percakapan dengan agent" style={{ flex: 1, overflowY: 'auto', padding: '4px 12px', display: 'flex', flexDirection: 'column', gap: 6, minHeight: 160 }}>
              {/* Siklus 573: aria-label log chat — dulu role=log polos tanpa nama. */}
                {log.length === 0 && <div className="note" role="status" style={{ textAlign: 'center', margin: 'auto' }}>Tanya apa saja ke {sel ? sel.name : 'agent'}…</div>}
                {log.map((m, i) => (
                  <div key={i} className={'msg ' + (m.who === 'me' ? 'me' : m.who === 'err' ? 'err' : '')} role={m.who === 'err' ? 'alert' : undefined}>
                    {normalizeClipText(m.text)}
                    {m.retry && i === log.length - 1 && <div><button type="button" className="btn" style={{ minHeight: 32, marginTop: 6 }} onClick={() => { setInput(m.retry); inputRef.current && inputRef.current.focus() }}>Kirim ulang</button></div>}
                  </div>
                ))}
                {chatBusy && <div className="note" style={{ color: 'var(--amber)' }} role="status"><span aria-hidden="true">⏳</span> {sel ? sel.name : 'Agent'} mengetik…</div>}
              </div>
              <div style={{ display: 'flex', gap: 6, padding: 10, borderTop: '1px solid var(--border)' }}>
                <input ref={inputRef} className="fld" style={{ marginBottom: 0 }} value={input} aria-label="Pesan" aria-busy={chatBusy || undefined} placeholder="Ketik pesan… (Enter kirim)"
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); send() } }} />
                <button type="button" className="btn primary" onClick={send} disabled={chatBusy || !input.trim() || !sel}>Kirim</button>
              </div>
              </div>
            </>
          ) : (
            <div id="wfs-tabpanel-config" role="tabpanel" aria-labelledby="wfs-tab-config" style={{ padding: '4px 12px 12px', overflowY: 'auto' }}>
              <div className="note" style={{ marginBottom: 8 }}>Kosongkan semua = pakai AI default WFS. Isi untuk model berbeda per agent.</div>
              <input className="fld" aria-label="Base URL" placeholder="Base URL (https://…/v1)" value={cfg.base_url} onChange={e => setCfg({ ...cfg, base_url: e.target.value })} />
              <input className="fld" aria-label="API Key" type="password" autoComplete="off" value={cfg.api_key} onChange={e => setCfg({ ...cfg, api_key: e.target.value })}
                placeholder={cfg.key_hint ? `API Key (tersimpan: ${cfg.key_hint} — kosong = tetap)` : 'API Key (kosong = tidak diubah)'} />
              <input className="fld" aria-label="Model" placeholder="Model (mis. gpt-4o-mini)" value={cfg.model} onChange={e => setCfg({ ...cfg, model: e.target.value })} />
              <textarea className="fld" aria-label="Instruksi khusus agent" style={{ height: 70, resize: 'vertical' }} placeholder="Instruksi khusus agent" value={cfg.instructions} onChange={e => setCfg({ ...cfg, instructions: e.target.value })} />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <button type="button" className="btn primary" onClick={() => saveCfg(false)} disabled={cfgBusy || !sel} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <IconSave size={15} />
                  <span>Simpan</span>
                </button>
                <button type="button" className="btn" onClick={testCfg} disabled={cfgBusy || !sel} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <IconPlay size={14} />
                  <span>Test</span>
                </button>
                <button type="button" className="btn" onClick={() => saveCfg(true)} disabled={cfgBusy || !sel} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <IconRotate size={14} />
                  <span>Reset default</span>
                </button>
              </div>
              {cfgMsg && <div role={cfgMsg.err ? 'alert' : 'status'} aria-live={cfgMsg.err ? 'assertive' : 'polite'} className="note" style={{ color: 'var(--amber)', marginTop: 8 }}>{cfgMsg.text}</div>}
            </div>
          )}
        </div>
      )}
    </>
  )
}
