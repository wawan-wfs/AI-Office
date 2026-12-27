// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Siklus 860: kontrak CSS fokus keyboard untuk tombol preset divisi kustom
// (.div-preset-del-btn & .div-preset-add-btn) di index.css — sebelumnya
// outline:none tanpa rule focus-visible, fokus keyboard tak terlihat.
const css = readFileSync(resolve(__dirname, '../../src/index.css'), 'utf8')

describe('div-preset del/add btn focus-visible css (860)', () => {
  it('.div-preset-del-btn punya rule focus-visible dengan outline', () => {
    const m = css.match(/\.div-preset-del-btn:focus-visible\s*\{[^}]*\}/)
    expect(m).toBeTruthy()
    expect(m[0]).toContain('outline:')
  })

  it('.div-preset-add-btn punya rule focus-visible dengan outline', () => {
    const m = css.match(/\.div-preset-add-btn:focus-visible\s*\{[^}]*\}/)
    expect(m).toBeTruthy()
    expect(m[0]).toContain('outline:')
  })

  it('parity: task-preset-del-btn (siklus 585) juga masih punya rule focus-visible', () => {
    const m = css.match(/\.task-preset-del-btn:focus-visible\s*\{[^}]*\}/)
    expect(m).toBeTruthy()
    expect(m[0]).toContain('outline:')
  })
})
