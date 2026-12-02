// Dekorasi tambahan kantor WFS Project: poster motivasi, tanaman besar sudut,
// partisi kaca antar tim, rug area tengah, lampu lantai hangat.
// Builder berbasis konteks (THREE, office, M, drawPoster) — pola sama dgn furniture.js.
import { drawPoster } from './poster_canvas.js';
import { setCharGeoThree, geoBox as __gBox, geoCyl as __gCyl, geoSph as __gSph, geoPlane as __gPlane } from './char_geo_cache.js';
import { AMBER_ACCENT, PINK_ACCENT, DC_POT_CLAY, DC_LEAF_A, DC_LEAF_B, DC_GLASS, DC_RUG_OUTER, DC_RUG_INNER, DC_LOUNGE_LIGHT } from '../../lib/ui_palette.js';
import { uiTexture, uiMaterial } from './ui_colorspace.js';

export function createDecor(ctx) {
  const { THREE, office, M } = ctx;
  setCharGeoThree(THREE); // siklus 622: geometri statis decor lewat cache shared
  const add = (m) => office.add(m);

  // Poster motivasi (teks, warna, x) — kanvas 256×340 + plane 1.1×1.45 di dinding belakang
  // Siklus 522: teks/warna poster berganti slogan (drawPoster dipanggil ulang
  // dari OfficeScene saat posterSloganIdx berubah) — kanvas + tekstur diekspos.
  const POSTER_BASE = [['SHIP IT', AMBER_ACCENT, 3.0], ['CODE\nCOFFEE', PINK_ACCENT, 5.2]];
  const posterCanvases = [];
  const posterMeshes = POSTER_BASE.map(([txt, col, x]) => {
    const pc = document.createElement('canvas'); pc.width = 256; pc.height = 340;
    drawPoster(pc.getContext('2d'), col, txt); // painter (ctx, color, text) — dulu arg tertukar (bug visual poster lounge)
    const pTex = uiTexture(new THREE.CanvasTexture(pc));
    const pm = new THREE.Mesh(__gPlane(1.1, 1.45), uiMaterial(new THREE.MeshBasicMaterial({ map: pTex, transparent: true })));
    pm.position.set(x + 5.0, 2.4, 9.2); pm.rotation.y = Math.PI;
    (pm.userData = pm.userData || {}).__poster = true; // siklus 509: napas poster dinding
    add(pm); posterCanvases.push({ cv: pc, tex: pTex }); return pm;
  });

  // Tanaman besar di sudut (pot + 5 helai daun per tanaman)
  const pots = [];
  const plants = [[11.4, -8.6], [-11.4, 8.6], [11.4, 8.6]].map(([x, z]) => {
    const pot = new THREE.Mesh(__gCyl(.35, .28, .55, 10), M(DC_POT_CLAY));
    pot.position.set(x, .28, z); add(pot); pots.push(pot);
    const leaves = [];
    for (let i = 0; i < 5; i++) {
      const lf = new THREE.Mesh(__gSph(.38 - i * .03, 8, 6), M(i % 2 ? DC_LEAF_A : DC_LEAF_B));
      lf.userData.skipMerge = true; // siklus 635: daun bersway via plantSway — jangan di-merge
      lf.position.set(x + Math.sin(i * 1.9) * .15, .85 + i * .32, z + Math.cos(i * 1.9) * .15);
      add(lf); leaves.push(lf);
    }
    return { pot, leaves };
  });

  // Partisi kaca rendah antar kelompok tim (tampilan zona)
  // Siklus 653: material SHARED antar partisi — opacity dianimasikan runtime
  // via glassShimmer, tetapi animasinya bekerja pada MATERIAL (sama utk semua
  // partisi) sehingga mesh aman digabung batch (merge 653 di OfficeScene).
  const __partMat = new THREE.MeshLambertMaterial({ color: DC_GLASS, transparent: true, opacity: .18 });
  const partitions = [[-6, -0.8], [-2, -0.8], [2, -0.8]].map(([x, z]) => {
    const gl = new THREE.Mesh(__gBox(.04, .9, 2.2), __partMat);
    gl.position.set(x, .5, z + 0.3); gl.rotation.y = 0; gl.renderOrder = 2;
    add(gl); return gl;
  });

  // Rug dekoratif area tengah (biru luar + oranye dalam)
  const rug = new THREE.Mesh(__gBox(3.6, .015, 2.4),
    new THREE.MeshLambertMaterial({ color: DC_RUG_OUTER, transparent: true, opacity: .85 }));
  rug.position.set(0, .02, 4.5); rug.receiveShadow = true; add(rug);
  const rugInner = new THREE.Mesh(__gBox(2.6, .017, 1.6),
    new THREE.MeshLambertMaterial({ color: DC_RUG_INNER, transparent: true, opacity: .85 }));
  rugInner.position.set(0, .022, 4.5); add(rugInner);

  // Lampu lantai hangat di area lounge
  const loungeLight = new THREE.PointLight(DC_LOUNGE_LIGHT, .9, 9, 1.6);
  loungeLight.position.set(-9.5, 2.4, -1); add(loungeLight);

  return { posterMeshes, posterCanvases, plants, pots, partitions, rug, rugInner, loungeLight };
}
