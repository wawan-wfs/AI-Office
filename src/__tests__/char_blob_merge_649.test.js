import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// Siklus 649: merge batch bayangan kontak (blob shadow) furnitur statis.
// Merger generik dulu men-skip SEMUA material transparan/ber-map → 83 blob
// shadow __blobMat unmerged (~51 draw call furnitur: meja kerja, cafe, lounge,
// bookshelf, reception, meeting room, server room). Kini opsi {mergeMapped}
// di mergeObject3DStatic mengizinkan material ber-map SHARED (__blobMat — satu
// CanvasTexture radial-gradient dipakai semua blob) ikut digabung; blob
// KARAKTER (sittingChar/walker/meeting-fig) dikecualikan via deteksi grup
// berskala 2.2 di blok merge 649 OfficeScene.
// Pola asersi sumber (bukan stub THREE) — merger memakai mergeGeometries asli
// dari three yang tak kompatibel dgn geometry stub.

const srcGeo = fs.readFileSync(path.resolve(__dirname, '../scene/parts/char_geo_cache.js'), 'utf8');
const srcScene = fs.readFileSync(path.resolve(__dirname, '../scene/OfficeScene.js'), 'utf8');

describe('siklus 649 — merge blob shadow furnitur statis', () => {
  it('merger mendukung opsi mergeMapped: transparan/map tidak otomatis di-skip bila opsi aktif', () => {
    expect(srcGeo).toMatch(/opts\s*&&\s*opts\.mergeMapped/);
    // perilaku default tetap: tanpa opsi → skip transparan & map
    expect(srcGeo).toMatch(/m\.transparent && !\(opts && opts\.mergeMapped\)/);
    expect(srcGeo).toMatch(/m\.map && !\(opts && opts\.mergeMapped\)/);
  });

  it('blok merge 649 di OfficeScene: filter blob + material __blobMat + mergeMapped', () => {
    expect(srcScene).toMatch(/Siklus 649: merge batch bayangan kontak/);
    expect(srcScene).toMatch(/userData\.blob/);
    expect(srcScene).toMatch(/material===__blobMat/);
    expect(srcScene).toMatch(/mergeObject3DStatic\(list649,office,\{mergeMapped:true\}\)/);
  });

  it('blob karakter (grup scale 2.2) dikecualikan dari daftar merge 649', () => {
    expect(srcScene).toMatch(/__charBlobMats/);
    expect(srcScene).toMatch(/scale\.x===2\.2/);
    expect(srcScene).toMatch(/!__charBlobMats\.has\(c\.parent\)/);
  });

  it('blob hasil merge diberi __mergedBatch agar tidak di-merge ulang blok lain', () => {
    expect(srcScene).toMatch(/list649\.forEach\(\(c\)=>\{ c\.userData\.__mergedBatch=true; \}\);/);
  });
});
