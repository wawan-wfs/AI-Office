import { readFileSync } from 'node:fs'
import { describe, test } from 'vitest'
import assert from 'node:assert'

// Siklus 884 — konsistensi stroke ikon vektor: semua ikon di Icons.jsx
// memakai strokeWidth 1.75 (header doc: "Stroke konsisten 1.75px").

const src = readFileSync(new URL('../components/Icons.jsx', import.meta.url), 'utf8')

test('semua svg ikon memakai strokeWidth 1.75', () => {
  const widths = [...src.matchAll(/strokeWidth="([\d.]+)"/g)].map(m => m[1])
  assert.ok(widths.length >= 30, `minimal 30 svg, dapat ${widths.length}`)
  assert.ok(widths.every(w => w === '1.75'), `ada stroke != 1.75: ${[...new Set(widths)].join(',')}`)
})

test('tidak ada strokeWidth numerik selain 1.75 di Icons.jsx', () => {
  assert.ok(!/strokeWidth="(?!1\.75")[\d]/.test(src))
})
