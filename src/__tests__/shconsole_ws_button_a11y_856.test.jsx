import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

const file = resolve(__dirname, '..', 'components', 'ShConsole.jsx')
const src = readFileSync(file, 'utf8')

describe('Siklus 856 — nama aksesibel tombol aksi workspace ShConsole', () => {
  it('tombol navigasi file punya aria-label', () => {
    expect(src).toContain('aria-label="Refresh"')
    expect(src).toContain('aria-label="Naik satu folder"')
  })

  it('tombol lifecycle workspace punya aria-label kontekstual', () => {
    expect(src).toContain('aria-label={`Restart workspace ${normalizeClipText(wsId)}`}')
    expect(src).toContain('aria-label={`Stop workspace ${normalizeClipText(wsId)}`}')
    expect(src).toContain('aria-label={`Start workspace ${normalizeClipText(wsId)}`}')
  })

  it('tombol preset test punya aria-label kontekstual', () => {
    expect(src).toContain('aria-label="Test Python di container"')
    expect(src).toContain('aria-label="Test Node di container"')
  })

  it('tombol aksi workspace tetap menjalankan handler sebelumnya', () => {
    expect(src).toContain("onClick={() => loadWsFiles(wsId, '')}")
    expect(src).toContain("sbAction(wsId, 'restart')")
    expect(src).toContain("sbAction(wsId, 'stop')")
    expect(src).toContain("sbAction(wsId, 'start')")
    expect(src).toContain("runPreset(wsId, 'py')")
    expect(src).toContain("runPreset(wsId, 'node')")
  })
})
