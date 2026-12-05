import { wallFadeTick } from './wall_fade.js';
import { drawWallTex, WALL_NIGHT, WALL_UPPER_DAY, WALL_WOOD_DAY, TRIM_DAY, TRIM_NIGHT, PIER_DAY, PIER_NIGHT } from './wall_canvas.js';
import { drawWallLogo } from './logo_canvas.js';
import { drawWelcomeSign } from './sign_canvas.js';
import { uiTexture, uiMaterial } from './ui_colorspace.js';
import { WALL_NAVY, WALL_TRIM, TERR_GOLD, WALL_WIN_FRAME, WALL_PLANTER_BOX, WALL_FLOWER_DAY, WALL_FLOWER_NIGHT, WALL_LOGO_BACKDROP, WALL_SPOT_BODY, WALL_BULB_WARM, WALL_SPOT_WARM } from '../../lib/ui_palette.js';
// Siklus 620: geometri dinding statis lewat cache shared char_geo_cache —
// dulu tiap dinding/pilar/jendela/frame membuat Box/PlaneGeometry BARU dgn
// dimensi literal identik (puluhan duplikat); kini kunci "kind:args" satu instance.
import { setCharGeoThree, geoBox as __gBox, geoPlane as __gPlane } from './char_geo_cache.js';

// Builder murni dinding kampus WFS (diekstrak dari OfficeScene.js — pola sama dgn structure/cafe/reception):
// 4 dinding solid 34x27m (WALL_X=17, WALL_Z=13.5) + tiang, jendela sky-view + frame, sheen kaca,
// logo WFS, papan sambutan, lampu sorot logo, dan mekanisme fade dinding depan/kanan (wallDefs + collect + __wallFade).
// Konteks di-inject; koordinat dinding mengikuti deck kampus 34m (terraces cascading) agar interior tertutup penuh.
export function createWalls({ THREE, office, skyTex, glassSheen, fl, ceil, skyWinMats }){
  setCharGeoThree(THREE); // siklus 620: cache geometri ikut THREE konteks (asli maupun mock uji)
  const __wallObjs=[];
  const W=(geo,mat,x,y,z,ry)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(ry)m.rotation.y=ry;office.add(m);__wallObjs.push(m);return m};
  const B=(w,h,d)=>__gBox(w,h,d);
  // ── Siklus 165: tekstur dinding siang↔malam ──
  // Dulu tiap tekstur dinding digambar SEKALI dgn palet siang (#E6EAF1/#8A6244)
  // via MeshBasicMaterial — jam malam dinding tetap terang penuh (kelas bug
  // jendela siklus 164). Painter drawWallTex parametrik → kanvas kini dicatat
  // (wallTexPaints) dan bisa di-REPAINT dgn palet malam WALL_NIGHT tanpa
  // membuat objek baru: semua material (termasuk klon wall-fade) berbagi map
  // dgn referensi sama, cukup tex.needsUpdate (re-upload GPU).
  const wallTexPaints=[]; // {cv,tex,base,line,wpx,hpx,step} — referensi utk repaint
  const tex=(base,line,wpx=512,hpx=256,step=64)=>{
    const c=document.createElement('canvas');c.width=wpx;c.height=hpx;
    drawWallTex(c.getContext('2d'),base,line,wpx,hpx,step);
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;
    wallTexPaints.push({cv:c,tex:t,base,line,wpx,hpx,step});
    return t;
  };
  // paintWallNight(night): repaint SEMUA kanvas dinding dgn palet terpilih.
  // Guard status ada di pemanggil (daycycle) — fungsi ini murni repaint + flag.
  const paintWallNight=(night)=>{
    wallTexPaints.forEach(({cv,tex:t,base,line,wpx,hpx,step})=>{
      // wainscot kayu (step 32) pakai palet kayu malam; panel atas pakai palet panel.
      const pal=night?(step===32?WALL_NIGHT.wood:WALL_NIGHT.upper):null;
      drawWallTex(cv.getContext('2d'),pal?pal.base:base,pal?pal.line:line,wpx,hpx,step);
      t.needsUpdate=true;
    });
    return wallTexPaints.length;
  };
  const lit=(map)=>new THREE.MeshBasicMaterial({map}); // tidak bergantung pencahayaan -> selalu terang & terbaca
  const upperA=tex(WALL_UPPER_DAY.base,WALL_UPPER_DAY.line);upperA.repeat.set(16,1);
  const woodA=tex(WALL_WOOD_DAY.base,WALL_WOOD_DAY.line,512,256,32);woodA.repeat.set(12,1);
  const upperB=tex(WALL_UPPER_DAY.base,WALL_UPPER_DAY.line);upperB.repeat.set(9,1);
  const woodB=tex(WALL_WOOD_DAY.base,WALL_WOOD_DAY.line,512,256,32);woodB.repeat.set(9,1);
  const NAVY=WALL_NAVY, GOLD=TERR_GOLD, TRIM=WALL_TRIM;
  // ── Siklus 166: TRIM (crown molding/sill) & PILAR (0x8E9BB0) ikut siang↔malam ──
  // Dulu warna solid MeshBasicMaterial ini statis: jam malam panel dinding sudah
  // gelap (palet WALL_NIGHT, siklus 165) tapi lis putih #F4F6FA & pilar abu terang
  // #8E9BB0 (lum sRGB ~152) tetap menyala — kelas bug sama dgn jendela (164) &
  // panel dinding (165). Warna solid tanpa map → pola repaint kanvas tak berlaku.
  // PENTING: mekanisme wall-fade (collect) meng-CLONE material mesh dinding depan/
  // kanan/belakang/kiri pada tick pertama — klon menyalin NILAI warna, bukan
  // referensi, jadi set per-material akan melewatkan klon. Karena itu yang dicatat
  // adalah MESH-nya (userData.__trim = {day,night}): referensi mesh selamat dari
  // swap material, dan material AKTIF (asli maupun klon) di-resolve saat paint.
  const trimPaints=[]; // {mat,day,night} — inventaris material asli (introspeksi uji)
  const note=(mat,day,night)=>{ if(mat) trimPaints.push({mat,day,night}); return mat; };
  // Siklus 686: material trim/pilar di-SHARE per jenis — dulu trimMat()/pierMat()
  // dipanggil per mesh (dinding + crown/sill/pier tiap sisi) → ~40 material unik
  // utk 2 pasangan warna day/night. paintTrimNight berbasis userData.__trim mesh
  // (bukan referensi material) + warna seragam per jenis → material shared aman;
  // wall-fade back/left (collect) mengklon per dinding dan tag __trim disematkan
  // SETELAH klon, jadi repaint tetap mengenai material aktif (klon) per mesh.
  const TRIM_SHARED=note(new THREE.MeshBasicMaterial({color:TRIM_DAY}),TRIM_DAY,TRIM_NIGHT);
  const PIER_SHARED=note(new THREE.MeshBasicMaterial({color:PIER_DAY}),PIER_DAY,PIER_NIGHT);
  const trimMat=()=>TRIM_SHARED;
  const pierMat=()=>PIER_SHARED;
  // Siklus 698: lis NAVY di-share SATU material — dulu 6 mesh lis (belakang/kiri
  // inline baru + depan/kanan via FM dgn warna) membuat 6 material unik utk warna
  // statis yang sama (WALL_NAVY tidak di-repaint malam). Shared aman: warna statis,
  // fade depan/kanan tetap efektif karena FM menerima material jadi & mendaftarkan
  // instance yang sama ke fadeMats (pola FM siklus 166).
  // Tag SEMUA mesh pemakai material trim/pilar (sekali di akhir createWalls —
  // sebelum tick fade pertama; userData milik mesh, selamat dari swap material).
  const tagTrimMeshes=()=>{
    if(!office || typeof office.traverse!=='function') return 0;
    const inv=new Map(trimPaints.map(({mat,day,night:nc})=>[mat,{day,night:nc}]));
    let n=0;
    office.traverse(o=>{
      if(o.isMesh && o.material && inv.has(o.material)){ o.userData.__trim=inv.get(o.material); n++; }
    });
    return n;
  };
  // Set warna via mesh ter-tag → material AKTIF (asli maupun klon wall-fade) ikut.
  const paintTrimNight=(night)=>{
    if(!office || typeof office.traverse!=='function') return 0;
    let n=0;
    office.traverse(o=>{
      if(o.isMesh && o.userData && o.userData.__trim && o.material && o.material.color){
        const t=o.userData.__trim;
        o.material.color.set(night?t.night:t.day); n++;
      }
    });
    return n;
  };
  const NAVY_LIS=new THREE.MeshBasicMaterial({color:NAVY});
  const WX=17, WZ=13.5;            // setengah dimensi kampus 34 x 27 m
  const wallBack=[];
  const WB=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);office.add(m);wallBack.push(m);return m};
  // Siklus 684: frame jendela dinding kiri dikumpulkan eksplisit — wallDefs.left
  // terisi sejak init (bukan hanya saat collect()) agar merge batch 684 di
  // OfficeScene menangkapnya. Pola sama dgn wallBack utk dinding belakang.
  const wallLeft=[];

  // ---- DINDING BELAKANG (z=+13.5), menghadap -Z ----
  W(B(34,4,.2),lit(upperA),0,2,13.6);
  W(B(34,1.15,.24),lit(woodA),0,.575,13.5);
  W(B(34,.08,.3),NAVY_LIS,0,1.19,13.46);
  W(B(34,.2,.34),trimMat(),0,3.9,13.44);       // crown molding putih tebal
  W(B(34,.14,.28),NAVY_LIS,0,.07,13.47);      // plint
  [-16,-12,-8,-4,0,4,8,12,16].forEach(x=>W(B(.3,4,.32),pierMat(),x,2,13.45));

  // ---- DINDING KIRI (x=-17), menghadap +X ----
  W(B(.2,4,27),lit(upperB),-17.1,2,0);
  W(B(.24,1.15,27),lit(woodB),-17,.575,0);
  W(B(.3,.08,27),NAVY_LIS,-16.96,1.19,0);
  W(B(.34,.2,27),trimMat(),-16.94,3.9,0);
  W(B(.28,.14,27),NAVY_LIS,-16.97,.07,0);
  [-12,-7.5,-3,1.5,6,10.5].forEach(z=>W(B(.32,4,.3),pierMat(),-16.95,2,z));

  // ---- DINDING DEPAN (z=-13.5) & KANAN (x=+17): solid, memudar otomatis bila kamera ada di sisinya ----
  const fadeMats=[];
  // FM(map,color): bila `color` sudah MATERIAL jadi (siklus 166: trimMat/pierMat —
  // material tercatat utk repaint malam), pakai LANGSUNG (jangan bungkus material
  // baru dgn color=material); tetap didaftarkan ke fadeMats + transparent agar
  // ikut fade dinding depan/kanan.
  const FM=(map,color)=>{const m=(color&&typeof color==='object')?color:new THREE.MeshBasicMaterial(map?{map,transparent:true}:{color,transparent:true});m.transparent=true;fadeMats.push(m);return m};
  // Siklus 682: frame jendela dinding belakang/kiri — SATU material shared per
  // dinding (kini ber-__fm via collect, ikut fade). Dulu inline baru per mesh
  // (13 mesh) → collect() mengklon lagi per mesh = 13 material + 13 draw call.
  const FRB=new THREE.MeshBasicMaterial({color:WALL_WIN_FRAME,transparent:true});fadeMats.push(FRB);
  const FRL=new THREE.MeshBasicMaterial({color:WALL_WIN_FRAME,transparent:true});fadeMats.push(FRL);
  // Depan/kanan juga: FM(null,FR) dulu membuat material BARU per pemanggilan
  // (5×4 depan + 4×4 kanan = 36 material + 36 draw call). Fade seragam per
  // dinding → satu material shared per dinding aman.
  const FRF=new THREE.MeshBasicMaterial({color:WALL_WIN_FRAME,transparent:true});fadeMats.push(FRF);
  const FRR=new THREE.MeshBasicMaterial({color:WALL_WIN_FRAME,transparent:true});fadeMats.push(FRR);
  const upperF=tex(WALL_UPPER_DAY.base,WALL_UPPER_DAY.line);upperF.repeat.set(16,1);
  const woodF=tex(WALL_WOOD_DAY.base,WALL_WOOD_DAY.line,512,256,32);woodF.repeat.set(12,1);
  const upperR=tex(WALL_UPPER_DAY.base,WALL_UPPER_DAY.line);upperR.repeat.set(9,1);
  const woodR=tex(WALL_WOOD_DAY.base,WALL_WOOD_DAY.line,512,256,32);woodR.repeat.set(9,1);
  const wallFront=[], wallRight=[];
  const F=(arr,geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);office.add(m);arr.push(m);return m};
  // depan (z=-13.5), menghadap +Z
  F(wallFront,B(34,4,.2),FM(upperF),0,2,-13.6);
  F(wallFront,B(34,1.15,.24),FM(woodF),0,.575,-13.5);
  F(wallFront,B(34,.08,.3),FM(null,NAVY_LIS),0,1.19,-13.46);
  F(wallFront,B(34,.2,.34),FM(null,trimMat()),0,3.9,-13.44);
  F(wallFront,B(34,.14,.28),FM(null,NAVY_LIS),0,.07,-13.47);
  [-16,-12,-8,-4,0,4,8,12,16].forEach(x=>F(wallFront,B(.3,4,.32),FM(null,pierMat()),x,2,-13.45));
  // jendela di dinding depan
  [-12,-6,-0.5,5,10.5].forEach(x=>{
    const wm=new THREE.MeshBasicMaterial({map:skyTex,transparent:true});fadeMats.push(wm);
    if(skyWinMats)skyWinMats.push(wm); // daftar utk mode neon (tint malam)
    const win=new THREE.Mesh(__gPlane(3.0,1.9),wm);win.position.set(x,2.5,-13.38);office.add(win);wallFront.push(win);
    const FR=WALL_WIN_FRAME;
    F(wallFront,B(3.2,.1,.1),FRF,x,3.5,-13.36);F(wallFront,B(3.2,.1,.1),FRF,x,1.5,-13.36);
    F(wallFront,B(.1,2.1,.1),FRF,x-1.55,2.5,-13.36);F(wallFront,B(.1,2.1,.1),FRF,x+1.55,2.5,-13.36);
    F(wallFront,B(3.3,.07,.2),FM(null,trimMat()),x,1.45,-13.3);
  });
  // kanan (x=+17), menghadap -X
  F(wallRight,B(.2,4,27),FM(upperR),17.1,2,0);
  F(wallRight,B(.24,1.15,27),FM(woodR),17,.575,0);
  F(wallRight,B(.3,.08,27),FM(null,NAVY_LIS),16.96,1.19,0);
  F(wallRight,B(.34,.2,27),FM(null,trimMat()),16.94,3.9,0);
  F(wallRight,B(.28,.14,27),FM(null,NAVY_LIS),16.97,.07,0);
  [-12,-7.5,-3,1.5,6,10.5].forEach(z=>F(wallRight,B(.32,4,.3),FM(null,pierMat()),16.95,2,z));
  [-10,-4.5,1,6.5].forEach(z=>{
    const wm=new THREE.MeshBasicMaterial({map:skyTex,transparent:true});fadeMats.push(wm);
    if(skyWinMats)skyWinMats.push(wm);
    const win=new THREE.Mesh(__gPlane(3.0,1.9),wm);win.position.set(16.88,2.5,z);win.rotation.y=-Math.PI/2;office.add(win);wallRight.push(win);
    const FR=WALL_WIN_FRAME;
    F(wallRight,B(.1,.1,3.2),FRR,16.86,3.5,z);F(wallRight,B(.1,.1,3.2),FRR,16.86,1.5,z);
    F(wallRight,B(.1,2.1,.1),FRR,16.86,2.5,z-1.55);F(wallRight,B(.1,2.1,.1),FRR,16.86,2.5,z+1.55);
  });
  // ---- Tiang sudut struktural 4 kombinasi (±17, ±13.5) — menyatu dgn glass edge frame structure.js ----
  [[-17,-13.5],[-17,13.5],[17,-13.5],[17,13.5]].forEach(([cx,cz])=>{
    W(B(.34,4,.34),pierMat(),cx,2,cz);
  });


  // ---- Kotak bunga di bawah jendela depan & kanan (kesan hidup & berwarna) ----
  // Siklus 167: warna bunga masuk inventaris trim (pasangan day/night per warna)
  // → ikut paintTrimNight — dulu krem #F6F2EA & kuning #F2C14E tetap menyala saat
  // malam (36 mesh MB statis di bawah jendela, terbaca di audit scene live).
  const FLW=WALL_FLOWER_DAY;
  const FLW_NIGHT=WALL_FLOWER_NIGHT;
  // Siklus 694: bunga di-share per warna (4 shared utk 36 mesh) & planter box
  // 1 shared utk 9 mesh — warna seragam + repaint via userData.__trim mesh
  // (bukan referensi material), pola aman yang sama dgn trim/pilar siklus 686.
  const FLW_MATS=FLW.map((c,i)=>note(new THREE.MeshBasicMaterial({color:c}),c,FLW_NIGHT[i]));
  const PLANTER_MAT=new THREE.MeshBasicMaterial({color:WALL_PLANTER_BOX});
  [-12,-6,-0.5,5,10.5].forEach(x=>{
    W(B(3.0,.22,.5),PLANTER_MAT,x,1.32,-13.28);
    [-0.9,-0.3,0.3,0.9].forEach((dx,i)=>W(B(.16,.16,.16),note(FLW_MATS[i],FLW[i],FLW_NIGHT[i]),x+dx,1.5,-13.28));
  });
  [-10,-4.5,1,6.5].forEach(z=>{
    W(B(.5,.22,3.0),PLANTER_MAT,16.7,1.32,z);
    [-0.9,-0.3,0.3,0.9].forEach((dz,i)=>W(B(.16,.16,.16),note(FLW_MATS[i],FLW[i],FLW_NIGHT[i]),16.7,1.5,z+dz));
  });
  // fade: tembus pandang bila kamera berada di luar sisi dinding itu; ikut menyembunyikan saat nyaris tak terlihat
  // Empat dinding: tiap dinding punya daftar objek (dinding + dekor menempel + tiang sudut) dan sisi "luar".
  const wallDefs={
    front:{objs:wallFront,out:(c)=>-13.5-c.z},      // kamera di z < -13.5 => luar
    right:{objs:wallRight,out:(c)=>c.x-17},
    back :{objs:wallBack,out:(c)=>c.z-13.5},
    left :{objs:wallLeft,out:(c)=>-17-c.x},
  };
  // Siklus 696: sisi tebal dek L1 yang menghadap dinding depan/kanan ikut fade —
  // temuan live: saat dinding depan semi-transparan, strip gelap 0.2 m di bibir
  // dek (sisi pelat lantai) tetap solid = "bingkai gelap" di tepi depan lantai.
  // Sliver tipis DIPASANG PROUD di luar bidang dek (z=-13.905 / x=17.005), bukan
  // di dalam volume dek — versi pertama (z=-13.75) tertutup sisi dek asli
  // (depth test) sehingga tak terlihat. Material shared per dinding, di-fade
  // applyWallFade bersama dinding lain di wallDefs.
  const DECKE_F=new THREE.MeshBasicMaterial({color:WALL_WIN_FRAME,transparent:true});fadeMats.push(DECKE_F);
  const DECKE_R=new THREE.MeshBasicMaterial({color:WALL_WIN_FRAME,transparent:true});fadeMats.push(DECKE_R);
  const deckEdgeF=new THREE.Mesh(B(34,.2,.02),DECKE_F);deckEdgeF.position.set(0,-.1,-13.905);office.add(deckEdgeF);wallDefs.front.objs.push(deckEdgeF);
  const deckEdgeR=new THREE.Mesh(B(.02,.2,13.0),DECKE_R);deckEdgeR.position.set(17.005,-.1,-7.4);office.add(deckEdgeR);wallDefs.right.objs.push(deckEdgeR);
  let collected=false;
  const collect=()=>{
    collected=true;
    const known=new Set([...wallFront,...wallRight]);
    office.children.forEach(m=>{
      if(known.has(m)||!m.position||m===fl||m===ceil)return;
      if(!(m.isMesh||m.isSprite||m.isLight===false&&m.isGroup))return;
      const {x,y,z}=m.position, thin=0.55;
      if(y>4.3||y<0.0)return;
      // papan proyek nyata tidak ikut fade — data harus selalu terlihat
      if(m===window.__projectBoard||m===window.__projectBoard?.mesh)return;
      if(m.userData&&m.userData.__keep)return; // bingkai papan proyek juga dikecualikan
      const nearBack=Math.abs(z-13.5)<thin&&Math.abs(x)<=17, nearLeft=Math.abs(x+17)<thin&&Math.abs(z)<=13.5;
      if(nearBack&&!nearLeft)wallDefs.back.objs.push(m);
      else if(nearLeft&&!nearBack)wallDefs.left.objs.push(m);
    });
    __wallObjs.forEach(m=>{ if(!wallDefs.back.objs.includes(m)&&!wallDefs.left.objs.includes(m)){
      if(m.position.z>13)wallDefs.back.objs.push(m); else if(m.position.x<-16.5)wallDefs.left.objs.push(m)}});
    // semua material dinding belakang/kiri jadi transparan-bisa-diatur (klon agar tak bocor ke objek lain)
    // Siklus 682: klon di-cache PER DINDING — satu klon per material sumber, bukan
    // per mesh. Dulu 54 mesh frame jendela (material shared siklus 682) tetap
    // menghasilkan 54 klon unik = 54 draw call. Fade diterapkan seragam per
    // dinding (applyWallFade), jadi klon shared dalam satu dinding aman.
    ['back','left'].forEach(k=>wallDefs[k].objs.forEach(m=>{
      if(m.material&&!Array.isArray(m.material)&&!m.userData.__fm){
        const old=m.material;
        const cmap=wallDefs[k].cloneMap||(wallDefs[k].cloneMap=new Map());
        let cm=cmap.get(old);
        if(!cm){cm=old.clone();cm.transparent=true;cmap.set(old,cm);}
        m.material=cm;m.userData.__fm=1;
        // Siklus 170: registry neon skyWinMats memegang material ASLI — remap ke
        // klon agar tint jendela mode neon tetap kena. Dulu 4 jendela belakang/kiri
        // meleset: registry pegang material basi, tint di-set ke objek mati dan
        // jendela tetap putih terang di tengah ruangan neon gelap.
        if(skyWinMats){const ix=skyWinMats.indexOf(old);if(ix>=0)skyWinMats[ix]=m.material;}
      }}));
    // tiang sudut mengikuti dinding yang lebih terlihat
    window.__corners=office.children.filter(m=>m.isMesh&&Math.abs(Math.abs(m.position.x)-17)<.1&&Math.abs(Math.abs(m.position.z)-13.5)<.1&&Math.abs(m.position.y-2)<.01);
  };
  // fadeOf & penerapan fade diekstrak ke parts/wall_fade.js (murni, diuji unit):
  // wallFadeTick menghitung fade per dinding, menerapkan opacity/visible,
  // dan visibilitas tiang sudut — semantik persis kode lama.
  window.__wallFade=(cam)=>{
    if(!collected)collect();
    window.__wallLast=wallFadeTick(wallDefs,window.__corners,cam);
    return window.__wallLast;
  };
  window.__wallState=()=>window.__wallLast;
  // ---- LOGO WFS PROJECT besar di dinding belakang ----
  const logoFx={ logo:null, spot:null, bulbs:[] };
  const lc=document.createElement('canvas');lc.width=2048;lc.height=640;const l=lc.getContext('2d');
  drawWallLogo(l);
  const lt=new THREE.CanvasTexture(lc);lt.anisotropy=4;uiTexture(lt);
  // Siklus 523: kanvas+tekstur logo diekspos via logoFx — redraw tagline saat
  // wallTaglineIdx berubah (pola welcomeTex 519 / posterCanvases 522).
  logoFx.canvasCtx=l; logoFx.canvasTex=lt;
  const logo=new THREE.Mesh(__gPlane(8.6,2.69), uiMaterial(new THREE.MeshBasicMaterial({map:lt})));
  // Siklus 496: logo transparan agar glow sorot (logoGlow) bisa bernapas via OfficeScene.
  logo.material.transparent=true;
  logo.position.set(1.0,2.55,13.24);logo.rotation.y=Math.PI;logo.renderOrder=5;office.add(logo);__wallObjs.push(logo);
  W(B(8.8,2.9,.1),new THREE.MeshBasicMaterial({color:WALL_LOGO_BACKDROP}),1.0,2.55,13.36);
  // lampu sorot di atas logo
  [-2,1,4].forEach(x=>{
    W(B(.5,.12,.2),new THREE.MeshBasicMaterial({color:WALL_SPOT_BODY}),x,4.0,13.2);
    W(B(.3,.04,.1),new THREE.MeshBasicMaterial({color:WALL_BULB_WARM}),x,3.93,13.1);
  });
  const spot=new THREE.PointLight(WALL_SPOT_WARM,.9,8,1.5);spot.position.set(1,3.4,12.2);office.add(spot);
  // Siklus 496: ekspor refs logo & sorot agar OfficeScene bisa menghidupkannya.
  logoFx.logo=logo; logoFx.spot=spot;
  [-2,1,4].forEach(x=>{ const b=W(B(.3,.04,.1),new THREE.MeshBasicMaterial({color:WALL_BULB_WARM}),x,3.93,13.1); b.material.transparent=true; logoFx.bulbs.push(b); });

  // ---- Jendela sky-view di dinding belakang (sisi kanan logo, area kosong) ----
  [6.6,10.8].forEach(x=>{
    const wm=new THREE.MeshBasicMaterial({map:skyTex,transparent:true});fadeMats.push(wm);
    if(skyWinMats)skyWinMats.push(wm);
    const win=new THREE.Mesh(__gPlane(3.4,1.9),wm);
    win.position.set(x,2.6,13.26);win.rotation.y=Math.PI;office.add(win);wallBack.push(win);
    const FR=WALL_WIN_FRAME;
    // Siklus 684: frame atas jendela belakang ikut wallBack (dulu W() — lolos
    // dari wallDefs.back, jadi tidak kebagian fade & merge batch 684)
    WB(B(3.6,.1,.1),FRB,x,3.6,13.24);WB(B(3.6,.1,.1),FRB,x,1.6,13.24);
    WB(B(.1,2.1,.1),FRB,x-1.75,2.6,13.24);WB(B(.1,2.1,.1),FRB,x+1.75,2.6,13.24);
    WB(B(3.7,.07,.2),trimMat(),x,1.55,13.24);
  });

  // ---- Papan sambutan di dinding kiri ----
  const nc=document.createElement('canvas');nc.width=1024;nc.height=320;const n=nc.getContext('2d');
  drawWelcomeSign(n);
  const welcomeTex = uiTexture(new THREE.CanvasTexture(nc)); // siklus 519: tagline berganti
  const sign=new THREE.Mesh(__gPlane(3.6,1.125), uiMaterial(new THREE.MeshBasicMaterial({map:welcomeTex})));
  sign.position.set(-16.8,2.6,5.4);sign.renderOrder=5;sign.rotation.y=Math.PI/2;office.add(sign);__wallObjs.push(sign);

  // ---- Jendela di dinding kiri ----
  [-3.4,1.4].forEach(z=>{
    const win=new THREE.Mesh(__gPlane(3.0,1.9),new THREE.MeshBasicMaterial({map:skyTex}));
    if(skyWinMats)skyWinMats.push(win.material);
    win.position.set(-16.8,2.5,z);win.rotation.y=Math.PI/2;office.add(win);__wallObjs.push(win);
    const FR=WALL_WIN_FRAME;
    const lf=(g,x,y,z)=>{const m=W(g,FRL,x,y,z);wallLeft.push(m);return m};
    lf(B(.1,.1,3.2),-16.78,3.5,z);lf(B(.1,.1,3.2),-16.78,1.5,z);
    lf(B(.1,2.1,.1),-16.78,2.5,z-1.55);lf(B(.1,2.1,.1),-16.78,2.5,z+1.55);
    lf(B(.1,2.0,.05),-16.78,2.5,z);
    W(B(.2,.07,3.3),trimMat(),-16.75,1.45,z);
  });

  // ---- Sheen kaca: overlay pantulan diagonal di semua jendela (tampak seperti kaca sungguhan) ----
  const sh=(x,y,z,ry,w,h)=>{
    const s=new THREE.Mesh(__gPlane(w,h),
      new THREE.MeshBasicMaterial({map:glassSheen,transparent:true,depthWrite:false}));
    s.position.set(x,y,z);s.rotation.y=ry;s.renderOrder=3;office.add(s);
  };
  [[-12,-13.37,0],[-6,-13.37,0],[-0.5,-13.37,0],[5,-13.37,0],[10.5,-13.37,0]].forEach(([x,z,ry])=>sh(x,2.5,z,ry,3.0,1.9));   // depan
  [[-10],[-4.5],[1],[6.5]].forEach(([z])=>sh(16.87,2.5,z,-Math.PI/2,3.0,1.9));                                               // kanan
  [[6.6],[10.8]].forEach(([x])=>sh(x,2.6,13.27,Math.PI,3.4,1.9));                                                              // belakang
  [[-3.4],[1.4]].forEach(([z])=>sh(-16.79,2.5,z,Math.PI/2,3.0,1.9));                                                           // kiri
  tagTrimMeshes();
  return { wallDefs, logoFx, welcomeCtx: n, welcomeTex, get collected(){return collected}, paintWallNight, paintTrimNight, get wallTexCount(){return wallTexPaints.length}, get wallTexPaints(){return wallTexPaints}, get trimCount(){return new Set(trimPaints.map(p=>p.mat)).size}, get trimPaints(){return trimPaints}, get flowerDay(){return FLW}, get flowerNight(){return FLW_NIGHT} };
}
