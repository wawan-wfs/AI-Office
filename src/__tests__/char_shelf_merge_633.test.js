import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Siklus 633: merge batch statis rak buku — shelf ikut mergeObject3DStatic,
// buku beranimasi bookNudge di-skip via userData __book di merger generik.
const root = resolve(__dirname, '..', '..');
const osSrc = readFileSync(resolve(root, 'src/scene/OfficeScene.js'), 'utf8');
const cacheSrc = readFileSync(resolve(root, 'src/scene/parts/char_geo_cache.js'), 'utf8');

describe('char_shelf_merge_633', () => {
  it('OfficeScene memanggil merge untuk grup shelf bookshelf', () => {
    expect(osSrc).toMatch(/if\(__shelfObj&&__shelfObj\.shelf\)mergeObject3DStatic\(\[__shelfObj\.shelf\],office,\s*\{keepRoots:true\}\)/);
  });

  it('merger skip mesh beranimasi bookNudge (__book)', () => {
    expect(cacheSrc).toMatch(/__book !== undefined\) return/);
  });
});
