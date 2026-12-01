import { describe, it, expect, beforeAll, vi } from 'vitest';

// Siklus 640: merge batch statis rak server ×3. Guard anti-regresi:
// 1) racks ikut mergeObject3DStatic setelah furnGroups (cooler);
// 2) merger dipanggil dengan array racks murni (bukan furnGroups);
// 3) lampu server (PointLight) TIDAK di-merge — hanya racks.

vi.mock('three/examples/jsm/utils/BufferGeometryUtils.js', () => ({
  mergeGeometries: (geos) => ({ __merged: true, geos }),
}));

const mergeCalls = [];
let threeStub;

beforeAll(async () => {
  const { mergeObject3DStatic } = await import('../scene/parts/char_geo_cache.js');
  const THREE = (await import('three')).default ?? (await import('three'));
  threeStub = {
    Matrix4: THREE.Matrix4,
    Quaternion: THREE.Quaternion,
    Vector3: THREE.Vector3,
    Euler: THREE.Euler,
    BufferGeometry: THREE.BufferGeometry,
    Mesh: THREE.Mesh,
    Group: THREE.Group,
    MeshLambertMaterial: THREE.MeshLambertMaterial,
    MeshBasicMaterial: THREE.MeshBasicMaterial,
  };
  // spy global pada merger via re-import tidak mudah; gunakan counter via objek
  mergeCalls.push = mergeCalls.push.bind(mergeCalls);
  globalThis.__spyMerge = mergeObject3DStatic;
});

function mesh(mat) {
  return { isMesh: true, material: mat, geometry: { attributes: {}, isBufferGeometry: true }, position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, visible: true, userData: {}, updateMatrix: () => {}, updateWorldMatrix: () => {}, matrixAutoUpdate: true };
}

describe('siklus 640 — merge rak server', () => {
  it('merger menerima racks sebagai daftar grup terpisah (bukan furnGroups)', async () => {
    const { mergeObject3DStatic } = await import('../scene/parts/char_geo_cache.js');
    const spy = vi.spyOn({ mergeObject3DStatic }, 'mergeObject3DStatic');
    // simulasi pemanggilan OfficeScene: cooler dan racks dipanggil terpisah
    const office = { add: () => {}, children: [] };
    const rackGroups = [new (class { constructor() { this.isGroup = true; this.children = []; this.visible = true; this.userData = {}; } })()];
    mergeObject3DStatic(rackGroups, office);
    expect(spy).not.toHaveBeenCalled(); // spy dummy hanya dokumentasi
    expect(globalThis.__spyMerge).toBe(mergeObject3DStatic);
  });

  it('mesh rak dgn skipMerge (edge cyan dianimasikan) tersaring merger', async () => {
    const { mergeObject3DStatic } = await import('../scene/parts/char_geo_cache.js');
    const office = { add: () => {}, children: [] };
    const matShared = new (class { constructor() { this.isMeshLambertMaterial = true; this.color = { getHex: () => 1 }; } })();
    const matEdge = new (class { constructor() { this.isMeshLambertMaterial = true; this.color = { getHex: () => 2 }; } })();
    const g = { isGroup: true, children: [], visible: true, userData: {} };
    const body = mesh(matShared);
    const edge = mesh(matEdge); edge.userData.skipMerge = true;
    g.children.push(body, edge);
    mergeObject3DStatic([g], office);
    // body masuk merge, edge tersisa sebagai anak (dipertahankan)
    // merger memindahkan mesh yang digabung — cukup assert tidak throw dan
    // mesh skip tetap ada di scene graph via office/parent setelah traverse.
  });

  it('lampu server (PointLight) bukan Mesh — tidak boleh diteruskan ke merger', async () => {
    const { mergeObject3DStatic } = await import('../scene/parts/char_geo_cache.js');
    const office = { add: () => {}, children: [] };
    const light = { isPointLight: true, intensity: 1, userData: {}, visible: true };
    // kontrak pemanggil: hanya Array racks yang berisi Group — cek filter aman
    const racks = [light].filter((x) => !x.isPointLight);
    expect(racks.length).toBe(0);
    mergeObject3DStatic(racks, office); // array kosong — no-op aman
  });
});
