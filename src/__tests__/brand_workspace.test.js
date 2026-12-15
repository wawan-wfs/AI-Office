import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const css = readFileSync(fileURLToPath(new URL('../index.css', import.meta.url)), 'utf8')
const landing = readFileSync(fileURLToPath(new URL('../landing/landing.css', import.meta.url)), 'utf8')

describe('WFS HQ workspace brand and accessibility contracts', () => {
  it('shares the same navy and muted-gold palette as the landing', () => {
    expect(css).toContain('--bg: #080c20')
    expect(css).toContain('--wfs-gold: #d8bb84')
    expect(landing).toContain('#d8bb84')
    expect(css).toContain('--wfs-violet: #ac95ee')
  })
  it('preserves the real user-visible operational panels and keyboard focus', () => {
    for (const selector of ['.dock {', '.panel {', '.dash-card {',
      '.tabs button[aria-selected=true]', '.panel button:focus-visible']) {
      expect(css).toContain(selector)
    }
  })
  it('declares dark color-scheme (native controls render dark)', () => {
    expect(css).toContain('color-scheme: dark')
    const html = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8')
    expect(html).toContain('name="color-scheme" content="dark"')
  })
  it('provides reduced-motion and high-contrast paths', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toContain('@media (prefers-contrast: more)')
  })
  it('covers forced-colors and reduced-transparency for glass chrome (siklus 720-722)', () => {
    const fc = css.split('@media (forced-colors: active)')
    expect(fc.length).toBeGreaterThanOrEqual(3) // chrome umum + panel .wfs-secure-*
    expect(css).toContain('@media (prefers-reduced-transparency: reduce)')
    const rt = css.slice(css.indexOf('@media (prefers-reduced-transparency: reduce)'))
    for (const sel of ['.hdr', '.hud', '.sysmeter', '.dock', '.panel', '.modal', '.pop', '.modal-scrim', '.wfs-secure-panel', '.scene-loading', '.floor-nav', '.ticker', '.anchor .pop', '.panel-footer-hints']) {
      expect(rt).toContain(sel)
    }
    expect(rt).toContain('backdrop-filter: none !important')
    expect(rt).toContain('background: #0a1226 !important')
    expect(rt).toContain('background: rgba(0, 0, 0, 0.92) !important')
  })
  it('upgrades contrast tokens in prefers-contrast: more block (siklus 723)', () => {
    const pc = css.slice(css.indexOf('@media (prefers-contrast: more)'))
    expect(css.match(/@media \(prefers-contrast: more\)/g).length).toBe(1) // konsolidasi siklus 724
    expect(pc).toContain('--text-secondary: #f2f4fb')
    expect(pc).toContain('--text-tertiary: #c9cfde')
    expect(pc).toContain('outline: 3px solid var(--wfs-gold)')
    for (const sel of ['.panel', '.modal', '.dock', '.ibtn', '.btn']) {
      expect(pc).toContain(sel)
    }
  })
  it('landing.css covers prefers-contrast and forced-colors (siklus 725)', () => {
    expect(landing).toContain('@media(prefers-contrast:more)')
    expect(landing).toContain('@media(forced-colors:active)')
    const fc = landing.slice(landing.indexOf('@media(forced-colors:active)'))
    expect(fc).toContain('.landing-button')
    expect(fc).toContain('ButtonText')
    expect(fc).toContain('.landing-hero-glow')
  })
  it('landing.css covers prefers-reduced-transparency (siklus 726)', () => {
    expect(landing).toContain('@media(prefers-reduced-transparency:reduce)')
    const rt = landing.slice(landing.indexOf('@media(prefers-reduced-transparency:reduce)'))
    expect(rt).toContain('.landing-hero-glow')
    expect(rt).toContain('.landing-sculpture-floor')
    expect(rt).toContain('text-shadow:none')
    expect(rt).toContain('.landing-step{background:#0d1330}')
    expect(rt).toContain('.landing-choice{background:#1c2145}')
  })
  it('consolidates prefers-reduced-motion into a single block (siklus 727)', () => {
    expect(css.match(/@media \(prefers-reduced-motion: reduce\)/g).length).toBe(1)
    const rm = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(rm).toContain('animation-duration: .001ms !important')
    expect(rm).toContain('transition: none !important')
    expect(rm).toContain('.hud-amb-btn.active .bar-1')
    expect(rm).toContain('transform: none !important')
  })
  it('covers sticky-hover touch via hover:none pointer:coarse (siklus 731)', () => {
    expect(css).toContain('@media (hover: none) and (pointer: coarse)')
    const st = css.slice(css.indexOf('@media (hover: none) and (pointer: coarse)'))
    for (const sel of ['.kanban-card:hover', '.task-tag-chip:hover', '.div-preset-chip:hover', '.kanban-tag-badge:hover', '.task-detail-tag-chip:hover', '.kanban-move-btn:hover:not(:disabled)', '.btn.primary:hover', '.ibtn:hover .ic']) {
      expect(st).toContain(sel)
    }
    expect(st).toContain('transform: none !important')
    expect(st).toContain('filter: none !important')
    expect(st).toContain('-webkit-tap-highlight-color: transparent')
  })
  it('landing.css covers sticky-hover touch coarse (siklus 732)', () => {
    expect(landing).toContain('@media(hover:none) and (pointer:coarse)')
    const lc = landing.slice(landing.indexOf('@media(hover:none) and (pointer:coarse)'))
    for (const sel of ['.landing-button:hover', '.landing-choice:hover', '.landing-button-primary:hover']) {
      expect(lc).toContain(sel)
    }
    expect(lc).toContain('transform:none!important')
    expect(lc).toContain('-webkit-tap-highlight-color:transparent')
  })
})
