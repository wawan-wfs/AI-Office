import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Siklus 882: eslint src kini 0 error (satu-satunya disable set-state-in-effect
// di ActionMenu efek mount scene + efek open wajib punya justifikasi inline).
const src = readFileSync(join(process.cwd(), 'src/components/ActionMenu.jsx'), 'utf8')

it('actionmenu_882: tiap eslint-disable set-state-in-effect punya justifikasi', () => {
  const lines = src.split('\n')
  const disables = lines.filter(l => l.includes('react-hooks/set-state-in-effect'))
  expect(disables.length).toBeGreaterThanOrEqual(2)
  for (const l of disables) {
    expect(l).toMatch(/--\s*sinkronisasi/)
  }
})

it('actionmenu_882: tidak ada setState sinkron tanpa disable di ActionMenu', () => {
  const lines = src.split('\n')
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(set|if \(s).*set(Names|Rot)On\(/.test(lines[i])) {
      const window = lines.slice(Math.max(0, i - 3), i + 1).join('\n')
      if (window.includes('useEffect') && !window.includes('eslint-disable')) {
        throw new Error('setState dalam effect tanpa eslint-disable di baris ' + (i + 1))
      }
    }
  }
})
