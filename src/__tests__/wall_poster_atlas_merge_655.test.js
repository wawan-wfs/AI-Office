// Siklus 655 — konsolidasi atlas poster dinding + merge batch 1 draw call.
// Dulu: 8 poster dinding (furniture) masing-masing punya kanvas 120×160 +
// tekstur + material sendiri (10 poster total dgn 2 besar decor) → 8 draw call
// + 8 CanvasTexture. Siklus 655: SEMUA slogan poster digambar ke SATU kanvas
// atlas 512×128 (4 kolom × 128px, painter 120×160 diskalakan seragam &
// dipusatkan per slot), SATU tekstur + SATU material shared. Napas
// posterBreath (opacity material shared — fase seragam, preseden 653) &
// ganti slogan wallPosterIdx (redraw slot atlas + needsUpdate tekstur shared)
// bekerja di material/tekstur, bukan per-mesh → 8 mesh aman digabung via blok
// merge 655 di OfficeScene (mergeMapped, pola 649/652/653) → 1 draw call.
// Guard ini mengunci: (1) furniture.js memakai atlas 512×128 + material shared
// per mesh poster, (2) blok merge 655 ada & setelah blok 653, (3) redraw loop
// 524 mendukung jalur atlas (drawFn) tanpa mengubah kontrak wallPosterCanvases.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

const furn = readFileSync(join(process.cwd(), 'src/scene/parts/furniture.js'), 'utf8');
const src = readFileSync(join(process.cwd(), 'src/scene/OfficeScene.js'), 'utf8');

describe('wall_poster_atlas_merge_655 — atlas poster dinding shared', () => {
  it('furniture.js: atlas 512×256, satu tekstur + satu material shared utk semua poster', () => {
    expect(furn).toMatch(/ATLAS_W = 512, ATLAS_H = 256/);
    expect(furn).toMatch(/const atlasMat = uiMaterial\(new THREE\.MeshBasicMaterial\(\{ map: atlasTex, transparent: true \}\)\)/);
    // setiap plane poster memakai material shared atlasMat (bukan material baru)
    expect(furn).toMatch(/new THREE\.Mesh\(__gPlane\(POSTER_W, POSTER_H\), atlasMat\)/);
    expect(furn).not.toMatch(/new THREE\.MeshBasicMaterial\(\{ map: pTex/); // per-mesh texture lama hilang
  });

  it('OfficeScene: blok merge 655 (mergeMapped) ada & setelah blok partisi 653', () => {
    expect(src).toMatch(/mergeObject3DStatic\(__posters655,office,\{keepRoots:true,mergeMapped:true\}\)/);
    const i653 = src.indexOf('__mergedParts=mergeObject3DStatic');
    const i655 = src.indexOf('__mergedPosters=mergeObject3DStatic');
    expect(i653).toBeGreaterThan(-1);
    expect(i655).toBeGreaterThan(i653);
  });

  it('redraw slogan 524 mendukung jalur atlas (drawFn) & tetap jalur kanvas lama', () => {
    expect(src).toMatch(/if\(pc\.atlas&&pc\.drawFn\)/);
    expect(src).toMatch(/drawPoster\(pc\.cv\.getContext\('2d'\), pc\.col, wallPosterTextFor\(pc\.idx,wp\)\)/);
  });
});
