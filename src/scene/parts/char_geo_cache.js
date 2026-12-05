// Cache geometri karakter (siklus 617) — buildChar() membuat geometri Box/Cylinder/
// Sphere BARU untuk setiap agen (26 agen × 2 pose duduk/berdiri ≈ 1.500+ BufferGeometry
// dengan dimensi identik). GPU upload berlipat & memori terbuang. Semua karakter
// memakai dimensi literal yang sama → satu cache Map<string, geometry> per modul:
// kunci "kind:args" (mis. "cyl:.052,.044,.52,12"). Geometri cache TIDAK di-dispose
// per-agen (shared) — pelepasan hanya via resetCharGeoCache() saat scene destroy.
// THREE disuntik via setCharGeoThree() dari OfficeScene sehingga tetap bisa diuji
// unit dengan mock (pola sama dgn parts lain yang menerima THREE).

import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let T = null;
const cache = new Map();

/** Suntik dependensi THREE sekali dari pemilik scene. */
export function setCharGeoThree(three) { T = three; }

/** Jumlah entri cache (diagnostik/guard). */
export function charGeoCacheSize() { return cache.size; }

/** Ambil geometri dari cache; buat sekali bila belum ada (kunci string stabil). */
export function cachedGeo(key, make) {
  let g = cache.get(key);
  if (!g) { g = make(T); cache.set(key, g); }
  return g;
}

/** Kosongkan cache (scene destroy) — geometri shared ikut dilepas di sini. */
export function resetCharGeoCache() { cache.clear(); }

// ── Siklus 630: merge batch statis ──
// Gabungkan mesh statis dgn material sama ke satu BufferGeometry per material
// (draw call ~N mesh → ~jumlah material unik). Hanya mesh yang aman: geometry
// cache dipakai ulang banyak mesh → clone per mesh dgn world-matrix lalu merge.
// Mesh di-skip jika: bukan Mesh, tanpa geometry/posisi, punya map tekstur unik
// (canvas screen/nameplate), transparan (blob shadow/glow), atau userData.skipMerge.
export function mergeObject3DStatic(groups, parent, opts) {
  if (!T) return [];
  const keepRoots = !!(opts && opts.keepRoots); // siklus 636: root grup dgn anak non-mesh (PointLight) dipertahankan
  const byMat = new Map();
  const remove = [];
  const mergedOut = []; // siklus 639: mesh hasil merge dikembalikan — pemanggil bisa menandai ulang userData (mis. __ceil)
  // siklus 635: subtree beranimasi (karakter robot, label sprite, lampu) ditandai
  // skipSubtree pada ancestor → seluruh keturunannya di-skip dari merge.
  const skipped = new Set();
  const isSkipped = (o) => {
    for (let p = o; p; p = p.parent) { if (skipped.has(p)) return true; }
    return false;
  };
  groups.forEach((root) => {
    if (!root) return;
    skipped.clear();
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (o.userData && o.userData.skipSubtree) skipped.add(o);
      if (isSkipped(o)) return;
      if (!o.isMesh || o.userData.skipMerge) return;
      // siklus 631: mesh beranimasi (cupLift/magTilt) tak boleh ikut merge —
      // posisi/rotasinya diubah runtime via ref asli.
      if (o.userData.__cupBasis !== undefined || o.userData.__magBasis !== undefined) return;
      if (o.userData.__book !== undefined) return; // siklus 633: bookNudge
      const m = o.material;
      if (!m || (m.transparent && !(opts && opts.mergeMapped)) || (m.map && !(opts && opts.mergeMapped))) return;
      const g = o.geometry;
      if (!g || !g.attributes || !g.attributes.position) return;
      let e = byMat.get(m);
      if (!e) { e = { mat: m, geoms: [] }; byMat.set(m, e); }
      const c = g.clone();
      c.applyMatrix4(o.matrixWorld);
      e.geoms.push(c);
      remove.push(o);
    });
  });
  if (!byMat.size) return mergedOut;
  remove.forEach((o) => { if (o.parent) o.parent.remove(o); });
  if (!keepRoots) groups.forEach((root) => { if (root.parent) root.parent.remove(root); });
  byMat.forEach((e) => {
    let merged;
    try { merged = mergeGeometries(e.geoms, false); }
    catch { return; }
    if (!merged) return;
    const mesh = new T.Mesh(merged, e.mat);
    mesh.userData.skipMerge = true; // siklus 630/700: hasil merge tak boleh di-merge ulang (audit duplikat)
    mesh.userData.__mergedBatch = true;
    if (parent) parent.add(mesh);
    mergedOut.push(mesh);
  });
  return mergedOut;
}

// Helper siap pakai dgn kunci kanonik — dipakai buildChar mengganti `new THREE.Xxx`.
export const geoBox = (w, h, d) => cachedGeo(`box:${w},${h},${d}`, (T3) => new T3.BoxGeometry(w, h, d));
export const geoCyl = (...a) => cachedGeo(`cyl:${a.join(',')}`, (T3) => new T3.CylinderGeometry(...a));
export const geoSph = (...a) => cachedGeo(`sph:${a.join(',')}`, (T3) => new T3.SphereGeometry(...a));
export const geoPlane = (...a) => cachedGeo(`plane:${a.join(',')}`, (T3) => new T3.PlaneGeometry(...a));
/** Lingkaran (jam dinding, ring dekoratif) — siklus 626. */
export const geoCircle = (...a) => cachedGeo(`circle:${a.join(',')}`, (T3) => new T3.CircleGeometry(...a));
export const geoRing = (...a) => cachedGeo(`ring:${a.join(',')}`, (T3) => new T3.RingGeometry(...a));
/** Kapsul (kepala robot) — siklus 702: dulu dibuat baru per instans robot. */
export const geoCapsule = (...a) => cachedGeo(`cap:${a.join(',')}`, (T3) => new T3.CapsuleGeometry(...a));

// ── Cache material karakter (siklus 618) ──────────────────────────────────────
// Dulu M()/MB() membuat MeshLambert/BasicMaterial BARU per mesh → ribuan material
// duplikat (26 agen × 2 pose × ~30 pangsa) untuk kombinasi warna yang hanya sedikit.
// Material per warna+jenis dishare (immutable — warna tak pernah diubah runtime;
// badge status punya material sendiri non-cache via MBc()). Kunci "lamb:<hex>" /
// "basic:<hex>".
const matCache = new Map();

/** Jumlah entri cache material (diagnostik/guard). */
export function charMatCacheSize() { return matCache.size; }

/** Material cache: kunci sama → instance sama. `mk` terima THREE tersuntik. */
export function cachedMat(key, mk) {
  let m = matCache.get(key);
  if (!m) { m = mk(T); matCache.set(key, m); }
  return m;
}

/** Kosongkan cache material (scene destroy) — material shared dilepas di sini. */
export function resetCharMatCache() { matCache.clear(); }

/** MeshLambertMaterial cache per warna (hex/number/string). */
export const matLambert = (c) => cachedMat(`lamb:${c}`, (T3) => new T3.MeshLambertMaterial({ color: c }));

/** MeshBasicMaterial cache per warna. */
export const matBasic = (c) => cachedMat(`basic:${c}`, (T3) => new T3.MeshBasicMaterial({ color: c }));

/** MeshBasicMaterial NON-cache — untuk mesh yang warnanya diubah runtime (badge status). */
export const matBasicUnique = (c) => new T.MeshBasicMaterial({ color: c });
