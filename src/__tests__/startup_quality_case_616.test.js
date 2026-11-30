import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { startupQuality } from '../scene/parts/render_startup.js';

// Siklus 616 — startupQuality menangkap SwiftShader/llvmpipe/softpipe/software
// rasterizer. GPU nyata modern melaporkan renderer tanpa string itu, tapi
// beberapa stack menambahkan vendor ring lama/aneh yang dipolakan string polos:
// 'ANGLE (Mali-Vulkan SwiftShader)' lolos, tapi 'Intel Intel(R) HD Graphics
// SwiftShaders' (typo vendor) TIDAK — dan kasus dunia nyata yang terkenal:
// Google SwiftShader menyebut dirinya 'Google SwiftShader' tanpa 'ANGLE'.
describe('startupQuality casing/variant parity (616)', () => {
  it('flags software renderers regardless of casing/vendor ring', () => {
    for (const r of [
      'Google SwiftShader',
      'swiftshader (legacy)',
      'ANGLE (Unknown Unknown llvmpipe)',
      'Mesa llvmpipe (LLVM 17)',
      'softpipe',
      'SOFTWARE RASTERIZER',
      'ANGLE (Mali-Vulkan SwiftShader)',
    ]) {
      expect(startupQuality({ renderer: r, cores: 16, memory: 16 }))
        .toMatchObject({ low: true, shadows: false });
    }
  });
  it('keeps real hardware GPUs at full quality', () => {
    for (const r of [
      'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002503) Direct3D11 vs_5_0 ps_5_0)',
      'Apple M2',
      'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) OpenGL 4.6)',
      'Mesa Intel(R) UHD Graphics 630',
      'AMD Radeon 780M',
    ]) {
      expect(startupQuality({ renderer: r, cores: 16, memory: 16, devicePixelRatio: 2 }))
        .toMatchObject({ low: false, pixelRatio: 1.5, shadows: true });
    }
  });
  it('source regex stays case-insensitive single source', () => {
    const src = readFileSync(new URL('../scene/parts/render_startup.js', import.meta.url), 'utf8');
    expect(src).toMatch(/swiftshader\|llvmpipe\|softpipe\|software rasterizer\/i/);
    expect(src.match(/swiftshader/gi).length).toBe(1);
  });
});
