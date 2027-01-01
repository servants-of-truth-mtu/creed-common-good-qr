import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lowerEdge = (v, edge, width) => clamp01((v - edge) / width);
const upperEdge = (v, edge, width) => clamp01((edge - v) / width);

function drawIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2;
  const beamW = size * 0.075; // half-thickness of the cross beams
  const vertTop = size * 0.14;
  const vertBot = size * 0.88;
  const horizLeft = size * 0.18;
  const horizRight = size * 0.82;
  const horizY = size * 0.38;
  const aa = size * 0.012; // anti-alias band

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // background: deep night blue-black
      let r = 4, g = 5, b = 12;

      // soft light halo behind the cross
      const halo = Math.pow(clamp01(1 - dist / (R * 0.95)), 2.4);
      r += 255 * halo * 0.55;
      g += 224 * halo * 0.5;
      b += 150 * halo * 0.32;

      // rays of light
      if (dist > 1) {
        const ang = Math.atan2(dy, dx);
        const rays = Math.pow(Math.abs(Math.cos(ang * 4)), 14);
        const falloff = Math.pow(clamp01(1 - dist / R), 1.8);
        const ray = rays * falloff * 0.35;
        r += 255 * ray;
        g += 220 * ray;
        b += 150 * ray;
      }

      // cross with soft glowing edges
      const vMask =
        lowerEdge(x, cx - beamW - aa, aa) *
        upperEdge(x, cx + beamW + aa, aa) *
        lowerEdge(y, vertTop - aa, aa) *
        upperEdge(y, vertBot + aa, aa);
      const hMask =
        lowerEdge(y, horizY - beamW - aa, aa) *
        upperEdge(y, horizY + beamW + aa, aa) *
        lowerEdge(x, horizLeft - aa, aa) *
        upperEdge(x, horizRight + aa, aa);
      const cross = Math.max(vMask, hMask);
      const glowEdge = cross > 0 && cross < 1 ? 0.45 : 0;
      const cr = 252, cg = 214, cb = 120; // warm gold
      r = r * (1 - cross) + cr * cross + 255 * glowEdge;
      g = g * (1 - cross) + cg * cross + 244 * glowEdge;
      b = b * (1 - cross) + cb * cross + 180 * glowEdge;

      const i = (y * size + x) * 4;
      rgba[i] = Math.round(clamp01(r / 255) * 255);
      rgba[i + 1] = Math.round(clamp01(g / 255) * 255);
      rgba[i + 2] = Math.round(clamp01(b / 255) * 255);
      rgba[i + 3] = 255;
    }
  }
  return rgba;
}

for (const size of [192, 512]) {
  const png = encodePng(size, size, drawIcon(size));
  writeFileSync(`public/icon-${size}.png`, png);
  console.log(`public/icon-${size}.png written (${png.length} bytes)`);
}
