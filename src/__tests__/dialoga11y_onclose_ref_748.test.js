// Siklus 748: onClose via ref — pasang ulang efek tiap render (closure inline)
// tidak boleh me-restore fokus ke pemicu lalu re-fokus dialog berulang kali.
// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useState } from 'react'
import { useDialogA11y } from '../lib/dialogA11y.js'

describe('dialogA11y onClose-ref 748', () => {
  it('efek tak dipasang ulang saat onClose berubah identitas (open tetap true)', () => {
    const el = document.createElement('div')
    el.setAttribute('role', 'dialog')
    const btn = document.createElement('button')
    el.appendChild(btn)
    document.body.appendChild(el)
    document.body.appendChild(btn.cloneNode(true)) // pemicu di luar dialog
    const restoreSpy = vi.spyOn(btn, 'focus')
    const focusSpy = vi.spyOn(el, 'focus')

    const { rerender } = renderHook(({ close }) => useDialogA11y({ open: true, onClose: close, ref: { current: el } }), {
      initialProps: { close: vi.fn() },
    })
    const before = focusSpy.mock.calls.length
    // re-render dengan closure BARU (pola pemanggil nyata) — open tetap true
    rerender({ close: vi.fn() })
    rerender({ close: vi.fn() })
    // tanpa fix: cleanup memanggil trigger.focus() (restore churn) + re-fokus dialog
    expect(focusSpy.mock.calls.length).toBe(before)
    expect(restoreSpy).not.toHaveBeenCalled()

    // perilaku inti tetap: Escape tetap memanggil onClose TERBARU
    const latest = vi.fn()
    rerender({ close: latest })
    act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) })
    expect(latest).toHaveBeenCalledTimes(1)
    document.body.innerHTML = ''
  })
})
