import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Siklus 652: konsolidasi material kaca balustrade terraces + merge batch
// transparan. GlassRail() tadinya instance unik per mesh (13 draw call
// transparan); kini SATU material shared (warna kaca tak pernah dianimasikan
// runtime → aman), mesh dikumpulkan di glassRails (deck via push, tangga via
// tag __glassRail + traverse) lalu di-merge dgn {mergeMapped:true} yang
// melewati filter transparan merger.
const root = resolve(__dirname, '..', '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const terrSrc = read('src/scene/parts/terraces.js');
const osSrc = read('src/scene/OfficeScene.js');

describe('char_glass_rail_merge_652', () => {
  it('terraces: GlassRail mengembalikan SATU material shared (bukan instance per mesh)', () => {
    expect(terrSrc).toMatch(/const glassRailMat = new THREE\.MeshPhysicalMaterial\(/);
    expect(terrSrc).toMatch(/const GlassRail = \(\) => glassRailMat;/);
    // tidak ada lagi "new THREE.MeshPhysicalMaterial" di dalam arrow GlassRail
    expect(terrSrc).not.toMatch(/const GlassRail = \(\) => new THREE\.MeshPhysicalMaterial/);
  });

  it('terraces: semua mesh kaca terkumpul — deck via push, tangga via tag __glassRail', () => {
    expect(terrSrc).toContain('glassRails.push(glass);');
    expect(terrSrc).toMatch(/railGlass\.userData\.__glassRail = true/);
    // keempat tangga dikumpulkan via collectGlass (traverse di-guard)
    expect(terrSrc).toMatch(/const collectGlass = \(root\) => \{ if \(root && typeof root\.traverse === 'function'\)/);
    expect(terrSrc).toMatch(/\[stair1Left, stair1Right, stair2Left, stair2Right\]\.forEach\(collectGlass\)/);
    expect(terrSrc).toMatch(/glassRails, \/\/ siklus 652/);
  });

  it('OfficeScene: blok merge 652 dgn keepRoots+mergeMapped, SETELAH blok 651', () => {
    expect(osSrc).toMatch(
      /mergeObject3DStatic\(__terraces\.glassRails,office,\{keepRoots:true,mergeMapped:true\}\)/,
    );
    const idx651 = osSrc.indexOf('__terraces.stepStrips.forEach((s)');
    const idx652 = osSrc.indexOf('__terraces.glassRails,office');
    expect(idx651).toBeGreaterThan(-1);
    expect(idx652).toBeGreaterThan(idx651);
  });
});
