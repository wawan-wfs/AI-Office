// Siklus 714 — gerbang tick 30 dtk TV lounge: tick connTick hanya repaint
// bila ada yang berubah di kanvas (state non-live, atau umur data melewati
// 60 dtk). Reproduksi logika tick (tanpa THREE/DOM) agar teruji murni.

import { describe, it, expect } from 'vitest';

function makeTick(stateOf, lastOkAt, draw, now = 0) {
  // tiruan logika connTick siklus 714 (lounge.js)
  return function tick(nowMs = now) {
    const tvConn = stateOf();
    if (tvConn.state !== 'live') { draw(); return; }
    const ageSec = tvConn.lastOkAt != null ? Math.floor((nowMs - tvConn.lastOkAt) / 1000) : 0;
    if (ageSec >= 60) draw();
  };
}

describe('tv tick gate 714', () => {
it('tick live dengan umur <60 dtk tidak repaint', () => {
  let n = 0;
  const tick = makeTick(() => ({ state: 'live', lastOkAt: 90_000 }), null, () => n++, 100_000);
  tick();
  expect(n).toBe(0);
});

it('tick live dengan umur >=60 dtk repaint (menit berganti)', () => {
  let n = 0;
  const tick = makeTick(() => ({ state: 'live', lastOkAt: 30_000 }), null, () => n++, 100_000);
  tick();
  expect(n).toBe(1);
});

it('tick non-live selalu repaint (badge stale/down berdetak)', () => {
  let n = 0;
  const tick = makeTick(() => ({ state: 'stale', lastOkAt: 0 }), null, () => n++, 30_000);
  tick(); tick();
  expect(n).toBe(2);
});

it('tick live tanpa lastOkAt tidak repaint (tidak NaN)', () => {
  let n = 0;
  const tick = makeTick(() => ({ state: 'live', lastOkAt: null }), null, () => n++, 100_000);
  tick();
  expect(n).toBe(0);
});
});
