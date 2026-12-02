// Guard siklus 632 — merge batch statis ruang meeting (parts/room.js).
// createMeetingRoom kini mengumpulkan mesh statis dlm roomGroup; OfficeScene
// mem-merge via mergeObject3DStatic. Mesh beranimasi/hit-test dijaga skipMerge.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const sceneSrc = readFileSync(new URL('../scene/OfficeScene.js', import.meta.url), 'utf8');
const roomSrc = readFileSync(new URL('../scene/parts/room.js', import.meta.url), 'utf8');

describe('guard 632 — merge batch ruang meeting', () => {
  it('createMeetingRoom menyediakan roomGroup & mesh statis masuk grup', () => {
    expect(roomSrc).toContain('const roomGroup = new THREE.Group()');
    expect(roomSrc).toContain('roomGroup, // siklus 632');
    expect(roomSrc).toContain('roomGroup.add(m)');
  });

  it('mesh beranimasi/terverifikasi ditandai skipMerge (spidol & bingkai whiteboard)', () => {
    expect(roomSrc).toContain('item.userData.skipMerge = true'); // markerPick
    expect(roomSrc).toContain('frame.userData.skipMerge = true'); // hit-test whiteboard
  });

  it('OfficeScene mem-merge __mr.roomGroup via mergeObject3DStatic', () => {
    expect(sceneSrc).toContain('if(__mr&&__mr.roomGroup)mergeObject3DStatic([__mr.roomGroup],office,{keepRoots:true})');
  });
});
