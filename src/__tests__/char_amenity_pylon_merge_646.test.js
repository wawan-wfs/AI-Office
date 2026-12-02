import { describe, it, expect, vi } from 'vitest';

// Siklus 646: merge batch statis peralatan furniture + pylon terraces.
vi.mock('three', () => {
  const mk = (extra = {}) => {
    const inst = {
      position: { set: vi.fn(), y: 0, x: 0, z: 0 },
      rotation: { set: vi.fn(), y: 0 },
      userData: {},
      children: [],
      add(...c) { c.forEach((x) => this.children.push(x)); },
      updateMatrixWorld: vi.fn(),
      traverse(fn) { fn(this); this.children.forEach((c) => c.traverse(fn)); },
      remove(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); },
      isMesh: false,
      ...extra,
    };
    return inst;
  };
  const Group = class { constructor(){ Object.assign(this, mk()); } };
  const Mesh = class extends Group { constructor(g, m){ super(); this.geometry = g; this.material = m; this.isMesh = true; } };
  const MeshLambertMaterial = class { constructor(o){ Object.assign(this, o || {}); this.isMeshLambertMaterial = true; } };
  const MeshBasicMaterial = class { constructor(o){ Object.assign(this, o || {}); this.isMeshBasicMaterial = true; } };
  return {
    Group, Mesh, MeshLambertMaterial, MeshBasicMaterial,
    default: { Group, Mesh, MeshLambertMaterial, MeshBasicMaterial },
  };
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const src = (p) => readFileSync(resolve(process.cwd(), p), 'utf8');

describe('char_amenity_pylon_merge_646', () => {
  it('furniture mengekspos amenityGroups berisi dispenser/printer/sofa/pantry', () => {
    const t = src('src/scene/parts/furniture.js');
    expect(t).toMatch(/amenityGroups\s*=\s*\[dispenser,\s*printer,\s*sofa,\s*pantry\]/);
    expect(t).toMatch(/return\s*\{[^}]*amenityGroups/);
  });

  it('OfficeScene mem-merge amenityGroups + pylonGroups dgn keepRoots:true', () => {
    const t = src('src/scene/OfficeScene.js');
    expect(t).toMatch(/Array\.isArray\(__furn\.amenityGroups\)\)\s*mergeObject3DStatic\(__furn\.amenityGroups,\s*office,\s*\{\s*keepRoots:\s*true\s*\}\)/);
    expect(t).toMatch(/Array\.isArray\(__terraces\.pylonGroups\)\)\s*mergeObject3DStatic\(__terraces\.pylonGroups,\s*office,\s*\{\s*keepRoots:\s*true\s*\}\)/);
    // urutan: amenity sebelum pylon, keduanya setelah blok racks 640
    const iA = t.indexOf('__furn.amenityGroups');
    const iP = t.indexOf('__terraces.pylonGroups');
    const iR = t.indexOf('__server.racks');
    expect(iR).toBeGreaterThan(-1);
    expect(iA).toBeGreaterThan(iR);
    expect(iP).toBeGreaterThan(iA);
  });

  it('terraces: pylonRingMat material unik, ring pakai pylonRingMat, vLed skipMerge, pylonGroups dikumpulkan', () => {
    const t = src('src/scene/parts/terraces.js');
    expect(t).toMatch(/const pylonRingMat\s*=\s*new THREE\.MeshLambertMaterial/);
    expect(t).toMatch(/new THREE\.Mesh\(__gBox\(0\.76,\s*0\.10,\s*0\.76\),\s*pylonRingMat\)/);
    expect(t).toMatch(/vLed\.userData\.skipMerge\s*=\s*true/);
    expect(t).toMatch(/pylonGroups\.push\(colGroup\)/);
    expect(t).toMatch(/return\s*\{[^}]*pylonGroups/);
    // terraceGroups tidak mengandung pylonGroups (setMode tak menyapu ring)
    expect(t).not.toMatch(/terraceGroups\.push\(colGroup\)/);
  });
});
