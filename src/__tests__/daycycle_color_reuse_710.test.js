// Siklus 710: daycycle.apply() reuse THREE.Color (background/fog/sun tint) —
// dulu 3 alokasi `new THREE.Color` per pemanggilan apply (tiap menit-sim = 5 dtk
// nyata via auto-advance) murni sampah GC. Guard: jalur runtime apply() tak boleh
// mengalokasikan Color baru; fallback `new THREE.Color` hanya utk harness unit
// test lama yang memberi THREE tanpa Color.
import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

const src = fs.readFileSync(
  fileURLToPath(new URL('../scene/parts/daycycle.js', import.meta.url)), 'utf8');

describe('daycycle color reuse 710', () => {
  it('apply() jalur runtime tanpa alokasi THREE.Color baru', () => {
    const applyBody = src.slice(src.indexOf('function apply('), src.indexOf('resync:'));
    expect(applyBody).toContain('scene.background = __bgCol ||');
    expect(applyBody).toContain('sun.color = (__sunCol');
    const runtimePath = applyBody.split('__bgCol ||')[0];
    expect(runtimePath).not.toContain('new THREE.Color');
    expect(src).toContain('const __bgCol = THREE.Color ?');
  });

  it('Color.set hex int & hex string paritas (semantik reuse = new)', () => {
    const c1 = new THREE.Color(0x24304a).set('#ff8844');
    const c2 = new THREE.Color('#ff8844');
    expect(c1.getHex()).toBe(c2.getHex());
  });
});
