// Software renderer. Everything in the game is drawn into plain Uint32 pixel
// buffers, so the picture is pixel-exact and can also be rendered headlessly.

export type Pt = [number, number];

/** 0xRRGGBB -> little-endian RGBA as used by ImageData. 0 means transparent. */
export const rgb = (hex: number): number =>
  (0xff000000 | ((hex & 0xff) << 16) | (hex & 0xff00) | ((hex >> 16) & 0xff)) >>> 0;

export const mix = (a: number, b: number, t: number): number => {
  const f = (s: number) => Math.round(((a >>> s) & 255) * (1 - t) + ((b >>> s) & 255) * t) << s;
  return (0xff000000 | f(16) | f(8) | f(0)) >>> 0;
};

// 4x4 ordered dither, values 0..15
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const dither = (x: number, y: number, t: number): boolean =>
  t * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5;

export interface Sprite {
  s: Surface;
  ox: number; // origin inside the surface
  oy: number;
}

export interface BlitOpts {
  flip?: boolean;
  /** replace every opaque pixel with this colour */
  sil?: number;
  /** draw only where the dither pattern passes (0..1) */
  fade?: number;
  /** mix every pixel towards a colour */
  tint?: number;
  tintAmt?: number;
}

export class Surface {
  w: number;
  h: number;
  data: Uint32Array;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint32Array(w * h);
  }

  clear(c = 0): void {
    this.data.fill(c);
  }

  px(x: number, y: number, c: number): void {
    x |= 0;
    y |= 0;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.data[y * this.w + x] = c;
  }

  get(x: number, y: number): number {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.data[y * this.w + x] : 0;
  }

  rect(x: number, y: number, w: number, h: number, c: number): void {
    x = Math.round(x);
    y = Math.round(y);
    const x0 = Math.max(0, x);
    const x1 = Math.min(this.w, x + Math.round(w));
    const y1 = Math.min(this.h, y + Math.round(h));
    if (x1 <= x0) return;
    for (let j = Math.max(0, y); j < y1; j++) this.data.fill(c, j * this.w + x0, j * this.w + x1);
  }

  frame(x: number, y: number, w: number, h: number, c: number): void {
    this.rect(x, y, w, 1, c);
    this.rect(x, y + h - 1, w, 1, c);
    this.rect(x, y, 1, h, c);
    this.rect(x + w - 1, y, 1, h, c);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: number, th = 1): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = Math.floor(x0 + ((x1 - x0) * i) / n);
      const y = Math.floor(y0 + ((y1 - y0) * i) / n);
      if (th === 1) this.px(x, y, c);
      else this.rect(x - (th >> 1), y - (th >> 1), th, th, c);
    }
  }

  path(pts: Pt[], c: number, th = 1): void {
    for (let i = 1; i < pts.length; i++) this.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c, th);
  }

  poly(pts: Pt[], c: number | ((x: number, y: number) => number)): void {
    scanPoly(pts, this.w, this.h, (y, xa, xb) => {
      if (typeof c === 'number') this.data.fill(c, y * this.w + xa, y * this.w + xb);
      else
        for (let x = xa; x < xb; x++) {
          const v = c(x, y);
          if (v) this.data[y * this.w + x] = v;
        }
    });
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: number | ((x: number, y: number) => number)): void {
    for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(this.h - 1, Math.ceil(cy + ry)); y++) {
      const d = 1 - ((y + 0.5 - cy) / ry) ** 2;
      if (d <= 0) continue;
      const hw = rx * Math.sqrt(d);
      const xa = Math.max(0, Math.round(cx - hw));
      const xb = Math.min(this.w, Math.round(cx + hw));
      for (let x = xa; x < xb; x++) {
        const v = typeof c === 'number' ? c : c(x, y);
        if (v) this.data[y * this.w + x] = v;
      }
    }
  }

  ring(cx: number, cy: number, r: number, c: number, th = 1, squash = 1): void {
    const n = Math.max(12, Math.ceil(r * 7));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = Math.floor(cx + Math.cos(a) * r);
      const y = Math.floor(cy + Math.sin(a) * r * squash);
      if (th === 1) this.px(x, y, c);
      else this.rect(x - (th >> 1), y - (th >> 1), th, th, c);
    }
  }

  blit(src: Surface, dx: number, dy: number, o?: BlitOpts): void {
    dx = Math.round(dx);
    dy = Math.round(dy);
    const x0 = Math.max(0, -dx);
    const x1 = Math.min(src.w, this.w - dx);
    const y0 = Math.max(0, -dy);
    const y1 = Math.min(src.h, this.h - dy);
    const S = src.data;
    const D = this.data;
    const plain = !o || (o.sil === undefined && o.fade === undefined && !o.tintAmt);
    for (let y = y0; y < y1; y++) {
      const di = (y + dy) * this.w + dx;
      const si = y * src.w;
      for (let x = x0; x < x1; x++) {
        let c = S[si + (o?.flip ? src.w - 1 - x : x)];
        if (!c) continue;
        if (!plain) {
          if (o!.fade !== undefined && !dither(x + dx, y + dy, o!.fade)) continue;
          if (o!.sil !== undefined) c = o!.sil;
          else if (o!.tintAmt) c = mix(c, o!.tint!, o!.tintAmt);
        }
        D[di + x] = c;
      }
    }
  }

  /** Draw a sprite so that its origin lands on (x, y). */
  sprite(sp: Sprite, x: number, y: number, o?: BlitOpts): void {
    const ox = o?.flip ? sp.s.w - 1 - sp.ox : sp.ox;
    this.blit(sp.s, Math.round(x) - ox, Math.round(y) - sp.oy, o);
  }

  /** Mix the whole surface towards a colour. */
  wash(c: number, t: number): void {
    const cache = new Map<number, number>();
    const D = this.data;
    for (let i = 0; i < D.length; i++) {
      let v = cache.get(D[i]);
      if (v === undefined) cache.set(D[i], (v = mix(D[i], c, t)));
      D[i] = v;
    }
  }
}

export function scanPoly(pts: Pt[], w: number, h: number, span: (y: number, xa: number, xb: number) => void): void {
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of pts) {
    lo = Math.min(lo, p[1]);
    hi = Math.max(hi, p[1]);
  }
  const xs: number[] = [];
  for (let y = Math.max(0, Math.floor(lo)); y <= Math.min(h - 1, Math.ceil(hi)); y++) {
    xs.length = 0;
    const yc = y + 0.5;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[j];
      const [bx, by] = pts[i];
      if (ay <= yc !== by <= yc) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const xa = Math.max(0, Math.round(xs[i]));
      const xb = Math.min(w, Math.round(xs[i + 1]));
      if (xb > xa) span(y, xa, xb);
    }
  }
}

/** Trim transparent borders and remember where the origin was. */
export function crop(s: Surface, ox: number, oy: number): Sprite {
  let x0 = s.w, y0 = s.h, x1 = -1, y1 = -1;
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++)
      if (s.data[y * s.w + x]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return { s: new Surface(1, 1), ox: 0, oy: 0 };
  const out = new Surface(x1 - x0 + 1, y1 - y0 + 1);
  for (let y = 0; y < out.h; y++)
    out.data.set(s.data.subarray((y + y0) * s.w + x0, (y + y0) * s.w + x0 + out.w), y * out.w);
  return { s: out, ox: ox - x0, oy: oy - y0 };
}

/** Small deterministic RNG so generated art is identical on every load. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
