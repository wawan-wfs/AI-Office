import { it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Siklus 883: warning terakhir eslint (react-hooks/exhaustive-deps tagMode di
// useMemo tagStatBase TaskBoard) dihapus — tag:'all' tidak pernah menyentuh
// matchTaskTags, jadi tagMode sengaja tidak dikirim (iner, bukan bug deps).
const src = readFileSync(join(process.cwd(), 'src/components/TaskBoard.jsx'), 'utf8')

it('taskboard_lint_883: useMemo tagStatBase tidak mengirim tagMode di tag all (dengan komentar alasan)', () => {
  const m = src.match(/const tagStatBase = useMemo\(\s*\n\s*(\/\/[^\n]*\n\s*)*\(\) => filterTasks\(tasks, \{[^}]*\}\),\s*\n\s*\[[^\]]*\]\s*\n\s*\)/)
  expect(m).toBeTruthy()
  const block = m[0]
  expect(block).toContain("tag: 'all'")
  expect(block).not.toMatch(/\btagMode\b(?![^\n]*tak dikirim)/)
  expect(block).toMatch(/sengaja tak dikirim/)
})
