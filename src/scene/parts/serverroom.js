// Server room (3 rak server dgn LED berkedip) + water cooler kantor WFS Project.
// Builder berbasis konteks (THREE, office, M, MB) — pola sama dgn cafe.js/decor.js.
// LED dikembalikan lewat refs.leds utk animasi blink di OfficeScene (fase & laju acak per LED).
// Siklus 432: 12 literal warna delegasi ke blok SR_* di ui_palette.js (nilai identik).

import {
  SR_RACK_BODY, SR_RACK_EDGE, SR_RACK_UNIT, SR_LED_COLORS, SR_PLINTH,
  SR_LIGHT_CYAN, SR_BULB, SR_CABLE, SR_COOLER_BODY, SR_COOLER_JUG,
  SR_COOLER_TAP, SR_BUBBLE,
} from '../../lib/ui_palette.js';
import { setCharGeoThree, geoBox as __gBox, geoCyl as __gCyl, geoSph as __gSph, geoPlane as __gPlane } from './char_geo_cache.js';

export function createServerRoom(ctx) {
  const { THREE, office, M, MB } = ctx;
  setCharGeoThree(THREE); // siklus 623: geometri statis serverroom lewat cache shared

  const leds = [];
  const edges = []; // siklus 506: strip cahaya tepi rak (breath)
  const serverRack = (x, z) => {
    const g = new THREE.Group();
    // body cukup terang dgn garis tepi cyan supaya tidak melebur ke latar gelap
    const body = new THREE.Mesh(__gBox(.9, 2.1, .7), M(SR_RACK_BODY));
    body.position.y = 1.05; body.castShadow = true; g.add(body);
    // strip cahaya tepi: dua bar tipis di sisi kiri/kanan depan (bukan pelat penuh)
    [-.46, .46].forEach(sx => {
      const edge = new THREE.Mesh(__gBox(.05, 2.06, .03), MB(SR_RACK_EDGE));
      edge.position.set(sx, 1.05, .365); g.add(edge);
      edge.userData.skipMerge = true; // siklus 631: opacity dianimasikan rackEdgeBreath
      edges.push(edge); // siklus 506: strip tepi ikut bernapas (rackEdgeBreath)
    });
    for (let u = 0; u < 8; u++) {
      const unit = new THREE.Mesh(__gBox(.8, .18, .6), M(SR_RACK_UNIT));
      unit.position.set(0, .25 + u * .23, 0); g.add(unit);
      // LED strip: 3 lampu kecil random warna
      SR_LED_COLORS.forEach((lc, li) => {
        const led = new THREE.Mesh(__gBox(.08, .06, .03), new THREE.MeshBasicMaterial({ color: lc, transparent: true }));
        led.position.set(-.22 + li * .18, .28 + u * .23, .375); // di depan muka body (z=.35) — sebelumnya .32 tertanam di dalam body, tak terlihat
        g.add(led);
        leds.push({ m: led, base: 1, ph: Math.random() * Math.PI * 2, sp: 2 + Math.random() * 6, on: .3 + Math.random() * .7 });
      });
    }
    g.position.set(x, 0, z);
    // plinth kontak: base gelap 1.0×0.06×0.8 sedikit lebih lebar dari body
    // (0.9×0.7) — transisi lantai→rak tidak lagi flat (temuan A/B kamera
    // rendah siklus 245: rak menapak tapi kontak "kering" tanpa base).
    const plinth = new THREE.Mesh(__gBox(1.0, .06, .8), M(SR_PLINTH));
    plinth.position.y = .03; plinth.receiveShadow = true; g.add(plinth);
    g.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = true; });
    if (ctx.blobMat) {
      const rackShadow = new THREE.Mesh(__gPlane(1.2, 0.95), ctx.blobMat);
      rackShadow.rotation.x = -Math.PI / 2;
      rackShadow.position.set(x, 0.012, z);
      rackShadow.renderOrder = 2;
      rackShadow.userData.blob = true;
      office.add(rackShadow);
    }
    office.add(g);
    return g;
  };
  const racks = [serverRack(1.7, -7.6), serverRack(2.8, -7.6), serverRack(3.9, -7.6)];
  // Lampu ruang server: cyan dingin + hum AC, supaya area gelap terbaca
  const light = new THREE.PointLight(SR_LIGHT_CYAN, 2.6, 8, 1.4);
  light.position.set(2.8, 2.6, -7.4); office.add(light);
  const bulb = new THREE.Mesh(__gBox(.5, .06, .14), MB(SR_BULB));
  // siklus 643: bulb dianimasikan opacity (serverHum, OfficeScene) — klon
  // material agar set transparent/opasitas tidak bocor ke cache shared
  // MB(SR_BULB) pemakai lain; skipMerge agar tidak ikut batch statis.
  if (bulb.material && typeof bulb.material.clone === 'function') {
    bulb.material = bulb.material.clone(); bulb.material.transparent = true;
  }
  bulb.userData.skipMerge = true;
  bulb.position.set(2.8, 2.9, -7.4); office.add(bulb);
  // Kabel bundel di lantai server room — DI DEPAN muka rak (z=-7.15; rak
  // z=-7.6 body depth .7 → z -7.25..-7.95). Sebelumnya z=-7.6 persis sama
  // dgn pusat rak → menembus badan rak (temuan vision A/B kamera rendah
  // siklus 245: "boks kecil berpotongan ke balok besar").
  const cable = new THREE.Mesh(__gBox(3, .04, .06), M(SR_CABLE));
  cable.position.set(2.8, .03, -7.15); office.add(cable);

  // --- WATER COOLER (kiri) ---
  const cooler = new THREE.Group();
  const wcBody = new THREE.Mesh(__gBox(.4, 1.1, .4), M(SR_COOLER_BODY));
  wcBody.position.y = .55; cooler.castShadow = true; cooler.add(wcBody);
  const jug = new THREE.Mesh(__gCyl(.16, .18, .35, 10),
    new THREE.MeshLambertMaterial({ color: SR_COOLER_JUG, transparent: true, opacity: .7 }));
  jug.position.y = 1.28; cooler.add(jug);
  const tap = new THREE.Mesh(__gBox(.08, .08, .1), M(SR_COOLER_TAP));
  tap.position.set(0, .85, .22); cooler.add(tap);
  cooler.position.set(-11.6, 0, 0); office.add(cooler);

  // ── Siklus 490: gelembung air di dalam jug — cooler jadi hidup ──
  // 3 sphere kecil biru terang transparan naik ke permukaan air (y≈1.42)
  // bergantian (siklus 1.8 dtk per gelembung, stagger fase); refs.bubbles.
  const bubbles = [];
  const BUBBLE_TOP = 1.42, BUBBLE_BOTTOM = 1.14, BUBBLE_CYCLE_SEC = 1.8;
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(__gSph(.025 + i * .004, 8, 8),
      new THREE.MeshBasicMaterial({ color: SR_BUBBLE, transparent: true, opacity: 0 }));
    b.position.set(0, BUBBLE_BOTTOM, 0);
    b.userData = { phase: i * (BUBBLE_CYCLE_SEC / 3) };
    cooler.add(b);
    bubbles.push(b);
  }

  return { leds, edges, racks, light, bulb, cable, cooler, wcBody, jug, tap, bubbles, BUBBLE_TOP, BUBBLE_BOTTOM, BUBBLE_CYCLE_SEC };
}
