// Guard siklus 660: halo seleksi karakter → SATU InstancedMesh + instanceColor
// Pool __charHaloPool diisi addHaloRing (buildChar); blok instancing 660 di
// OfficeScene membuat __charHaloMesh dgn geometri ring shared, warna per agen
// via setColorAt, dan sinkron __syncCharHalos dipanggil di animate.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const src = readFileSync(resolve(__dirname, '../scene/OfficeScene.js'), 'utf8');

describe('char halo instanced 660', () => {
  it('pool + addHaloRing terdaftar; buildChar memanggil addHaloRing (bukan mesh ring per agen)', () => {
    expect(src.includes('__charHaloPool=[]')).toBe(true);
    expect(src.includes('function addHaloRing(obj,color)')).toBe(true);
    expect(src.includes('addHaloRing(g, agent.color)')).toBe(true);
    // mesh ring lama per agen sudah hilang
    expect(src.includes('const baseHalo=new THREE.Mesh(__gRing(.18,.22,16)')).toBe(false);
  });

  it('blok instancing 660: InstancedMesh + instanceColor + setColorAt', () => {
    expect(src.includes('__charHaloMesh=new THREE.InstancedMesh(')).toBe(true);
    expect(src.includes('__gRing(.18,.22,16)')).toBe(true);
    expect(src.match(/instanceColor=new THREE\.InstancedBufferAttribute/g) || []).toHaveLength(1);
    expect(src.includes('setColorAt(i,__cq)')).toBe(true);
  });

  it('sinkron __syncCharHalos dipanggil di animate + hook terdaftar SCENE_HOOKS', () => {
    expect(src.includes('window.__syncCharHalos=__syncCharHalos')).toBe(true);
    expect(src.includes('if(window.__syncCharHalos)window.__syncCharHalos()')).toBe(true);
    const hooks = readFileSync(resolve(__dirname, '../scene/parts/scene_hooks.js'), 'utf8');
    expect(hooks.includes("'__syncCharHalos', '__charHaloPool'")).toBe(true);
  });
});
