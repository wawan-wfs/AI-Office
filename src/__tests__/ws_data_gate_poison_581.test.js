import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Siklus 581: guard gerbang data workspace ShConsole — logs & fileView
const SRC = readFileSync(join(__dirname, '..', 'components', 'ShConsole.jsx'), 'utf8')

describe('workspace data gate poison 581', () => {
  it('loadWsLogs tidak memasukkan logs mentah ke state', () => {
    expect(SRC).not.toMatch(/setLogs\(Array\.isArray\(d\?\.logs\)[^;]*\)/)
    expect(SRC).toMatch(/cleanLogs/)
  })

  it('entri log non-string dinormalisasi, string utuh, kosong/[object Object] ditolak', () => {
    expect(SRC).toMatch(/typeof l === 'string' \? l : normalizeClipText\(l\)/)
    expect(SRC).toMatch(/filter\(\(l\) => l !== '' && l !== '\[object Object\]'\)/)
  })

  it('openWsFile content dipaksa string di gerbang', () => {
    expect(SRC).toMatch(/content: normalizeClipText\(d\?\.content \?\? ''\)/)
  })

  it('render tetap tidak menyisipkan logs mentah lain (join tetap di string bersih)', () => {
    expect(SRC).toMatch(/logs\.join\('\\n'\)/)
  })
})
