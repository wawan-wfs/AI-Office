import { drawTerrazzo } from './floor_canvas.js';
import { setCharGeoThree, geoBox as __gBox, geoCyl as __gCyl, geoSph as __gSph, geoPlane as __gPlane } from './char_geo_cache.js';
// parts/terraces.js — Arsitektur Gedung Bertingkat 3 Lantai Nyata (Cascading High-Rise Headquarter Terraces)
// Posisi lantai bertingkat alami dari depan ke belakang (Lantai 1: Y=0, Lantai 2: Y=0.60, Lantai 3: Y=1.20),
// tangga arsitektural naik, tekstur prosedural marmer Carrara & parket jati mewah tanpa z-fighting/flicker.
import { L1_Y, L2_Y, L3_Y, floorElevationAt } from './floor_elevation.js';
import { uiTexture, uiMaterial } from './ui_colorspace.js';
import {
  AMBER_ACCENT, CYAN_NEON, GREEN_ACCENT,
  TERR_GLASS_RAIL, TERR_WHITE, TERR_GOLD, TERR_DL1_WARM,
  TERR_SAND, TERR_PEBBLE, TERR_TRUNK, TERR_FOLIAGE,
  TERR_STEP_TREAD, TERR_STEP_RISER, TERR_STRINGER,
  LC_TEXT, TERR_TINT_L2, TERR_TINT_L3,
  TERR_STAIR_LED, TERR_LED_L2, TERR_LED_L3, TERR_PYLON,
  TERR_DARK_L1, TERR_DARK_L2, TERR_DARK_L3,
  TERR_DAY_L1, TERR_DAY_L2, TERR_DAY_L3,
} from '../../lib/ui_palette.js';
import { drawFloorBadge, FB_W, FB_H } from './floor_badge_canvas.js'; // siklus 526
export { L1_Y, L2_Y, L3_Y, floorElevationAt };

export function createTerraces({ THREE, office, M, MB }) {
  setCharGeoThree(THREE); // siklus 624: geometri statis terraces lewat cache shared
  const terraces = new THREE.Group();
  const badgeCanvases = []; // siklus 526: refs redraw plakat (cv, tex, meta)

  // Koleksi lampu & strip LED untuk sinkronisasi mode Gelap / Terang
  const stepStrips = [];
  const ledLines = [];

  // siklus 652 + 704: SATU material kaca SHARED utk semua balustrade (stair rail
  // ×4 + deck rail ×4). MeshPhysicalMaterial dengan transmission>0 memaksa
  // transmission render pass (target framebuffer + kompilasi shader berat)
  // per frame; opacity 0.25 + transparent tanpa transmission visualnya setara
  // utk rail tipis 0.03m (tanpa refraksi terlihat) → pass hilang, GPU hemat.
  const glassRailMat = new THREE.MeshPhysicalMaterial({
    color: TERR_GLASS_RAIL,
    transparent: true,
    opacity: 0.25,
    roughness: 0.04,
    thickness: 0.35,
  });
  const GlassRail = () => glassRailMat;

  // Helper Pembuat Plakat Lantai Beriluminasi
  const createFloorBadge = (text, levelText, accentColor) => {
    const cv = document.createElement('canvas');
    cv.width = FB_W;
    cv.height = FB_H;
    const ctx = cv.getContext('2d');
    if (ctx) drawFloorBadge(ctx, accentColor, levelText, text);
    const tex = uiTexture(new THREE.CanvasTexture(cv));
    const m = new THREE.Mesh(__gPlane(4.2, 0.74), uiMaterial(new THREE.MeshBasicMaterial({ map: tex, transparent: true })));
    m.rotation.x = -Math.PI / 2;
    badgeCanvases.push({ cv, tex, level: levelText, accent: accentColor }); // siklus 526
    return m;
  };

  // terazzo prosedural per deck — painter murni di floor_canvas.js (diuji unit)
  const terrazzoMat = (tint, rx, ry) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    drawTerrazzo(cv.getContext('2d'), tint);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.repeat.set(rx, ry);
    return new THREE.MeshLambertMaterial({ color: TERR_WHITE, map: t });
  };

  // ══════════════════════════════════════════════════════════
  // LANTAI 1 (Level 01 — Ground Level / Depan Kamera, Z ∈ [-14, -0.8], Y = 0)
  // ══════════════════════════════════════════════════════════
  const l1Deck = new THREE.Mesh(
    __gBox(34.0, 0.20, 13.0),
    terrazzoMat(LC_TEXT, 5, 2.4) // Terazzo putih bervena
  );
  l1Deck.userData.skipMerge = true; // siklus 636: material dianimasikan setMode
  l1Deck.position.set(0, -0.10, -7.4);
  l1Deck.receiveShadow = true;
  terraces.add(l1Deck);

  // Inlay lis emas elegan di Lantai 1
  const l1Inlay = new THREE.Mesh(
    __gBox(33.8, 0.015, 0.08),
    M(TERR_GOLD)
  );
  l1Inlay.userData.skipMerge = true; // siklus 636: material dianimasikan setMode
  l1Inlay.position.set(0, 0.01, -13.0);
  terraces.add(l1Inlay);

  // Plakat Lantai 1 (Paling bawah layar)
  const badgeL1 = createFloorBadge('DATACENTER, AI LAB & TECH OPS', 'LEVEL 01', AMBER_ACCENT);
  badgeL1.userData.__badge = { idx: 0, level: 'LEVEL 01', accent: AMBER_ACCENT }; // siklus 526
  badgeL1.position.set(-8.5, 0.02, -12.0);
  terraces.add(badgeL1);

  // Downlight arsitektural Lantai 1
  const l1Downlight = THREE.PointLight ? new THREE.PointLight(TERR_DL1_WARM, 0.40, 14, 1.8) : new THREE.Group();
  l1Downlight.position.set(0, 3.8, -7.4);
  if (l1Downlight.userData) l1Downlight.userData.base = 0.40; // siklus 497: base mode utk faktor napas (stub tanpa userData di-skip)
  terraces.add(l1Downlight);

  // ── AREA INDOOR ZEN GARDEN LANTAI 1 (Bonsai & River Pebbles Halus di Sudut Atrium) ──
  const zenGroup = new THREE.Group();
  const zenBase = new THREE.Mesh(__gBox(3.6, 0.08, 2.8), M(TERR_GOLD));
  zenBase.userData.skipMerge = true; // siklus 636: material dianimasikan setMode
  zenBase.position.set(-10.0, 0.04, -6.8);
  zenGroup.add(zenBase);
  const sand = new THREE.Mesh(__gBox(3.3, 0.02, 2.5), M(TERR_SAND));
  sand.position.set(-10.0, 0.09, -6.8);
  sand.receiveShadow = true;
  zenGroup.add(sand);
  // Batu kali lonjong halus tertata rapi di dalam halaman zen
  const PebbleGeom = THREE.SphereGeometry || THREE.BoxGeometry;
  [[-10.8, -7.4], [-9.4, -6.3], [-10.4, -6.2]].forEach(([bx, bz], bi) => {
    const pebble = new THREE.Mesh(new PebbleGeom(0.24 + bi * 0.05, 12, 10), M(TERR_PEBBLE));
    if (pebble.scale && pebble.scale.set) pebble.scale.set(1.3, 0.55, 1.0);
    pebble.position.set(bx, 0.16, bz);
    pebble.rotation.y = bi * 0.8;
    pebble.castShadow = true;
    zenGroup.add(pebble);
  });
  // Bonsai eksotis di tengah halaman zen
  const TrunkGeom = THREE.CylinderGeometry || THREE.BoxGeometry;
  const trunk = new THREE.Mesh(new TrunkGeom(0.08, 0.12, 0.75, 8), M(TERR_TRUNK));
  trunk.position.set(-10.0, 0.45, -6.8);
  trunk.rotation.z = -0.15;
  zenGroup.add(trunk);
  const FoliageGeom = THREE.SphereGeometry || THREE.BoxGeometry;
  const foliage = new THREE.Mesh(new FoliageGeom(0.46, 12, 10), M(TERR_FOLIAGE));
  if (foliage.scale && foliage.scale.set) foliage.scale.set(1.3, 0.65, 1.1);
  foliage.position.set(-10.1, 0.82, -6.8);
  foliage.castShadow = true;
  zenGroup.add(foliage);
  terraces.add(zenGroup);

  // ══════════════════════════════════════════════════════════
  // TANGGA 1: Naik dari Lantai 1 (Y=0) ke Lantai 2 (Y=0.60)
  // ══════════════════════════════════════════════════════════
  const buildGrandStaircase = (startX, startZ, startY, endZ, endY, width = 3.2, stepsCount = 6) => {
    const flight = new THREE.Group();
    const dz = (endZ - startZ) / stepsCount;
    const dy = (endY - startY) / stepsCount;
    const riserHeight = Math.abs(dy);

    for (let i = 0; i < stepsCount; i++) {
      const stepZ = startZ + (i + 0.5) * dz;
      const stepY = startY + (i + 1) * dy;

      // Pijakan anak tangga (tread) marmer abu-abu gelap
      const step = new THREE.Mesh(
        __gBox(width, 0.08, Math.abs(dz) * 1.15),
        M(TERR_STEP_TREAD)
      );
      step.position.set(startX, stepY - 0.04, stepZ);
      step.castShadow = true;
      step.receiveShadow = true;
      flight.add(step);

      // Bidang tegak penutup anak tangga (riser) padat
      const riser = new THREE.Mesh(
        __gBox(width * 0.98, riserHeight * 1.05, 0.04),
        M(TERR_STEP_RISER)
      );
      riser.position.set(startX, stepY - riserHeight * 0.5 - 0.04, stepZ - dz * 0.46);
      riser.castShadow = true;
      riser.receiveShadow = true;
      flight.add(riser);

      // Neon LED riser strip cyan menyala di hidung anak tangga
      const strip = new THREE.Mesh(
        __gBox(width * 0.96, 0.02, 0.035),
        MB(TERR_STAIR_LED)
      );
      strip.position.set(startX, stepY - 0.045, stepZ + dz * 0.42);
      strip.userData.skipMerge = true; // siklus 636: material dianimasikan setMode
      flight.add(strip);
      stepStrips.push(strip);
    }

    // Pagar kaca tempered & handrail kuningan mewah di kedua sisi tangga
    [-width / 2, width / 2].forEach(side => {
      // Dinding samping tangga (stringer solid)
      const stringer = new THREE.Mesh(
        __gBox(0.08, Math.abs(endY - startY) * 0.6 + 0.2, Math.abs(endZ - startZ) * 1.05),
        M(TERR_STRINGER)
      );
      stringer.position.set(startX + side, (startY + endY) / 2 - 0.05, (startZ + endZ) / 2);
      flight.add(stringer);

      const railGlass = new THREE.Mesh(
        __gBox(0.03, 0.65, Math.abs(endZ - startZ) * 1.08),
        GlassRail()
      );
      railGlass.position.set(startX + side, (startY + endY) / 2 + 0.38, (startZ + endZ) / 2);
      flight.add(railGlass);
      railGlass.userData.__glassRail = true; // siklus 652: tag utk kumpul merge

      const railMesh = new THREE.Mesh(
        __gBox(0.06, 0.04, Math.abs(endZ - startZ) * 1.1),
        M(TERR_GOLD)
      );
      railMesh.position.set(startX + side, (startY + endY) / 2 + 0.72, (startZ + endZ) / 2);
      railMesh.rotation.x = Math.atan2(endY - startY, endZ - startZ);
      flight.add(railMesh);
    });

    return flight;
  };

  // Sepasang tangga kembar L1 ➔ L2 (naik ke arah +Z)
  const stair1Left = buildGrandStaircase(-2.6, -1.8, 0, -0.6, L2_Y, 2.8, 6);
  const stair1Right = buildGrandStaircase(2.6, -1.8, 0, -0.6, L2_Y, 2.8, 6);
  terraces.add(stair1Left);
  terraces.add(stair1Right);

  // ══════════════════════════════════════════════════════════
  // LANTAI 2 (Level 02 — Mid Mezzanine / Tengah Layar, Z ∈ [-0.6, 4.5], Y = 0.60)
  // ══════════════════════════════════════════════════════════
  const l2Deck = new THREE.Mesh(
    __gBox(34.0, 0.20, 5.1),
    terrazzoMat(TERR_TINT_L2, 4, 1.2) // Oak blonde bervein lembut
  );
  l2Deck.userData.skipMerge = true; // siklus 636: material dianimasikan setMode
  l2Deck.position.set(0, L2_Y - 0.10, 1.95);
  l2Deck.receiveShadow = true;
  terraces.add(l2Deck);

  // Bibir list emas & LED Cyan di tepi depan Lantai 2 (Z = -0.6)
  const l2Trim = new THREE.Mesh(
    __gBox(34.04, 0.06, 0.10),
    M(TERR_GOLD)
  );
  l2Trim.position.set(0, L2_Y, -0.6);
  terraces.add(l2Trim);

  const l2Led = new THREE.Mesh(
    __gBox(34.04, 0.03, 0.05),
    MB(TERR_LED_L2) // LED neon cyan terang
  );
  l2Led.userData.skipMerge = true; // siklus 636: material dianimasikan setMode
  l2Led.position.set(0, L2_Y - 0.03, -0.64);
  terraces.add(l2Led);
  ledLines.push(l2Led);

  // Lampu downlight arsitektural Lantai 2
  const l2Downlight = THREE.PointLight ? new THREE.PointLight(TERR_STAIR_LED, 0.45, 12, 1.8) : new THREE.Group();
  l2Downlight.position.set(0, L2_Y + 3.8, 1.95);
  if (l2Downlight.userData) l2Downlight.userData.base = 0.45; // siklus 497
  terraces.add(l2Downlight);

  // Railing kaca pengaman Lantai 2 (membentang di tepi Z = -0.6 kecuali celah tangga)
  const glassRails = []; // siklus 652: kumpul mesh kaca utk merge batch
  const addRail = (x, z, y, len) => {
    const glass = new THREE.Mesh(__gBox(len, 0.65, 0.03), GlassRail());
    glass.position.set(x, y + 0.33, z);
    terraces.add(glass);
    glassRails.push(glass);
    const handrail = new THREE.Mesh(__gBox(len, 0.04, 0.06), M(TERR_GOLD));
    handrail.position.set(x, y + 0.66, z);
    terraces.add(handrail);
  };
  addRail(-10.5, -0.6, L2_Y, 13.0);
  addRail(10.5, -0.6, L2_Y, 13.0);

  // Plakat Lantai 2
  const badgeL2 = createFloorBadge('CORE ENGINEERING & PRODUCT STUDIO', 'LEVEL 02', CYAN_NEON);
  badgeL2.userData.__badge = { idx: 1, level: 'LEVEL 02', accent: CYAN_NEON }; // siklus 526
  badgeL2.position.set(-8.5, L2_Y + 0.02, 0.2);
  terraces.add(badgeL2);

  // ══════════════════════════════════════════════════════════
  // TANGGA 2: Naik dari Lantai 2 (Y=0.60) ke Lantai 3 (Y=1.20)
  // ══════════════════════════════════════════════════════════
  const stair2Left = buildGrandStaircase(-2.6, 3.8, L2_Y, 5.0, L3_Y, 2.8, 6);
  const stair2Right = buildGrandStaircase(2.6, 3.8, L2_Y, 5.0, L3_Y, 2.8, 6);
  terraces.add(stair2Left);
  terraces.add(stair2Right);

  // ══════════════════════════════════════════════════════════
  // LANTAI 3 (Level 03 — Executive Penthouse / Atas Layar, Z ∈ [5.0, 16], Y = 1.20)
  // ══════════════════════════════════════════════════════════
  const l3Deck = new THREE.Mesh(
    __gBox(34.0, 0.20, 11.0),
    terrazzoMat(TERR_TINT_L3, 3.5, 1.6) // Slate biru eksekutif
  );
  l3Deck.userData.skipMerge = true; // siklus 636: material dianimasikan setMode
  l3Deck.position.set(0, L3_Y - 0.10, 10.5);
  l3Deck.receiveShadow = true;
  terraces.add(l3Deck);

  // Bibir list emas & LED Emerald di tepi depan Lantai 3 (Z = 5.0)
  const l3Trim = new THREE.Mesh(
    __gBox(34.04, 0.06, 0.10),
    M(TERR_GOLD)
  );
  l3Trim.position.set(0, L3_Y, 5.0);
  terraces.add(l3Trim);

  const l3Led = new THREE.Mesh(
    __gBox(34.04, 0.03, 0.05),
    MB(TERR_LED_L3) // LED emerald terang
  );
  l3Led.userData.skipMerge = true; // siklus 636: material dianimasikan setMode
  l3Led.position.set(0, L3_Y - 0.03, 4.96);
  terraces.add(l3Led);
  ledLines.push(l3Led);

  // Lampu downlight arsitektural Lantai 3
  const l3Downlight = THREE.PointLight ? new THREE.PointLight(TERR_LED_L3, 0.55, 14, 1.8) : new THREE.Group();
  l3Downlight.position.set(0, L3_Y + 3.8, 10.5);
  if (l3Downlight.userData) l3Downlight.userData.base = 0.55; // siklus 497
  terraces.add(l3Downlight);

  // Railing kaca pengaman Lantai 3
  addRail(-10.5, 5.0, L3_Y, 13.0);
  addRail(10.5, 5.0, L3_Y, 13.0);

  // Plakat Lantai 3 (Paling atas di layar)
  const badgeL3 = createFloorBadge('EXECUTIVE PENTHOUSE & FOUNDER SUITE', 'LEVEL 03', GREEN_ACCENT);
  badgeL3.userData.__badge = { idx: 2, level: 'LEVEL 03', accent: GREEN_ACCENT }; // siklus 526
  badgeL3.position.set(-8.5, L3_Y + 0.02, 5.8);
  terraces.add(badgeL3);

  // ══════════════════════════════════════════════════════════
  // PILAR STRUKTURAL GEDUNG TINGGI (High-Rise Skyscraper Pylons)
  // ══════════════════════════════════════════════════════════
  // siklus 646: pylon ×8 dikumpulkan terpisah — kolom + ring emas statis (LED
  // vertikal skipMerge), di-merge per material di OfficeScene. Grup tak
  // digabung ke terraceGroups agar setMode (yang menyentuh deck/inlay) tak
  // menyapu material pylon.
  const pylonGroups=[];
  // siklus 646: SATU material ring emas dipakai 8 pylon → merge batch
  // menyatukan 24 ring jadi 1 draw call. Material unik (bukan cache
  // M(TERR_GOLD)) karena instans cache dipakai l1Inlay/zenBase yang dianimasikan
  // setMode — ring pylon harus tetap emas statis.
  const pylonRingMat = new THREE.MeshLambertMaterial({ color: TERR_GOLD });
  const addSkyscraperPylon = (x, z) => {
    const colGroup = new THREE.Group();
    const col = new THREE.Mesh(__gBox(0.7, 7.5, 0.7), M(TERR_PYLON));
    col.position.set(0, 3.75, 0);
    colGroup.add(col);

    [0, L2_Y, L3_Y].forEach(y => {
      const ring = new THREE.Mesh(__gBox(0.76, 0.10, 0.76), pylonRingMat);
      ring.position.set(0, y, 0);
      colGroup.add(ring);
    });

    const vLed = new THREE.Mesh(__gBox(0.05, 7.0, 0.72), MB(TERR_LED_L2));
    vLed.position.set(0, 3.75, 0);
    colGroup.add(vLed);
    ledLines.push(vLed);
    vLed.userData.skipMerge = true; // siklus 636: warna LED dianimasikan setMode

    colGroup.position.set(x, 0, z);
    terraces.add(colGroup);
    pylonGroups.push(colGroup); // siklus 646: kumpul utk merge batch
  };

  addSkyscraperPylon(-16.5, -0.6);
  addSkyscraperPylon(16.5, -0.6);
  addSkyscraperPylon(-16.5, 5.0);
  addSkyscraperPylon(16.5, 5.0);
  addSkyscraperPylon(-16.5, -13.5);
  addSkyscraperPylon(16.5, -13.5);
  addSkyscraperPylon(-16.5, 15.5);
  addSkyscraperPylon(16.5, 15.5);

  // ══════════════════════════════════════════════════════════
  // SINKRONISASI MODE GELAP / TERANG (Dynamic Lighting & Material Switch)
  // ══════════════════════════════════════════════════════════
  function setMode(isDark) {
    if (isDark) {
      // MODE GELAP (Cyberpunk Night Studio)
      l1Deck.material.color.set(TERR_STEP_RISER); // Marmer hitam obsidian mewah
      l2Deck.material.color.set(TERR_DARK_L2); // Parquet navy eksekutif gelap
      l3Deck.material.color.set(TERR_DARK_L3); // Walnut slate gelap
      l1Inlay.material.color.set(TERR_STAIR_LED);
      zenBase.material.color.set(TERR_STAIR_LED);
      l2Led.material.color.set(TERR_LED_L2);
      l3Led.material.color.set(TERR_LED_L3);
      stepStrips.forEach(s => s.material.color.set(TERR_STAIR_LED));
      ledLines.forEach(l => l.material.color.set(TERR_LED_L2));
      if (l1Downlight && l1Downlight.intensity !== undefined) { l1Downlight.intensity = 0.65; if (l1Downlight.userData) l1Downlight.userData.base = 0.65; }
      if (l2Downlight && l2Downlight.intensity !== undefined) { l2Downlight.intensity = 0.65; if (l2Downlight.userData) l2Downlight.userData.base = 0.65; }
      if (l3Downlight && l3Downlight.intensity !== undefined) { l3Downlight.intensity = 0.75; if (l3Downlight.userData) l3Downlight.userData.base = 0.75; }
    } else {
      // MODE TERANG (Daylight Architectural Studio)
      l1Deck.material.color.set(TERR_DAY_L1); // Marmer putih bersih berkelas
      l2Deck.material.color.set(TERR_DAY_L2); // Parquet kayu hangat elegan
      l3Deck.material.color.set(TERR_DAY_L3); // Slate eksekutif berkelas
      l1Inlay.material.color.set(TERR_GOLD); // Garis emas murni
      zenBase.material.color.set(TERR_GOLD);
      l2Led.material.color.set(TERR_LED_L2);
      l3Led.material.color.set(TERR_LED_L3);
      stepStrips.forEach(s => s.material.color.set(TERR_STAIR_LED));
      ledLines.forEach(l => l.material.color.set(TERR_LED_L2));
      if (l1Downlight && l1Downlight.intensity !== undefined) { l1Downlight.intensity = 0.45; if (l1Downlight.userData) l1Downlight.userData.base = 0.45; }
      if (l2Downlight && l2Downlight.intensity !== undefined) { l2Downlight.intensity = 0.45; if (l2Downlight.userData) l2Downlight.userData.base = 0.45; }
      if (l3Downlight && l3Downlight.intensity !== undefined) { l3Downlight.intensity = 0.45; if (l3Downlight.userData) l3Downlight.userData.base = 0.45; }
    }
  }

  // siklus 636: grup statis terraces utk merge batch — badge (canvas animasi)
  // & downlight (PointLight) dikeluarkan dari grup merge, tetap di terraces.
  const terraceGroups=[zenGroup, stair1Left, stair1Right, stair2Left, stair2Right, l2Deck, l2Trim, l2Led, l3Deck, l3Trim, l3Led, l1Deck, l1Inlay];
  // siklus 652: kumpulkan SEMUA mesh kaca balustrade (deck rail + stair rail)
  // dgn material shared instance sama — merge batch transparan di OfficeScene.
  // traverse di-guard (stub test tanpa traverse harus tetap lolos).
  const collectGlass = (root) => { if (root && typeof root.traverse === 'function') root.traverse((o) => { if (o.isMesh && o.userData && o.userData.__glassRail) glassRails.push(o); }); };
  [stair1Left, stair1Right, stair2Left, stair2Right].forEach(collectGlass);
  office.add(terraces);

  return {
    terraceGroups,
    pylonGroups, // siklus 646: merge batch pylon (kolom+ring emas)
    terraces,
    L2_Y,
    L3_Y,
    l1Deck,
    l2Deck,
    l3Deck,
    stepStrips,
    ledLines,
    glassRails, // siklus 652: mesh kaca balustrade material shared utk merge
    downlights: [l1Downlight, l2Downlight, l3Downlight], // siklus 497
    badges: [badgeL1, badgeL2, badgeL3], // siklus 507: refs napas plakat
    badgeCanvases, // siklus 526: refs redraw teks plakat
    setMode,
  };
}
