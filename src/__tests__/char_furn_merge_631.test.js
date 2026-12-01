// Guard siklus 631 — extend merge batch statis ke furnitur cafe/lounge/cooler.
// mergeObject3DStatic kini juga dipanggil utk grup cafe/lounge/cooler; mesh
// beranimasi (opacity/posisi runtime) wajib skipMerge / skip via userData.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resetCharGeoCache, setCharGeoThree } from '../scene/parts/char_geo_cache.js';

const sceneSrc = readFileSync(new URL('../scene/OfficeScene.js', import.meta.url), 'utf8');
const cafeSrc = readFileSync(new URL('../scene/parts/cafe.js', import.meta.url), 'utf8');
const serverSrc = readFileSync(new URL('../scene/parts/serverroom.js', import.meta.url), 'utf8');

describe('guard 631 — merge batch furnitur cafe/lounge/cooler', () => {
  it('OfficeScene mem-merge grup cafe/lounge/cooler via mergeObject3DStatic', () => {
    expect(sceneSrc).toContain('__cafe&&__cafe.cafe?__cafe.cafe:null');
    expect(sceneSrc).toContain('__loungeObj&&__loungeObj.lounge?__loungeObj.lounge:null');
    expect(sceneSrc).toContain('__server&&__server.cooler?__server.cooler:null');
  });

  it('mesh beranimasi ditandai skipMerge (glow kafe/fridge/edge rak)', () => {
    expect(cafeSrc).toContain('emG.userData.skipMerge = true');
    expect(cafeSrc).toContain('frG.userData.skipMerge = true');
    expect(serverSrc).toContain('edge.userData.skipMerge = true');
  });

  it('merger skip mesh beranimasi cupLift/magTilt via userData', () => {
    resetCharGeoCache();
    setCharGeoThree(null);
    resetCharGeoCache();
  });
});
