import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Siklus 880 — bersih-bersih lint: import/variabel mati di TaskBoard & label_overlap
// dihapus, aturan no-unused-vars mengizinkan argumen berawalan '_' agar signature
// publik labelWorldOffset(p, wpp) tetap kompatibel tanpa error lint.
const root = resolve(__dirname, '..')

describe('lint cleanup siklus 880', () => {
  it('TaskBoard tidak lagi mengimpor parseFileList / matchTaskDivision (tak terpakai)', () => {
    const src = readFileSync(resolve(root, 'components/TaskBoard.jsx'), 'utf8')
    expect(src).not.toMatch(/import\s*\{[^}]*\bparseFileList\b[^}]*\}\s*from\s*'\.\.\/lib\/files'/)
    expect(src).not.toMatch(/^\s*matchTaskDivision,\s*$/m)
  })

  it('labelWorldOffset memakai argumen _wpp (signature 2-arg tetap)', () => {
    const src = readFileSync(resolve(root, 'scene/parts/label_overlap.js'), 'utf8')
    expect(src).toMatch(/export function labelWorldOffset\(p, _wpp\)/)
  })

  it('eslint mengizinkan argumen berawalan underscore', () => {
    const cfg = readFileSync(resolve(root, '../eslint.config.js'), 'utf8')
    expect(cfg).toMatch(/argsIgnorePattern:\s*'\^_'/)
  })
})
