/**
 * A small GIF89a encoder for the share card: median-cut palette, LZW compression, infinite loop.
 * No dependencies. Frames are RGBA pixel arrays of identical size.
 */

const PALETTE_SIZE = 256;
const MAX_SAMPLES = 60_000;
const MAX_CODE_BITS = 12;
const KEY_SHIFT = 3;

type Rgb = [number, number, number];

interface Box {
  pixels: Rgb[];
}

function longestAxis(box: Box): { axis: 0 | 1 | 2; range: number } {
  const lo: Rgb = [255, 255, 255];
  const hi: Rgb = [0, 0, 0];
  for (const p of box.pixels) {
    for (let a = 0; a < 3; a++) {
      if (p[a] < lo[a]) lo[a] = p[a];
      if (p[a] > hi[a]) hi[a] = p[a];
    }
  }
  const ranges = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
  const axis = ranges[0] >= ranges[1] && ranges[0] >= ranges[2] ? 0 : ranges[1] >= ranges[2] ? 1 : 2;
  return { axis, range: ranges[axis] };
}

/** Builds a 256 colour palette from sample pixels of several frames. */
function buildPalette(frames: Uint8ClampedArray[]): Rgb[] {
  const samples: Rgb[] = [];
  const perFrame = Math.max(1, Math.floor(MAX_SAMPLES / frames.length));
  frames.forEach((f, fi) => {
    if (fi % Math.max(1, Math.floor(frames.length / 12)) !== 0) return;
    const pixels = f.length / 4;
    const stride = Math.max(1, Math.floor(pixels / perFrame));
    for (let i = 0; i < pixels; i += stride) samples.push([f[i * 4], f[i * 4 + 1], f[i * 4 + 2]]);
  });
  const boxes: Box[] = [{ pixels: samples }];
  while (boxes.length < PALETTE_SIZE) {
    let target = -1;
    let best = 0;
    boxes.forEach((b, i) => {
      if (b.pixels.length < 2) return;
      const { range } = longestAxis(b);
      const score = range * Math.log2(b.pixels.length + 1);
      if (score > best) {
        best = score;
        target = i;
      }
    });
    if (target < 0) break;
    const box = boxes[target];
    const { axis } = longestAxis(box);
    box.pixels.sort((a, b) => a[axis] - b[axis]);
    const mid = box.pixels.length >> 1;
    boxes.splice(target, 1, { pixels: box.pixels.slice(0, mid) }, { pixels: box.pixels.slice(mid) });
  }
  const palette = boxes.map((b) => {
    const sum: Rgb = [0, 0, 0];
    for (const p of b.pixels) {
      sum[0] += p[0];
      sum[1] += p[1];
      sum[2] += p[2];
    }
    const n = Math.max(1, b.pixels.length);
    return [Math.round(sum[0] / n), Math.round(sum[1] / n), Math.round(sum[2] / n)] as Rgb;
  });
  while (palette.length < PALETTE_SIZE) palette.push([0, 0, 0]);
  return palette;
}

/** Maps every pixel to its nearest palette entry, remembering results per quantised colour. */
function indexFrame(frame: Uint8ClampedArray, palette: Rgb[], cache: Map<number, number>): Uint8Array {
  const out = new Uint8Array(frame.length / 4);
  for (let i = 0; i < out.length; i++) {
    const r = frame[i * 4];
    const g = frame[i * 4 + 1];
    const b = frame[i * 4 + 2];
    const key = ((r >> KEY_SHIFT) << 10) | ((g >> KEY_SHIFT) << 5) | (b >> KEY_SHIFT);
    let idx = cache.get(key);
    if (idx === undefined) {
      let best = Infinity;
      idx = 0;
      for (let p = 0; p < palette.length; p++) {
        const dr = palette[p][0] - r;
        const dg = palette[p][1] - g;
        const db = palette[p][2] - b;
        const d = dr * dr * 3 + dg * dg * 4 + db * db * 2;
        if (d < best) {
          best = d;
          idx = p;
        }
      }
      cache.set(key, idx);
    }
    out[i] = idx;
  }
  return out;
}

class ByteSink {
  private chunks: number[] = [];
  push(...bytes: number[]): void {
    for (const b of bytes) this.chunks.push(b & 0xff);
  }
  word(v: number): void {
    this.push(v & 0xff, (v >> 8) & 0xff);
  }
  bytes(arr: Uint8Array): void {
    for (let i = 0; i < arr.length; i++) this.chunks.push(arr[i]);
  }
  done(): Uint8Array {
    return Uint8Array.from(this.chunks);
  }
}

/** LZW compression of one frame's palette indices, packed into GIF sub-blocks. */
function lzw(indices: Uint8Array, minCodeSize: number): Uint8Array {
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  const out: number[] = [];
  let acc = 0;
  let bits = 0;
  let codeSize = minCodeSize + 1;
  let next = eoi + 1;
  let table = new Map<number, number>();
  const emit = (code: number): void => {
    acc |= code << bits;
    bits += codeSize;
    while (bits >= 8) {
      out.push(acc & 0xff);
      acc >>= 8;
      bits -= 8;
    }
  };
  emit(clear);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    const hit = table.get(key);
    if (hit !== undefined) {
      prefix = hit;
      continue;
    }
    emit(prefix);
    if (next < 1 << MAX_CODE_BITS) {
      table.set(key, next++);
      if (next > 1 << codeSize && codeSize < MAX_CODE_BITS) codeSize++;
    } else {
      emit(clear);
      table = new Map();
      next = eoi + 1;
      codeSize = minCodeSize + 1;
    }
    prefix = k;
  }
  emit(prefix);
  emit(eoi);
  if (bits > 0) out.push(acc & 0xff);
  const blocks: number[] = [];
  for (let i = 0; i < out.length; i += 255) {
    const slice = out.slice(i, i + 255);
    blocks.push(slice.length, ...slice);
  }
  blocks.push(0);
  return Uint8Array.from(blocks);
}

export interface GifFrame {
  pixels: Uint8ClampedArray;
  /** Display time in hundredths of a second. */
  delay: number;
}

/** Encodes frames into an infinitely looping GIF. All frames share one palette built from the whole clip. */
export function encodeGif(frames: GifFrame[], width: number, height: number): Uint8Array {
  const palette = buildPalette(frames.map((f) => f.pixels));
  const cache = new Map<number, number>();
  const sink = new ByteSink();
  sink.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);
  sink.word(width);
  sink.word(height);
  sink.push(0xf7, 0, 0);
  for (const [r, g, b] of palette) sink.push(r, g, b);
  sink.push(0x21, 0xff, 0x0b, 0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30, 0x03, 0x01, 0, 0, 0);
  for (const frame of frames) {
    sink.push(0x21, 0xf9, 0x04, 0x00);
    sink.word(frame.delay);
    sink.push(0, 0);
    sink.push(0x2c);
    sink.word(0);
    sink.word(0);
    sink.word(width);
    sink.word(height);
    sink.push(0);
    sink.push(8);
    sink.bytes(lzw(indexFrame(frame.pixels, palette, cache), 8));
  }
  sink.push(0x3b);
  return sink.done();
}
