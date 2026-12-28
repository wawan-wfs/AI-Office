import React, { useState } from 'react'
// Siklus 143: okupansi lantai LIVE — dulu tombol lantai hanya daftar statis
// (pod + nama agen meja), founder tak bisa lihat berapa agen yang SAAT INI ada
// di tiap lantai (rapat L1, kafe L3, jalan kampus memindahkan agen lintas lantai
// terus-menerus). Kini badge jumlah dihitung dari posisi karakter scene
// (window.__agentData via floorOccupancy — satu sumber kebenaran dgn badge
// lantai AgentInspector siklus 142), polling 1 dtk selama komponen terpasang.
// floorOccupancy murni tinggal di scene/parts/agent_status.js (bisa diuji unit,
// aturan react-refresh: file komponen tak mengekspor non-komponen).
import { floorOccupancy, sceneStateEqual, FLOOR_ZONE_PREFIX } from '../scene/parts/agent_status.js'
import { TASK_STATUS_COLORS } from '../lib/task_status_colors.js'
import { useVisibilityPoll } from '../lib/dialogA11y'
import { CYAN_NEON } from '../lib/ui_palette.js'

// Siklus 377: nama zona lantai SATU sumber via floorZonePrefix — dulu string
// 'L{n} · {zona}' disalin manual (drift diam vs floorZoneName). roleLabel/desc
// tetap khas FloorNavigator (bukan duplikat zona).
// Siklus 738: daftar agen per lantai SATU SUMBER dari layout meja scene —
// desk_layout.js (14 agen utama, urutan = agents_spec.allAgents) +
// extended_desks.js (12 spesialis, field floor) + floorOf (floor_elevation).
// Dulu salinan manual di file ini; kini diturunkan dari kebenaran scene itu
// sendiri (aturan repo: ekspose state, bukan menebak). Founder 'Wahyu FS'
// figur resepsi L3 bukan entri agentData — ditambahkan eksplisit (tanpa dia,
// L3 hanya 8 agen vs 9 sebelumnya).
import { allAgents } from '../scene/parts/agents_spec.js'
import { DESKS } from '../scene/parts/desk_layout.js'
import { EXTENDED_SPECIALISTS } from '../scene/parts/extended_desks.js'
import { floorOf } from '../scene/parts/floor_elevation.js'
import { labelName } from '../scene/parts/label_spec.js'

// Siklus 752: display name agen SATU SUMBER via labelName (scene/parts/
// label_spec.js — pakai ACRONYMS 'fs'/'ai' dst). Dulu NAME_CASE manual +
// toLowerCase sendiri: 'WAHYU FS' dirender 'Wahyu Fs' (akronim 'FS' tidak
// di-upcase — drift vs nameplate 3D & AgentInspector yang tampil 'Wahyu FS').
function displayName(n) {
  return labelName(n)
}

function sceneAgentsAt(floor) {
  const out = allAgents().map((a, i) => ({ name: displayName(a.name), level: floorOf(DESKS[i] ? DESKS[i].z : NaN) }))
    .filter(a => a.level === floor).map(a => a.name)
  EXTENDED_SPECIALISTS.filter(s => s.floor === floor).forEach(s => out.push(displayName(s.name)))
  return out
}

const FLOORS = [
  {
    num: 1,
    id: 'l1',
    name: FLOOR_ZONE_PREFIX(1),
    shortName: 'L1',
    roleLabel: 'Datacenter, AI Lab & Architecture Atrium',
    color: TASK_STATUS_COLORS.running,
    desc: sceneAgentsAt(1).join(', '),
    agents: sceneAgentsAt(1)
  },
  {
    num: 2,
    id: 'l2',
    name: FLOOR_ZONE_PREFIX(2),
    shortName: 'L2',
    roleLabel: 'Core Engineering & Cloud Database Pod',
    color: CYAN_NEON,
    desc: sceneAgentsAt(2).join(', '),
    agents: sceneAgentsAt(2)
  },
  {
    num: 3,
    id: 'l3',
    name: FLOOR_ZONE_PREFIX(3),
    shortName: 'L3',
    roleLabel: 'Executive Penthouse, Security & Delivery Suite',
    color: TASK_STATUS_COLORS.done,
    // founder: figur resepsi L3 (OfficeScene nxAgent floor:3), bukan meja agentData
    desc: ['Wahyu FS', ...sceneAgentsAt(3)].join(', '),
    agents: ['Wahyu FS', ...sceneAgentsAt(3)]
  }
]

export default function FloorNavigator({ onSelectFloor, currentFloor }) {
  const [internalFloor, setInternalFloor] = useState(1)
  // Okupansi lantai live (siklus 143): {1: n, 2: n, 3: n} dari posisi karakter
  // scene; null = scene belum siap (badge disembunyikan — bukan angka karangan).
  const [occupancy, setOccupancy] = useState(null)
  // Siklus 337: poll okupansi satu sumber via useVisibilityPoll (gerbang
  // visibilityState + refresh segera saat tab kembali visible).
  let v
  useVisibilityPoll(() => setOccupancy(o => sceneStateEqual(o, (v = floorOccupancy(window.__agentData))) ? o : v), 1000)
  const isControlled = currentFloor !== undefined && currentFloor !== null
  const activeFloor = isControlled ? currentFloor : internalFloor

  const handleFloorClick = (fl) => {
    if (!isControlled) {
      setInternalFloor(fl.num)
    }
    if (onSelectFloor) {
      onSelectFloor(fl.num, fl.id)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      const nextNum = activeFloor >= 3 ? 1 : activeFloor + 1
      const fl = FLOORS.find(f => f.num === nextNum)
      if (fl) handleFloorClick(fl)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      const prevNum = activeFloor <= 1 ? 3 : activeFloor - 1
      const fl = FLOORS.find(f => f.num === prevNum)
      if (fl) handleFloorClick(fl)
    }
  }

  return (
    <div
      className="floor-nav"
      role="navigation"
      aria-label="Navigasi Lantai Kantor WFS PROJECT"
      onKeyDown={handleKeyDown}
    >
      <div className="floor-nav-label">
        LANTAI
      </div>
      <div className="floor-nav-buttons">
        {FLOORS.map(fl => {
          const isActive = activeFloor === fl.num
          return (
            <button
              key={fl.num}
              type="button"
              className={`floor-nav-btn ${isActive ? 'active' : ''}`}
              onClick={() => handleFloorClick(fl)}
              title={`Level 0${fl.num}: ${fl.roleLabel}\nTim: ${fl.desc}`}
              aria-label={`Fokus ke ${fl.roleLabel} · Lantai ${fl.num} · simulasi${occupancy ? ` · ${occupancy[fl.num]} avatar` : ''}`}
              aria-pressed={isActive}
              style={{
                borderColor: isActive ? fl.color : undefined,
                boxShadow: isActive ? `0 0 10px ${fl.color}40` : undefined
              }}
            >
              <span className="floor-nav-dot" style={{ background: fl.color }} />
              <span>{fl.name}</span>
              {occupancy && typeof occupancy[fl.num] === 'number' && (
                <span
                  className="floor-nav-occ"
                  aria-hidden="true"
                  title={`${occupancy[fl.num]} agen saat ini di Lantai ${fl.num}`}
                >{occupancy[fl.num]}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
