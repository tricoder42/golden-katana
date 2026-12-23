// More scenery parts: forests, snow, towns at night, graves, lava, castles
// and golden halls, plus weather.
import { P } from '../gfx/palette.ts';
import { Painter } from '../gfx/rig.ts';
import type { Mat } from '../gfx/rig.ts';
import { Surface, dither, mix } from '../gfx/surface.ts';
import type { Pt } from '../gfx/surface.ts';
import { VH, VW } from './scenery.ts';
import type { R } from './scenery.ts';

export const G = 126; // top edge of the walkable ground

// ---------- layers and ground ----------
export const layer = (len: number, f: number): Surface => new Surface(Math.ceil(VW + (len - VW) * f), VH);

/** Veil a layer in haze, denser towards the bottom, so that actors stand out. */
export function haze(s: Surface, c: number, top: number, y0: number, span: number): void {
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const i = y * s.w + x;
    if (s.data[i] && dither(x, y, top + Math.max(0, (y - y0) / span))) s.data[i] = c;
  }
}

/** Short horizontal strokes that give painted ground its texture. */
export function strokes(g: Surface, r: R, n: number, cols: number[], y0 = G + 9, maxW = 6): void {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * g.w);
    const y = y0 + Math.floor(r() * (VH - y0));
    if (g.get(x, y) && g.get(x + 5, y)) g.rect(x, y, 2 + r() * maxW, 1, cols[Math.floor(r() * cols.length)]);
  }
}

export function ledge(p: Painter, x0: number, x1: number, m: Mat, r: R): void {
  // ragged banks on both sides of a gap
  for (const [bx, d] of [[x0, 1], [x1, -1]])
    for (let y = G - 2; y < VH; y += 7) {
      const w = 3 + r() * 6;
      p.poly([bx - 8 * d, y], [bx + w * d, y + 1], [bx + (w + 1) * d, y + 8], [bx - 8 * d, y + 8]).fill(m, { sh: 1 });
    }
}

export function deck(p: Painter, x0: number, x1: number, z0: number, z1: number, m: Mat, seam: number): void {
  p.poly([x0, z0 - 5], [x1, z0 - 5], [x1, z1 + 5], [x0, z1 + 5]).fill(m, { sh: 1 });
  for (let x = x0; x < x1; x += 10) {
    p.s.line(x + 4, z0 - 4, x, z1 + 4, seam);
    if ((x * 13) % 7 < 2) p.s.rect(x + 5, z0 + 6 + ((x * 7) % Math.max(8, z1 - z0 - 12)), 4, 1, seam);
  }
  p.poly([x0, z1 + 5], [x1, z1 + 5], [x1, z1 + 12], [x0, z1 + 12]).fill({ c: m.s, s: mix(m.s, P.ink, 0.45) }, { sh: 1 });
}

export function slabs(g: Surface, x0: number, x1: number, y0: number, c: number, c2: number, line: number): void {
  // paving in perspective: rows grow towards the viewer
  let y = y0;
  let row = 0;
  while (y < VH) {
    const h = 6 + row * 2;
    const w = 26 + row * 7;
    for (let x = x0 - (row & 1) * (w >> 1); x < x1; x += w) {
      const k = (Math.floor(x / w) * 7 + row * 5) % 4;
      const a = Math.max(x0, x);
      g.rect(a, y, Math.min(x1, x + w) - a, h, k === 0 ? c2 : c);
      g.rect(a, y, 1, h, line);
      g.rect(a + 1, y, Math.min(x1, x + w) - a - 1, 1, mix(c, P.white, 0.14));
    }
    g.rect(x0, y + h - 1, x1 - x0, 1, line);
    y += h;
    row++;
  }
}

// ---------- land ----------
export function peaks(s: Surface, base: number, h: number, step: number, c: number, sh: number, snow: number | null, r: R, mist: number | null = null): void {
  let x = -step;
  const pts: { x: number; y: number }[] = [];
  let up = true;
  while (x < s.w + step * 2) {
    pts.push({ x, y: base - (up ? h * (0.6 + r() * 0.4) : h * (0.12 + r() * 0.25)) });
    x += step * (0.6 + r() * 0.7);
    up = !up;
  }
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const rising = b.y < a.y;
    for (let px = Math.max(0, Math.floor(a.x)); px < Math.min(s.w, b.x); px++) {
      const t = (px - a.x) / (b.x - a.x);
      const y = Math.round(a.y + (b.y - a.y) * t + Math.sin(px * 0.9) * 1.1 + Math.sin(px * 0.31) * 1.6);
      const top = Math.min(a.y, b.y);
      for (let yy = Math.max(0, y); yy < s.h; yy++) {
        let v = rising ? sh : c;
        if (rising && dither(px, yy, 0.25 + 0.5 * Math.sin((px + yy) * 0.21) * 0.5)) v = c;
        if (snow !== null && yy < top + h * 0.3 + Math.sin(px * 0.7) * 3 + Math.sin(px * 0.23) * 5) v = rising ? mix(snow, c, 0.35) : snow;
        if (mist !== null && dither(px, yy, (yy - (base - h * 0.35)) / (h * 0.4))) v = mist;
        s.data[yy * s.w + px] = v;
      }
    }
  }
}

export function rock(p: Painter, x: number, y: number, w: number, h: number, m: Mat, r: R): void {
  const pts: Pt[] = [[x - w / 2, y]];
  const n = 5;
  for (let i = 0; i <= n; i++) pts.push([x - w / 2 + (i / n) * w + (r() - 0.5) * w * 0.1, y - h * Math.sin(((i + 0.7) / (n + 1.4)) * Math.PI) * (0.75 + r() * 0.35)]);
  pts.push([x + w / 2, y]);
  p.poly(...pts).fill(m, { sh: 2, folds: [[[x - w * 0.1, y - h * 0.7], [x + w * 0.06, y - h * 0.2]], [[x + w * 0.2, y - h * 0.6], [x + w * 0.28, y - h * 0.15]]], foldC: m.s });
}

// ---------- trees ----------
export interface TreeMats {
  bark: Mat;
  leaf: Mat;
  snow?: boolean;
}
/** Broad crown of leaf clouds on a forked trunk: maples, or pines under snow. */
export function tree(p: Painter, x: number, y: number, h: number, lean: number, r: R, m: TreeMats): void {
  const pts: Pt[] = [];
  for (let i = 0; i <= 5; i++) pts.push([x + lean * (i / 5) + Math.sin(i * 1.4 + lean) * h * 0.03, y - h * 0.82 * (i / 5)]);
  for (let i = 0; i < 5; i++) p.cap(pts[i], Math.max(1.2, h * 0.05 * (1 - i / 7)), pts[i + 1], Math.max(1, h * 0.05 * (1 - (i + 1) / 7)));
  const tips: [Pt, number][] = [];
  for (let i = 2; i <= 5; i++)
    for (const d of [-1, 1]) {
      const reach = h * (0.44 - i * 0.055) * (0.8 + r() * 0.4);
      const tip: Pt = [pts[i][0] + d * reach, pts[i][1] - h * 0.06 * r()];
      p.cap(pts[i], h * 0.018 + 0.5, tip, 0.8);
      tips.push([tip, h * (0.2 - i * 0.012)]);
    }
  tips.push([[pts[5][0], pts[5][1] - h * 0.06], h * 0.17]);
  p.fill(m.bark, { sh: 1 });
  for (const [c, w] of tips) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + r();
      p.disc([c[0] + Math.cos(a) * w * 0.62, c[1] + Math.sin(a) * w * 0.34], w * (0.42 + r() * 0.16));
    }
    p.fill(m.leaf, { sh: 2, anchor: c });
    if (m.snow) {
      for (let i = 0; i < 4; i++) p.cap([c[0] - w * 0.8 + i * w * 0.4, c[1] - w * 0.42 - Math.sin((i + 0.5) * 0.8) * 2], w * 0.24, [c[0] - w * 0.6 + i * w * 0.4, c[1] - w * 0.4], w * 0.22);
      p.fill({ c: P.white, s: P.blue4 }, { sh: 1 });
    }
  }
}

export function bamboo(p: Painter, x: number, w: number, y1: number, m: Mat, node: number, lean = 0): void {
  const s = p.s;
  p.poly([x + lean, -2], [x + lean + w, -2], [x + w, y1], [x, y1]).fill(m, { sh: w > 4 ? 1 : 0 });
  for (let y = 6 + ((x * 17) % 20); y < y1; y += 24 + (x % 5)) {
    const xx = x + lean * (1 - y / y1);
    s.rect(xx - 1, y, w + 2, 1, node);
    s.rect(xx, y + 1, w, 1, m.l ?? m.c);
  }
}
export function bambooLeaves(s: Surface, x: number, y: number, n: number, r: R, c: number, c2: number): void {
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const q = r() * 15;
    const px = x + Math.cos(a) * q * 1.6;
    const py = y + Math.sin(a) * q * 0.7;
    const d = r() < 0.5 ? 1 : -1;
    s.poly([[px, py], [px + 4 * d, py + 1], [px + 10 * d, py + 5], [px + 4 * d, py + 3]], r() < 0.5 ? c : c2);
  }
}

export function deadTree(p: Painter, x: number, y: number, h: number, r: R, m: Mat): void {
  const branch = (a: Pt, ang: number, len: number, w: number, d: number) => {
    const b: Pt = [a[0] + Math.cos(ang) * len, a[1] - Math.sin(ang) * len];
    p.cap(a, w, b, w * 0.6);
    if (d <= 0) return;
    const n = d > 2 ? 2 : 2 + (r() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) branch(b, ang + (i - (n - 1) / 2) * (0.8 + r() * 0.5) + (r() - 0.5) * 0.4, len * (0.62 + r() * 0.16), w * 0.6, d - 1);
  };
  branch([x, y], Math.PI / 2 + (r() - 0.5) * 0.3, h * 0.38, h * 0.05, 4);
  p.fill(m, { sh: 1 });
}

// ---------- people's things ----------
export function paperLantern(p: Painter, x: number, y: number, k: number, lit = true, c: Mat = { c: P.red2, s: P.red1, l: P.red3 }): void {
  const m: Mat = lit ? c : { c: P.gray2, s: P.gray1 };
  p.cap([x, y + 5 * k], 4.6 * k, [x, y + 9 * k], 4.6 * k).fill({ ...m, pat: (_u, v) => (v % 4 === 0 ? m.s : 0) }, { sh: 1 });
  p.s.rect(x - 2.5 * k, y - 0.5, 5 * k, 2, P.ink);
  p.s.rect(x - 2.5 * k, y + 13 * k, 5 * k, 2, P.ink);
  if (lit) p.s.rect(x - 1 * k, y + 5 * k, 2 * k, 4 * k, P.gold3);
}

export function lanternString(p: Painter, x0: number, x1: number, y: number, n: number): void {
  let a: Pt = [x0, y];
  for (let i = 1; i <= 12; i++) {
    const b: Pt = [x0 + ((x1 - x0) * i) / 12, y + Math.sin((i / 12) * Math.PI) * 9];
    p.s.line(a[0], a[1], b[0], b[1], P.ink);
    a = b;
  }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    paperLantern(p, x0 + (x1 - x0) * t, y + Math.sin(t * Math.PI) * 9 + 1, 0.7, true, i % 2 ? { c: P.gold2, s: P.gold1, l: P.gold3 } : undefined);
  }
}

/** Two-storey town house with lit lattice and a tiled roof. */
export function machiya(p: Painter, x: number, y: number, w: number, o: { h?: number; wall?: Mat; noren?: number; lit?: boolean; sign?: number } = {}): void {
  const s = p.s;
  const h = o.h ?? 78;
  const wall = o.wall ?? { c: P.brown1, s: P.brown0 };
  const glow = o.lit === false ? P.gray0 : P.gold2;
  const tile: Mat = { c: P.gray0, s: P.ink2, l: P.gray1, pat: (u) => (u % 5 === 0 ? P.ink2 : 0) };
  p.poly([x, y], [x + w, y], [x + w, y - h], [x, y - h]).fill(wall, { sh: 1 });
  const win = (wx: number, wy: number, ww: number, wh: number) => {
    s.rect(wx, wy, ww, wh, glow);
    s.rect(wx, wy, ww, 3, o.lit === false ? P.gray0 : P.gold3);
    for (let i = 0; i < ww; i += 4) s.rect(wx + i, wy, 1, wh, P.brown0);
    s.rect(wx, wy + (wh >> 1), ww, 1, P.brown0);
    s.frame(wx - 1, wy - 1, ww + 2, wh + 2, P.brown0);
  };
  const n = Math.max(2, Math.floor(w / 34));
  for (let i = 0; i < n; i++) win(x + 6 + (i * (w - 8)) / n, y - h + 12, (w - 8) / n - 8, 18);
  // balcony rail
  s.rect(x - 2, y - h + 34, w + 4, 2, P.red1);
  for (let i = 0; i < w; i += 7) s.rect(x + i, y - h + 34, 1, 5, P.red0);
  // lower storey: shop front
  const lw = w * 0.52;
  win(x + 6, y - 30, lw - 10, 22);
  s.rect(x + lw + 2, y - 32, w - lw - 8, 32, P.ink2);
  if (o.lit !== false) s.rect(x + lw + 4, y - 22, w - lw - 12, 22, P.gold1);
  const c = o.noren ?? P.blue1;
  const nw = (w - lw - 8) / 3;
  for (let i = 0; i < 3; i++) s.rect(x + lw + 2 + i * nw, y - 32, nw - 1, 13, c);
  s.ellipse(x + lw + 2 + nw * 1.5, y - 26, 3, 3, P.white);
  const roof = (yy: number, over: number, hh: number) => {
    p.poly([x - over, yy], [x + w + over, yy], [x + w + over * 0.2, yy - hh], [x - over * 0.2, yy - hh]).fill(tile, { sh: 1 });
    s.rect(x - over, yy, w + over * 2, 1, P.ink);
  };
  roof(y - 36, 8, 8);
  roof(y - h + 3, 10, 18);
  p.poly([x + 2, y - h - 14], [x + w - 2, y - h - 14], [x + w - 2, y - h - 19], [x + 2, y - h - 19]).fill({ c: P.gray1, s: P.gray0 }, { sh: 1 });
  if (o.sign) {
    p.poly([x - 8, y - 66], [x - 1, y - 66], [x - 1, y - 40], [x - 8, y - 40]).fill({ c: o.sign, s: P.brown0 }, { sh: 1 });
    for (let i = 0; i < 4; i++) s.rect(x - 6, y - 63 + i * 6, 3, 3, P.ink);
  }
}

export function grave(p: Painter, x: number, y: number, h: number, r: R): void {
  const m: Mat = { c: P.gray1, s: P.gray0, l: P.gray2 };
  const t = (r() - 0.5) * 6;
  p.poly([x - 9, y], [x + 9, y], [x + 8, y - 5], [x - 8, y - 5]).fill(m, { sh: 1 });
  p.poly([x - 6, y - 5], [x + 6, y - 5], [x + 6 + t, y - h], [x + 2 + t, y - h - 4], [x - 6 + t, y - h]).fill(m, { sh: 1 });
  for (let i = 0; i < 4; i++) p.s.rect(x - 1 + t * (i / 6 + 0.2), y - h + 4 + i * 5, 3, 3, P.gray0);
  p.s.rect(x - 8, y - 5, 5 + r() * 6, 1, P.moss);
}
export function sotoba(p: Painter, x: number, y: number, h: number, t: number): void {
  p.poly([x, y], [x + 4, y], [x + 4 + t, y - h], [x + 2 + t, y - h - 3], [x + t, y - h]).fill({ c: P.paper2, s: P.paper3 }, { sh: 0 });
  for (let i = 0; i < 4; i++) p.s.rect(x + 1 + t * 0.7, y - h + 5 + i * 5, 2, 3, P.ink2);
}

export function jizo(p: Painter, x: number, y: number): void {
  const m: Mat = { c: P.gray2, s: P.gray1, l: P.gray3 };
  p.poly([x - 9, y], [x + 9, y], [x + 8, y - 5], [x - 8, y - 5]).fill(m, { sh: 1 });
  p.poly([x - 6, y - 5], [x + 6, y - 5], [x + 5, y - 20], [x - 5, y - 20]).fill(m, { sh: 1 });
  p.disc([x, y - 24], 5).fill(m, { sh: 1 });
  p.poly([x - 6, y - 19], [x + 6, y - 19], [x + 4, y - 11], [x - 4, y - 11]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 1 });
  p.s.rect(x - 2, y - 25, 1, 1, P.ink2);
  p.s.rect(x + 2, y - 25, 1, 1, P.ink2);
}

/** Great shrine or temple hall with a sweeping roof and a straw rope. */
export function hall(p: Painter, x: number, y: number, w: number, o: { wall?: Mat; roof?: Mat; dark?: boolean; snow?: boolean } = {}): void {
  const s = p.s;
  const h = 58;
  const post: Mat = o.dark ? { c: P.brown1, s: P.brown0 } : { c: P.red1, s: P.red0, l: P.red2 };
  p.poly([x - 8, y], [x + w + 8, y], [x + w + 8, y - 8], [x - 8, y - 8]).fill({ c: P.gray2, s: P.gray1 }, { sh: 1 });
  p.poly([x, y - 8], [x + w, y - 8], [x + w, y - h], [x, y - h]).fill(o.wall ?? { c: P.paper, s: P.paper2 }, { sh: 1 });
  s.rect(x + w * 0.3, y - h + 10, w * 0.4, h - 18, P.ink);
  for (let i = 0; i < w * 0.4; i += 5) s.rect(x + w * 0.3 + i, y - h + 10, 1, h - 18, P.brown1);
  s.rect(x + w * 0.45, y - h + 22, w * 0.1, h - 30, o.dark ? P.red0 : P.gold1);
  for (let i = 0; i <= 5; i++) p.poly([x + (i * w) / 5 - 3, y - 8], [x + (i * w) / 5 + 3, y - 8], [x + (i * w) / 5 + 3, y - h], [x + (i * w) / 5 - 3, y - h]).fill(post, { sh: 1 });
  s.rect(x - 4, y - 20, w * 0.3, 2, post.c);
  s.rect(x + w * 0.7 + 4, y - 20, w * 0.3, 2, post.c);
  // rope and tassels
  for (let i = 0; i <= 14; i++) p.disc([x + w * 0.28 + (i / 14) * w * 0.44, y - h + 9 + Math.sin((i / 14) * Math.PI) * 5], 3).fill({ c: P.paper, s: P.paper3 }, { sh: 1 });
  for (const k of [0.38, 0.5, 0.62]) p.poly([x + w * k - 2, y - h + 15], [x + w * k + 3, y - h + 15], [x + w * k + 5, y - h + 26], [x + w * k - 4, y - h + 26]).fill({ c: P.white, s: P.gray3 }, { sh: 0 });
  const rm: Mat = o.roof ?? { c: P.pine1, s: P.pine0, l: P.pine2, pat: (u) => (u % 6 === 0 ? P.pine0 : 0) };
  p.poly([x - 26, y - h - 2], [x - 14, y - h + 5], [x + w + 14, y - h + 5], [x + w + 26, y - h - 2], [x + w - 4, y - h - 14], [x + w - 16, y - h - 36], [x + 16, y - h - 36], [x + 4, y - h - 14]).fill(rm, { sh: 2 });
  if (o.snow) p.poly([x - 20, y - h - 6], [x + w + 20, y - h - 6], [x + w - 4, y - h - 17], [x + w - 16, y - h - 38], [x + 16, y - h - 38], [x + 4, y - h - 17]).fill({ c: P.white, s: P.blue4 }, { sh: 2 });
  p.poly([x + 10, y - h - 35], [x + w - 10, y - h - 35], [x + w - 8, y - h - 42], [x + 8, y - h - 42]).fill({ c: P.gold1, s: P.gold0, l: P.gold2 }, { sh: 1 });
  for (const [xx, d] of [[x + 10, -1], [x + w - 10, 1]]) for (const k of [0, 6]) p.cap([xx - k * d, y - h - 40], 1.6, [xx + (9 - k) * d, y - h - 54], 1).fill({ c: P.gold1, s: P.gold0 }, { sh: 0 });
}

/** Tenshu: the castle tower, seen from afar. */
export function keep(p: Painter, cx: number, y: number, k: number, wall: Mat, roof: Mat, lit: number | null): void {
  const s = p.s;
  // battered stone base
  p.poly([cx - 64 * k, y], [cx + 64 * k, y], [cx + 50 * k, y - 34 * k], [cx - 50 * k, y - 34 * k]).fill({ c: P.gray0, s: P.ink2, l: P.gray1, pat: (u, v) => ((u + (v >> 3) * 5) % 11 === 0 || v % 7 === 0 ? P.ink2 : 0) });
  let yy = y - 34 * k;
  for (let i = 0; i < 4; i++) {
    const w = (46 - i * 9) * k;
    const h = 20 * k;
    p.poly([cx - w, yy], [cx + w, yy], [cx + w, yy - h], [cx - w, yy - h]).fill(wall, { sh: 1 });
    if (lit !== null) for (let q = -2; q <= 2; q++) if (Math.abs(q) * 14 * k < w - 4) s.rect(cx + q * 14 * k - 2 * k, yy - h * 0.62, 5 * k, 6 * k, lit);
    const o = 12 * k;
    p.poly([cx - w - o, yy - h - 1], [cx - w - o + 4, yy - h + 4 * k], [cx + w + o - 4, yy - h + 4 * k], [cx + w + o, yy - h - 1], [cx + w - 6 * k, yy - h - 11 * k], [cx - w + 6 * k, yy - h - 11 * k]).fill(roof, { sh: 1 });
    if (i % 2 === 0) p.poly([cx - 16 * k, yy - h + 1], [cx + 16 * k, yy - h + 1], [cx, yy - h - 13 * k]).fill(roof, { sh: 1 });
    yy -= h + 9 * k;
  }
  for (const d of [-1, 1]) p.cap([cx + d * 14 * k, yy], 1.8 * k, [cx + d * 19 * k, yy - 9 * k], 0.9 * k).fill({ c: P.gold2, s: P.gold1 }, { sh: 0 });
}

export function pillar(p: Painter, x: number, y0: number, y1: number, w: number, m: Mat, band: number): void {
  p.poly([x - w, y1], [x + w, y1], [x + w, y0], [x - w, y0]).fill(m);
  for (const y of [y1 - 14, y0 + 10]) p.s.rect(x - w - 1, y, w * 2 + 2, 4, band);
  p.poly([x - w - 4, y1], [x + w + 4, y1], [x + w + 2, y1 - 6], [x - w - 2, y1 - 6]).fill({ c: P.gray1, s: P.gray0, l: P.gray2 }, { sh: 1 });
}

export function brazier(p: Painter, x: number, y: number): void {
  for (const d of [-1, 0, 1]) p.cap([x + d * 3, y - 14], 1.2, [x + d * 9, y], 1.2);
  p.fill({ c: P.gray0, s: P.ink2 }, { sh: 1 });
  p.poly([x - 10, y - 20], [x + 10, y - 20], [x + 6, y - 12], [x - 6, y - 12]).fill({ c: P.gray1, s: P.gray0, l: P.gray2 }, { sh: 1 });
}

/** Horned skull gate used in the realm of the oni. */
export function skullGate(p: Painter, x: number, y: number, k: number): void {
  const b: Mat = { c: P.gray3, s: P.gray1, l: P.white };
  for (const d of [-1, 1]) {
    p.cap([x + d * 34 * k, y - 78 * k], 8 * k, [x + d * 60 * k, y - 104 * k], 5 * k);
    p.cap([x + d * 60 * k, y - 104 * k], 5 * k, [x + d * 58 * k, y - 126 * k], 1.5 * k);
    p.fill({ c: P.gold1, s: P.gold0, l: P.gold2 }, { sh: 1 });
  }
  p.cap([x, y - 70 * k], 40 * k, [x, y - 46 * k], 34 * k).fill(b);
  for (const d of [-1, 1]) {
    p.disc([x + d * 17 * k, y - 62 * k], 10 * k).fill({ c: P.ink, s: P.ink }, { sh: 0 });
    p.s.ellipse(x + d * 17 * k, y - 61 * k, 4 * k, 4 * k, P.red2);
  }
  p.poly([x, y - 52 * k], [x + 5 * k, y - 42 * k], [x - 5 * k, y - 42 * k]).fill({ c: P.ink, s: P.ink }, { sh: 0 });
  p.poly([x - 27 * k, y], [x + 27 * k, y], [x + 25 * k, y - 32 * k], [x - 25 * k, y - 32 * k]).fill({ c: P.ink, s: P.ink }, { sh: 0 });
  for (let i = -4; i <= 4; i++) p.poly([x + i * 6 * k - 3 * k, y - 34 * k], [x + i * 6 * k + 3 * k, y - 34 * k], [x + i * 6 * k, y - (22 + (i % 2 ? 4 : 0)) * k]).fill(b, { sh: 0 });
}

// ---------- weather (all deterministic in t) ----------
const fr = (v: number) => v - Math.floor(v);
export function leaves(s: Surface, cam: number, t: number, n: number, cols: number[], fall = 0.5): void {
  for (let i = 0; i < n; i++) {
    const h = fr(Math.sin(i * 91.7) * 4375.5);
    const y = fr(h + (t * fall * (0.6 + h * 0.8)) / (VH + 20)) * (VH + 20) - 10;
    const x = fr(fr(i * 0.618) + (Math.sin(t * 0.02 + i) * 14 - t * (0.3 + h * 0.4) - cam * (0.8 + h * 0.5)) / (VW + 20)) * (VW + 20) - 10;
    const w = (t >> 3) + i;
    const c = cols[i % cols.length];
    if (w % 4 === 0) s.rect(x, y, 4, 1, c);
    else if (w % 4 === 2) s.rect(x, y, 1, 3, c);
    else s.poly([[x - 2, y], [x + 1, y - 2], [x + 3, y], [x, y + 2]], c);
  }
}
export function snowfall(s: Surface, cam: number, t: number, n: number, wind = 0.5): void {
  for (let i = 0; i < n; i++) {
    const h = fr(Math.sin(i * 57.3) * 9341.1);
    const y = fr(h + (t * (0.5 + h * 1.1)) / VH) * VH;
    const x = fr(fr(i * 0.618) + (Math.sin(t * 0.015 + i) * 10 - t * wind * (0.5 + h) - cam * (0.6 + h * 0.8)) / VW) * VW;
    if (h > 0.8) s.rect(x, y, 2, 2, P.white);
    else s.px(x, y, h > 0.4 ? P.white : P.foam);
  }
}
export function rainfall(s: Surface, cam: number, t: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const h = fr(Math.sin(i * 33.3) * 7177.7);
    const y = fr(h + (t * (7 + h * 4)) / VH) * (VH + 20) - 10;
    const x = fr(fr(i * 0.618) - (t * 2.4 + cam * (0.8 + h * 0.6)) / VW) * VW;
    s.line(x, y, x - 3, y + 9, h > 0.5 ? P.blue3 : P.blue2);
  }
  for (let i = 0; i < n / 6; i++) {
    const k = (t + i * 7) % 14;
    const x = fr(Math.sin(i * 12.9 + Math.floor((t + i * 7) / 14) * 3.1) * 437.5) * VW;
    const y = 140 + fr(Math.sin(i * 78.2 + Math.floor((t + i * 7) / 14)) * 143.7) * 70;
    if (k < 6) s.rect(x - k / 2, y - k / 2, 1 + k, 1, P.blue4);
  }
}
export function embers(s: Surface, cam: number, t: number, n: number, cols: number[] = [P.gold2, P.red2, P.red3], rise = 0.7): void {
  for (let i = 0; i < n; i++) {
    const h = fr(Math.sin(i * 17.7) * 3571.3);
    const u = fr(h + (t * (0.4 + h) * rise) / VH);
    const x = fr(fr(i * 0.618) + (Math.sin(t * 0.03 + i * 2) * 12 - cam * (0.7 + h * 0.6)) / VW) * VW;
    if ((t + i * 5) % 23 > 3) s.rect(x, VH - u * VH, h > 0.6 ? 2 : 1, h > 0.6 ? 2 : 1, cols[i % cols.length]);
  }
}
/** Low fog that rolls over the ground; keep k small so that fighters stay readable. */
export function fog(s: Surface, cam: number, t: number, y0: number, k: number, c: number): void {
  for (let y = y0; y < VH; y++) {
    const e = Math.sin(((y - y0) / (VH - y0)) * Math.PI) * k;
    for (let x = 0; x < VW; x++) {
      const v = Math.sin((x + cam + t * 0.4) * 0.021 + y * 0.09) + Math.sin((x + cam - t * 0.27) * 0.043 - y * 0.05);
      if (v > 0.2 && dither(x, y, e * v * 0.6)) s.data[y * s.w + x] = c;
    }
  }
}
