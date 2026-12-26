import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const sizes = [16, 32, 48, 64, 128, 256];
const srcPng = path.resolve('build/icon.png');
const tmpDir = path.resolve('build/.ico-tmp');
const outIco = path.resolve('build/icon.ico');

fs.mkdirSync(tmpDir, { recursive: true });

const pngBuffers = sizes.map((size) => {
  const out = path.join(tmpDir, `icon_${size}.png`);
  execFileSync('sips', ['-z', String(size), String(size), srcPng, '--out', out], {
    stdio: 'ignore'
  });
  return { size, data: fs.readFileSync(out) };
});

// ICO header (6 bytes) + directory entries (16 bytes * N) + PNG payloads
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type 1 = ICO
header.writeUInt16LE(pngBuffers.length, 4);

const entries = [];
let offset = 6 + pngBuffers.length * 16;

for (const { size, data } of pngBuffers) {
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size === 256 ? 0 : size, 0); // width (0 means 256)
  entry.writeUInt8(size === 256 ? 0 : size, 1); // height
  entry.writeUInt8(0, 2); // color palette
  entry.writeUInt8(0, 3); // reserved
  entry.writeUInt16LE(1, 4); // color planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(data.length, 8); // byte size
  entry.writeUInt32LE(offset, 12); // offset
  entries.push(entry);
  offset += data.length;
}

fs.writeFileSync(outIco, Buffer.concat([header, ...entries, ...pngBuffers.map((p) => p.data)]));
fs.rmSync(tmpDir, { recursive: true, force: true });
console.log(`Generated multi-resolution Windows icon: ${outIco}`);
