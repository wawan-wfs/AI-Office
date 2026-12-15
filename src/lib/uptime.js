// Format durasi (detik) → teks ringkas "Xj Ym" / "Ym" / "—".
// Murni & anti-poisoning: input non-finite (NaN/±Infinity), bukan angka
// (null/undefined), atau string kosong → '—' fallback aman — konsisten dgn
// pola guard modul lain (motion_math/sim_clock/kamera_focus dll). Numerik
// string dinormalisasi ("90" → "1m"); teks non-angka → '—' (sebelumnya
// "NaNj NaNm" merambat ke HUD).
// Siklus 753 — paritas formatter scene (projectboard_data.fmtUptime, siklus
// 551): ≥1 hari kini 'Nd Nh' — dulu hari dibaca sebagai jam (live 40 hari
// tampil '971j' di chip SysMeter, drift vs papan 3D yang sudah benar).
export function fmtUptime(s) {
  if (s === null || s === undefined || s === '') return '—';
  const n = Number(s);
  if (!Number.isFinite(n)) return '—';
  const d = Math.floor(n / 86400), h = Math.floor((n % 86400) / 3600), m = Math.floor((n % 3600) / 60);
  if (d) return `${d}d ${h}j`;
  return h ? `${h}j ${m}m` : `${m}m`;
}
