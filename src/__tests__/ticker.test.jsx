// @vitest-environment jsdom
// Unit test komponen Ticker — marquee live dari gateway (api: tasks/agents/status).
// Cakupan: fallback gateway offline, ringkasan statistik task, baris task
// terbaru, baris host RAM, dan region aria-live untuk screen reader.
import React from 'react'
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import Ticker from '../components/Ticker'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({ api: vi.fn() }))

afterEach(() => { cleanup(); document.body.innerHTML = ''; vi.clearAllMocks() })

const tasks = [
  { agent_id: 'a1', title: 'Rapikan kode backend server.py yang panjang banget', status: 'running' },
  { agent_id: 'a2', title: 'Tambah unit test module murni', status: 'done' },
  { agent_id: 'a3', title: 'Perbaiki warna label yang bentrok', status: 'failed' },
  { agent_id: 'a1', title: 'Review perubahan filter kanban', status: 'review' },
  { agent_id: null, title: 'Tanpa agen yang jelas', status: 'pending' },
]
const agents = [{ id: 'a1', name: 'BUDI' }, { id: 'a2', name: 'DEWI' }, { id: 'a3', name: 'TONI' }]
const status = { mem_total_mb: 8000, mem_available_mb: 4200, disk_total_gb: 200, disk_used_gb: 120 }

const liveRegionText = () => {
  const r = document.querySelector('#ticker-live')
  return r ? r.textContent : ''
}

describe('Ticker', () => {
  beforeEach(() => {
    api.mockReset()
  })

  it('menampilkan fallback saat gateway offline (api menolak)', async () => {
    api.mockRejectedValue(new Error('offline'))
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Gateway offline'))
    expect(screen.getByRole('status')).toBeTruthy()
  })

  it('menampilkan ringkasan statistik task, baris task terbaru & host RAM', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks }
      if (p === 'agents') return { agents }
      if (p === 'status') return status
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('5 task'))
    // ringkasan: 4 task · 1 done · 1 running · 1 pending · 1 failed
    expect(liveRegionText()).toContain('1 done')
    expect(liveRegionText()).toContain('1 running')
    expect(liveRegionText()).toContain('1 pending')
    expect(liveRegionText()).toContain('1 failed')
    // Siklus 768: status review ikut terhitung (paritas TeamStats/WfsPanel).
    expect(liveRegionText()).toContain('1 review')
    // nama agen ter-resolve + status
    expect(liveRegionText()).toContain('BUDI')
    expect(liveRegionText()).toContain('[Jalan]')
    // Siklus 760: baris host RAM terpakai % (paritas MEM papan 545) + DISK %.
    expect(liveRegionText()).toContain('Host RAM terpakai 48% (3800/8000 MB)')
    expect(liveRegionText()).toContain('Host DISK terpakai 60% (120/200 GB)')
    // track visual marquee hadir & disembunyikan dari pembaca layar
    const ticker = document.querySelector('.ticker')
    expect(ticker).toBeTruthy()
    expect(ticker.getAttribute('aria-hidden')).toBe('true')
    expect(ticker.textContent).toContain('BUDI')
  })

  it('Siklus 759: jumlah agen task engine ditampilkan; agents null → baris dilewati', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { agents: 15, cpu_pct: 23.4, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host 15 agen task engine'))
    expect(liveRegionText()).not.toContain('NaN agen')
  })

  it('Siklus 759: agents null → tanpa baris agen, CPU tetap tampil', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { agents: null, cpu_pct: 23.4, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host CPU 23.4%'))
    expect(liveRegionText()).not.toContain('agen task engine')
  })

  it('Siklus 755: CPU% ditampilkan di ticker; cpu_pct None → CPU dilewati (bukan "CPU None%")', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { cpu_pct: 23.4, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host CPU 23.4%'))
  })

  it('Siklus 756: NET throughput ditampilkan (MB/s ≥1 → M, <1 → KB); rx/tx tak valid → tanpa baris NET', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { cpu_pct: 23.4, net_rx_mb_s: 0.02, net_tx_mb_s: 0.003, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host NET 24K'))
  })

  it('Siklus 756: throughput ≥1 MB/s → format M', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { cpu_pct: 23.4, net_rx_mb_s: 1.1, net_tx_mb_s: 0.2, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host NET 1.3M'))
  })

  it('Siklus 756: net_rx_mb_s null → tanpa baris NET (bukan "NET NaN")', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { cpu_pct: 23.4, net_rx_mb_s: null, net_tx_mb_s: 0.003, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host CPU 23.4%'))
    expect(liveRegionText()).not.toContain('Host NET')
    expect(liveRegionText()).not.toContain('NaN')
  })

  it('Siklus 755: cpu_pct null (poll pertama delta belum siap) → tanpa baris CPU, RAM tetap tampil', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { cpu_pct: null, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host RAM terpakai 48% (3800/8000 MB)'))
    expect(liveRegionText()).not.toContain('Host CPU')
    expect(liveRegionText()).not.toContain('CPU null')
  })

  it('Siklus 760: RAM/disk tak valid → tanpa baris RAM/DISK (tanpa NaN)', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { mem_total_mb: null, mem_available_mb: null, disk_used_gb: null, disk_total_gb: null, cpu_pct: 12 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host CPU 12%'))
    expect(liveRegionText()).not.toContain('Host RAM')
    expect(liveRegionText()).not.toContain('Host DISK')
    expect(liveRegionText()).not.toContain('NaN')
  })

  it('menampilkan nama agen asli bila id tidak dikenal, dan "Tanpa agen"', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [{ agent_id: 'unknown-9', title: 'Agen anonim', status: 'done' }, { agent_id: null, title: 'Tanpa agen yang jelas', status: 'pending' }] }
      if (p === 'agents') return { agents }
      if (p === 'status') return null
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('unknown-9'))
    expect(liveRegionText()).toContain('Tanpa agen')
  })
})

describe('Ticker — chip koneksi gateway (prop conn)', () => {
  const chip = () => document.querySelector('.ticker-conn')
  const chipLabel = () => { const c = chip(); return c ? c.textContent : '' }

  it('tidak merender chip bila prop conn tidak diberikan (backward-compatible)', () => {
    render(<Ticker />)
    expect(chip()).toBeNull()
  })

  it('live: merender chip hijau dengan label & detail, diumumkan di region live', () => {
    render(<Ticker conn={{ state: 'live', label: 'Sinkron', detail: 'Gateway tersinkron', tone: 'ok' }} />)
    const c = chip()
    expect(c).toBeTruthy()
    expect(c.className).toContain('ticker-conn-ok')
    expect(chipLabel()).toContain('Sinkron')
    expect(c.getAttribute('aria-label')).toBe('Gateway tersinkron')
    expect(liveRegionText()).toContain('Sinkron')
  })

  it('stale: chip amber berlabel umur data + detail polling gagal', () => {
    render(<Ticker conn={{ state: 'stale', label: 'Sinkron 5 dtk lalu', detail: 'Polling gagal — data terakhir 5 dtk lalu', tone: 'warn' }} />)
    const c = chip()
    expect(c).toBeTruthy()
    expect(c.className).toContain('ticker-conn-warn')
    expect(chipLabel()).toContain('Sinkron 5 dtk lalu')
    expect(c.getAttribute('aria-label')).toContain('Polling gagal')
    expect(liveRegionText()).toContain('Sinkron 5 dtk lalu')
  })

  it('down: chip merah berlabel Terputus', () => {
    render(<Ticker conn={{ state: 'down', label: 'Terputus', detail: 'Gateway tak terjangkau (jeti)', tone: 'err' }} />)
    const c = chip()
    expect(c).toBeTruthy()
    expect(c.className).toContain('ticker-conn-err')
    expect(chipLabel()).toContain('Terputus')
    expect(c.getAttribute('aria-label')).toContain('Gateway tak terjangkau')
    expect(liveRegionText()).toContain('Terputus')
  })
})

describe('Ticker — uptime host (paritas SysMeter/papan)', () => {
  it('Siklus 757: uptime_s tampil sebagai baris Host UP dgn format d/j', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { uptime_s: 40 * 86400 + 7305, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host UP 40d 2j'))
    expect(liveRegionText()).not.toContain('UP 971')
    expect(liveRegionText()).not.toContain('NaN')
  })

  it('Siklus 757: uptime_s null/non-finite → tanpa baris UP, RAM tetap tampil', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { uptime_s: null, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host RAM terpakai 48% (3800/8000 MB)'))
    expect(liveRegionText()).not.toContain('Host UP')
  })

  it('Siklus 758: load average tampil sebagai baris Host LOAD dgn 2 desimal', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { load: 1.234, uptime_s: 40 * 86400, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host LOAD 1.23'))
    expect(liveRegionText()).not.toContain('NaN')
  })

  it('Siklus 758: load null → tanpa baris LOAD, baris host lain tetap tampil', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { load: null, uptime_s: 40 * 86400, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host UP 40d 0j'))
    expect(liveRegionText()).not.toContain('Host LOAD')
  })

  it('Siklus 761: custom_cfg tampil sebagai baris Host CFG (paritas papan 552)', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { custom_cfg: 2.6, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host CFG 3 agen custom'))
    expect(liveRegionText()).not.toContain('NaN')
  })

  it('Siklus 761: custom_cfg null/negatif → tanpa baris CFG, baris lain tetap', async () => {
    api.mockImplementation(async (p) => {
      if (p === 'tasks') return { tasks: [] }
      if (p === 'agents') return { agents }
      if (p === 'status') return { custom_cfg: null, uptime_s: 86400, mem_total_mb: 8000, mem_available_mb: 4200, disk_used_gb: 120, disk_total_gb: 200 }
      return null
    })
    render(<Ticker />)
    await waitFor(() => expect(liveRegionText()).toContain('Host UP 1d 0j'))
    expect(liveRegionText()).not.toContain('agen custom')
  })
})
