// Guard siklus 706: zoneAgentCount dilengkapi cache versi (lastVersionedCount).
// Pemanggil (OfficeScene 527) melewatkan Map cache per-sprite: bila versi agen
// tak berubah sejak hitungan terakhir, hitungan cache dipakai tanpa iterasi
// ulang 26 agen per label per frame. Versi berubah → hitung ulang & simpan.
import { describe, it, expect } from 'vitest';
import { zoneAgentCount } from '../scene/parts/zone_label_canvas.js';

const Z = { x: 0, z: 0, w: 10, d: 10 };
function mkAgent(sx, sz, sv = true) {
  return { state: 'onsite', home: { x: sx, z: sz },
    walker: { visible: sv, position: { x: sx, z: sz } },
    sittingChar: { visible: !sv, position: { x: sx, z: sz } } };
}

describe('zoneAgentCount cache versi (706)', () => {
  it('versi sama → cache dipakai, tanpa iterasi agen', () => {
    const cache = new Map();
    const agents = [mkAgent(-2, 1), mkAgent(2, -1)];
    expect(zoneAgentCount(Z, agents, cache, 7, 'k1')).toBe(2);
    // panggilan ulang versi sama: hasil dari cache (agen diganti pun tak dibaca)
    expect(zoneAgentCount(Z, [mkAgent(0, 0)], cache, 7, 'k1')).toBe(2);
  });
  it('versi berubah → hitung ulang & cache diperbarui', () => {
    const cache = new Map();
    const agents = [mkAgent(-2, 1), mkAgent(2, -1)];
    expect(zoneAgentCount(Z, agents, cache, 7, 'k2')).toBe(2);
    agents[1] = mkAgent(50, 50); // keluar zona
    expect(zoneAgentCount(Z, agents, cache, 8, 'k2')).toBe(1);
    expect(cache.get('k2').count).toBe(1);
  });
  it('tanpa cache → perilaku lama (selalu iterasi) tetap benar', () => {
    expect(zoneAgentCount(Z, [mkAgent(0, 0)])).toBe(1);
  });
});
