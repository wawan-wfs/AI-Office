// Siklus 1180 — stempel `updated_at` task di UI (backlog census: parser tersedia,
// UI belum melukis). formatTaskUpdated satu-sumber di kanban_date.js:
//   - menerima updated_at/updatedAt/updated (bentuk sah API backend real:
//     detik-UNIX float — diverifikasi probe /wfs-api/tasks siklus ini);
//   - delegasi penuh ke formatTaskDate (paritas anti-poisoning 270/564);
//   - TIDAK VALID / tidak ada field → null (pemanggil memutuskan sembunyi).
import { describe, it, expect } from 'vitest';
import { formatTaskUpdated } from '../lib/kanban_date.js';

describe('siklus 1180 — formatTaskUpdated (stempel diperbarui tab Tasks)', () => {
  const NOW = new Date('2026-12-09T10:00:00').getTime();

  it('detik-UNIX real (bentuk API backend) → tanggal valid', () => {
    // 2026-12-09 03:00 UTC ± → hari ini (WIB +7 → 10:00)
    const sec = Math.floor(NOW / 1000);
    const out = formatTaskUpdated({ updated_at: sec }, { now: NOW });
    expect(out).toContain('Hari ini');
    expect(out).not.toBe('—');
  });

  it('ms & bentuk updatedAt/updated → valid juga', () => {
    expect(formatTaskUpdated({ updatedAt: NOW }, { now: NOW })).toContain('Hari ini');
    expect(formatTaskUpdated({ updated: NOW }, { now: NOW })).toContain('Hari ini');
  });

  it('kemarin → label Kemarin', () => {
    const yst = Math.floor((NOW - 86400000) / 1000);
    expect(formatTaskUpdated({ updated_at: yst }, { now: NOW })).toContain('Kemarin');
  });

  it('tanpa field / kosong / tak valid → null (bukan "—")', () => {
    expect(formatTaskUpdated({})).toBeNull();
    expect(formatTaskUpdated({ updated_at: '' })).toBeNull();
    expect(formatTaskUpdated({ updated_at: 'invalid' })).toBeNull();
    expect(formatTaskUpdated(null)).toBeNull();
    expect(formatTaskUpdated('string')).toBeNull();
  });

  it('NaN/Infinity → null (anti-poisoning, paritas parseTimestampMs)', () => {
    expect(formatTaskUpdated({ updated_at: NaN })).toBeNull();
    expect(formatTaskUpdated({ updated_at: Infinity })).toBeNull();
  });
});
