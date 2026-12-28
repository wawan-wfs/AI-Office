// @vitest-environment jsdom
// Siklus 854: OverlayHelp — empty-state hasil pencarian shortcut memakai role="status"
// sehingga "Tidak ada shortcut yang cocok" diumumkan screen reader tanpa mengubah alur pencarian/tab.
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import OverlayHelp from '../components/OverlayHelp';

afterEach(cleanup);

async function openShortcutStep() {
  render(<OverlayHelp show onClose={() => {}} />);
  for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole('button', { name: /Berikutnya/ }));
  return screen.getByLabelText('Cari shortcut');
}

describe('overlay_help_empty_status_854 — empty-state pencarian shortcut', () => {
  it('pesan kosong hasil pencarian punya role="status"', async () => {
    const input = await openShortcutStep();
    fireEvent.change(input, { target: { value: 'zzz-tidak-ada-istilah-ini' } });
    const empty = screen.getByText(/Tidak ada shortcut yang cocok/);
    expect(empty.getAttribute('role')).toBe('status');
  });

  it('empty-state tidak muncul saat hasil pencarian ada', async () => {
    const input = await openShortcutStep();
    fireEvent.change(input, { target: { value: 'kamera' } });
    expect(screen.queryByText(/Tidak ada shortcut yang cocok/)).toBeNull();
    expect(screen.getByText('Sudut Kamera Preset')).toBeTruthy();
  });
});
