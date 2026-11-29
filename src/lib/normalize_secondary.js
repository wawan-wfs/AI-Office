// SATU SUMBER normalisasi field sekunder (siklus 579 — konsolidasi doktrin
// satu sumber, paritas clip.js/url_safe.js). Sebelumnya didefinisikan ulang
// identik 5× (ShConsole, TaskBoard, AgentInspector, TeamStats, Dashboard,
// SecureProjectPanel) — risiko divergensi saat satu salinan diperbaiki dan
// salinan lain tertinggal. Field sekunder bentuk sah API (objek/array/null)
// tak boleh me-render '[object Object]' atau melempar.
// null/undefined/'' → '', string/angka/boolean → String, lainnya → JSON.
export function normalizeSecondary(v) {
  if (v == null || v === '') return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  try { return JSON.stringify(v) ?? ''; } catch { return ''; }
}
