/* Siklus 888 — guard: semua <input> di komponen punya nama aksesibel
 * (aria-label sendiri, atau label htmlFor → id). */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, test, expect } from 'vitest'

const SRC = join(process.cwd(), 'src')

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) walk(p, out)
    // hanya komponen aplikasi; fixture test (id tanpa label, dipakai uji trap
    // fokus) tidak termasuk lingkup guard
    else if (/\.jsx$/.test(n) && !/__tests__/.test(p)) out.push(p)
  }
  return out
}

describe('input_label_a11y_888', () => {
  const files = walk(SRC)

  test('semua <input> punya aria-label atau id yang dirujuk label htmlFor', () => {
    const offenders = []
    for (const f of files) {
      const src = readFileSync(f, 'utf8')
      // pisahkan tiap tag <input ...> (multiline)
      const re = /<input\b([\s\S]*?)(\/>|>)/g
      let m
      while ((m = re.exec(src))) {
        const attrs = m[1]
        if (/aria-label=/.test(attrs)) continue
        const idm = attrs.match(/\bid="([^"]+)"/)
        if (idm) {
          // label htmlFor=id ada di file yang sama ATAU file lain di src
          const id = idm[1]
          const linked = files.some(of => readFileSync(of, 'utf8').includes(`htmlFor="${id}"`))
          if (linked) continue
        }
        offenders.push(`${f}: ${attrs.trim().slice(0, 60)}`)
      }
    }
    expect(offenders).toEqual([])
  })

  test('slider ambience SettingsModal terhubung label (sm-amb-slider)', () => {
    const src = readFileSync(join(SRC, 'components', 'SettingsModal.jsx'), 'utf8')
    expect(src).toContain('htmlFor="sm-amb-slider"')
    expect(src).toContain('id="sm-amb-slider"')
  })

  test('input nama preset task punya aria-label tunggal', () => {
    const src = readFileSync(join(SRC, 'components', 'TaskBoard.jsx'), 'utf8')
    const m = src.match(/<input\s+type="text"\s+className="task-preset-input"[\s\S]*?\/>/)
    expect(m).toBeTruthy()
    expect(m[0]).toContain('aria-label')
    // tidak ada aria-label dobel pada tag yang sama
    expect(m[0].match(/aria-label=/g).length).toBe(1)
  })
})
