import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Guard siklus 592: key manifest QA evidence.files kini memakai indeks map + path
// ternormalisasi — dua file dgn path/sha256 sama (objek bentuk sah API dinormalisasi
// ke string identik) tak lagi menghasilkan key duplikat (paritas 575/576/580).
const src = readFileSync(join(__dirname, '..', 'components', 'SecureProjectPanel.jsx'), 'utf8')

describe('qa evidence key index 592', () => {
  it('map evidence.files memakai indeks fi dan key menyertakan fi', () => {
    expect(src).toMatch(/evidence\.files\.map\(\(f, fi\) =>/)
    expect(src).toMatch(/key=\{`qa-\$\{fi\}-/)
  })

  it('key masih menyertakan path/sha ternormalisasi (stabilitas antar render)', () => {
    expect(src).toMatch(/fpath \|\| fsha \|\| 'file'/)
  })
})
