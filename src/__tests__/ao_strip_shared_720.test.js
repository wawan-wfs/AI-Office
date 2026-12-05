// @vitest-environment jsdom
// Siklus 720: strip AO kontak (structure.js) di-share — 1 kanvas + 1 tekstur +
// 1 material untuk 4 dinding (dulu aoMat() duplikat per dinding).
import { describe, it, expect } from 'vitest'

class Geom { constructor(...a) { this.args = a } }
class Mat { constructor(o = {}) { Object.assign(this, { opacity: 1, transparent: false, depthWrite: true }, o) } }
class Obj {
  constructor() {
    this.children = []; this.userData = {}
    this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z } }
    this.rotation = { x: 0, y: 0, z: 0 }; this.visible = true
  }
  add(o) { this.children.push(o) }
}
class Mesh extends Obj { constructor(g, m) { super(); this.geometry = g; this.material = m; this.isMesh = true } }
const THREE = {
  Mesh, Group: Obj, BoxGeometry: Geom, PlaneGeometry: Geom,
  MeshBasicMaterial: Mat, MeshLambertMaterial: Mat,
  CanvasTexture: class { constructor(src) { this.src = src; this.repeat = { set() {} } } },
  RepeatWrapping: 1000,
}
const fakeCtx = () => new Proxy({}, { get: (t, k) => (k === 'canvas' ? {} : () => {}), set: () => true })

async function build() {
  const orig = document.createElement.bind(document)
  document.createElement = (tag, ...rest) => {
    if (String(tag).toLowerCase() === 'canvas') {
      const c = { width: 300, height: 150, style: {} }
      c.getContext = () => fakeCtx()
      return c
    }
    return orig(tag, ...rest)
  }
  const { createStructure } = await import('../scene/parts/structure.js')
  const office = new Obj()
  let aoCalls = 0
  const refs = createStructure({
    THREE, office, M: (c) => new Mat({ color: c }),
    drawAoStrip: () => aoCalls++, drawWoodFloor: () => {}, drawSky: () => {}, drawGlassSheen: () => {},
  })
  document.createElement = orig
  return { refs, office, aoCalls }
}

describe('AO strip shared (siklus 720)', () => {
  it('4 strip AO berbagi SATU material & SATU tekstur (kanvas identik)', async () => {
    const { office } = await build()
    const ao = office.children.filter(m => m.isMesh && m.material.depthWrite === false)
    expect(ao.length).toBe(4)
    const mats = new Set(ao.map(s => s.material))
    expect(mats.size).toBe(1)
    const texs = new Set(ao.map(s => s.material.map))
    expect(texs.size).toBe(1)
  })

  it('drawAoStrip dipanggil SEKALI (bukan 4×) untuk 4 dinding', async () => {
    const { aoCalls } = await build()
    expect(aoCalls).toBe(1)
  })

  it('material AO tetap transparan tanpa depthWrite (paritas visual lama)', async () => {
    const { office } = await build()
    const ao = office.children.filter(m => m.isMesh && m.material.depthWrite === false)
    for (const s of ao) {
      expect(s.material.transparent).toBe(true)
      expect(s.material.map).toBeTruthy()
    }
  })
})
