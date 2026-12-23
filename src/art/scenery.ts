// Reusable Edo-period scenery: gradient skies, cloud banks, Fuji, seas,
// pines, houses and shrines. Stages are composed from these.
import { P } from '../gfx/palette.ts';
import { Painter } from '../gfx/rig.ts';
import type { Mat } from '../gfx/rig.ts';
import { Surface, dither, mix, rng } from '../gfx/surface.ts';
import type { Pt } from '../gfx/surface.ts';

export const VW = 384;
export const VH = 216;
export type R = () => number;

/** Dithered vertical gradient through colour stops [y, colour]. */
export function gradient(s: Surface, stops: [number, number][], x0 = 0, x1 = s.w): void {
  for (let k = 1; k < stops.length; k++) {
    const [ya, ca] = stops[k - 1];
    const [yb, cb] = stops[k];
    const steps = 4;
    const ramp = Array.from({ length: steps + 1 }, (_, i) => mix(ca, cb, i / steps));
    for (let y = Math.max(0, ya); y < Math.min(s.h, yb); y++) {
      const t = ((y - ya) / (yb - ya)) * steps;
      const i = Math.floor(t);
      for (let x = x0; x < x1; x++) s.data[y * s.w + x] = ramp[Math.min(steps, i + (dither(x, y, t - i) ? 1 : 0))];
    }
  }
}

/** Fade whatever is already painted into `c` towards the bottom of a band. */
export function mistFade(s: Surface, y0: number, y1: number, c: number): void {
  for (let y = y0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) if (s.data[y * s.w + x] && dither(x, y, (y - y0) / (y1 - y0))) s.data[y * s.w + x] = c;
}

/** Soft lit cloud bank. */
export function clouds(s: Surface, x: number, y: number, w: number, r: R): void {
  const puffs = Array.from({ length: Math.round(w / 9) }, (_, i) => [x + i * 9 + r() * 5, y + 8 - Math.sin((i / (w / 9)) * Math.PI) * (5 + r() * 6), 6 + r() * 6]);
  for (const [k, c] of [[0, P.blue3], [-2, P.blue4], [-4, P.foam]]) for (const [a, b, q] of puffs) s.ellipse(a - k * 0.4, b + k, q + k * 0.6, (q + k * 0.6) * 0.62, (u, v) => (v < y + 13 + k && (k || dither(u, v, 0.7)) ? c : 0));
}

export function fuji(p: Painter, cx: number, base: number, h: number, m: Mat, snow: number, snowS: number): void {
  const slope = (t: number) => 9 + t ** 1.7 * h * 1.75 + t * h * 0.45;
  const L: Pt[] = [];
  const Rr: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    L.push([cx - slope(t), base - h + t * h]);
    Rr.push([cx + slope(t) * 1.08, base - h + t * h]);
  }
  p.poly(...L, ...Rr.slice().reverse()).fill(m, { sh: 0 });
  // striations running down the cone
  for (let i = -9; i <= 9; i++) {
    const k = i / 9;
    const pts: Pt[] = [];
    for (let j = 8; j <= 22; j += 2) pts.push([cx + slope(j / 24) * k * 0.95 + (j % 4 ? 1 : 0), base - h + (j / 24) * h]);
    if (i % 2) p.s.path(pts, m.s);
  }
  // snow cap with a ragged hem
  const cap: Pt[] = [];
  for (let i = 0; i <= 8; i++) cap.push([cx - slope(i / 24), base - h + (i / 24) * h]);
  const y0 = base - h + (8 / 24) * h;
  const wl = slope(8 / 24);
  const teeth = 9;
  for (let i = 1; i < teeth; i++) cap.push([cx - wl + (i / teeth) * wl * 2.08, y0 + (i % 2 ? h * 0.17 : -h * 0.05) * (1 - Math.abs(i / teeth - 0.5) * 0.7)]);
  for (let i = 8; i >= 0; i--) cap.push([cx + slope(i / 24) * 1.08, base - h + (i / 24) * h]);
  p.poly(...cap).fill({ c: snow, s: snowS }, { sh: 2 });
}

export function sea(s: Surface, y0: number, y1: number, r: R): void {
  gradient(s, [[y0, P.blue4], [y0 + 10, P.blue3], [y1, P.blue2]]);
  s.rect(0, y0, s.w, 1, P.blue2);
  for (let y = y0 + 4; y < y1; y += 5) {
    const step = 9 + Math.floor((y - y0) * 0.5);
    for (let x = -Math.floor(r() * step); x < s.w; x += step + Math.floor(r() * 7)) {
      const w = Math.floor(step * 0.8);
      for (let i = 0; i < w; i++) {
        const yy = y - Math.round(Math.sin((i / w) * Math.PI) * (1 + (y - y0) * 0.05));
        s.px(x + i, yy, P.blue3);
      }
    }
  }
}

export function boat(p: Painter, x: number, y: number, k = 1): void {
  const f = (a: number, b: number): Pt => [x + a * k, y - b * k];
  p.poly(f(-16, 4), f(-10, 0), f(10, 0), f(18, 6), f(12, 4), f(-10, 3)).fill({ c: P.brown2, s: P.brown1 }, { sh: 1 });
  p.poly(f(-1, 4), f(1, 4), f(1, 26), f(-1, 26)).fill({ c: P.brown1, s: P.brown0 }, { sh: 0 });
  p.poly(f(-9, 7), f(8, 7), f(9, 25), f(-8, 25)).fill({ c: P.white, s: P.gray3, pat: (u) => (u % 5 === 0 ? P.gray3 : 0) });
}

/** Rolling hills with a soft misty foot. */
export function hills(s: Surface, base: number, h: number, c: number, line: number, mistC: number, r: R, freq = 0.01): void {
  const a = r() * 9;
  const b = r() * 9;
  for (let x = 0; x < s.w; x++) {
    const y = Math.round(base - h * (0.55 + 0.3 * Math.sin(x * freq + a) + 0.18 * Math.sin(x * freq * 2.7 + b)));
    for (let yy = Math.max(0, y); yy < s.h; yy++) s.data[yy * s.w + x] = yy === y ? line : dither(x, yy, (yy - y - 6) / (base - y + 4)) ? mistC : c;
  }
  // tufts of distant trees along the ridge
  for (let x = 6; x < s.w; x += 5 + Math.floor(r() * 22)) {
    const y = Math.round(base - h * (0.55 + 0.3 * Math.sin(x * freq + a) + 0.18 * Math.sin(x * freq * 2.7 + b)));
    const n = 2 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      s.rect(x - i, y - n * 2 + i * 2, i * 2 + 1, 2, line);
    }
  }
}

const needles = (c: number, c2: number) => (u: number, v: number) => {
  const k = (u * 3 + v * 5) % 11;
  return k === 0 ? c : k === 4 ? c2 : 0;
};

/** Matsu: a wind-bent pine with cloud-shaped foliage pads. */
export function pine(p: Painter, x: number, y: number, h: number, lean: number, r: R, dim = false): void {
  const bark: Mat = dim ? { c: P.brown1, s: P.brown0 } : { c: P.brown3, s: P.brown2 };
  const leaf: Mat = dim ? { c: P.pine1, s: P.pine0, pat: needles(P.pine0, P.pine2) } : { c: P.pine2, s: P.pine1, l: P.moss, pat: needles(P.pine1, P.moss) };
  const pts: Pt[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    pts.push([x + lean * t + Math.sin(t * 5 + lean) * h * 0.07, y - h * t]);
  }
  const pads: [Pt, number][] = [];
  for (let i = 2; i <= 6; i++) {
    const side = i % 2 ? 1 : -1;
    const reach = h * (0.36 - i * 0.03) * (0.8 + r() * 0.5);
    const tip: Pt = i === 6 ? [pts[6][0], pts[6][1] - 2] : [pts[i][0] + side * reach, pts[i][1] - h * 0.02];
    if (i < 6) p.cap(pts[i], h * 0.022 + 0.6, tip, 0.8);
    pads.push([tip, h * (i === 6 ? 0.2 : 0.24 - i * 0.012)]);
  }
  for (let i = 0; i < 6; i++) p.cap(pts[i], Math.max(1, h * 0.045 * (1 - i / 8)), pts[i + 1], Math.max(0.8, h * 0.045 * (1 - (i + 1) / 8)));
  p.fill(bark, { sh: 1 });
  for (const [c, w] of pads) {
    const n = 4;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      const rr = w * (0.4 - Math.abs(t) * 0.28);
      p.cap([c[0] + t * w * 1.7 - 1, c[1] - rr * 0.35], rr, [c[0] + t * w * 1.7 + 1, c[1] - rr * 0.35], rr);
    }
    p.poly([c[0] - w, c[1] + 2], [c[0] + w, c[1] + 2], [c[0] + w * 0.6, c[1] - 3], [c[0] - w * 0.6, c[1] - 3]);
    p.fill(leaf, { sh: 2, anchor: c });
  }
}

export function house(p: Painter, x: number, y: number, w: number, o: { roof?: Mat; wall?: Mat; noren?: number; lit?: boolean; burnt?: boolean } = {}): void {
  const s = p.s;
  const wall = o.wall ?? { c: P.paper, s: P.paper2 };
  const roof = o.roof ?? { c: P.paper3, s: P.brown2, pat: (u: number, v: number) => ((u * 2 + v) % 7 === 0 ? P.brown2 : 0) };
  const h = 34;
  p.poly([x, y], [x + w, y], [x + w, y - h], [x, y - h]).fill(o.burnt ? { c: P.brown1, s: P.brown0 } : wall, { sh: 1 });
  // timber frame, lattice window, doorway
  for (let i = 0; i <= 4; i++) s.rect(x + (i * (w - 2)) / 4, y - h, 2, h, P.brown0);
  s.rect(x, y - 12, w, 2, P.brown1);
  const q = w / 4;
  s.rect(x + 3, y - h + 6, q - 4, 15, o.lit ? P.gold2 : P.gray3);
  for (let i = 0; i < q - 4; i += 3) s.rect(x + 3 + i, y - h + 6, 1, 15, P.brown1);
  s.rect(x + q + 2, y - h + 4, q - 2, h - 4, P.ink2);
  s.rect(x + 3 * q + 2, y - h + 4, q - 4, h - 4, o.burnt ? P.ink : P.paper2);
  for (let i = 0; i < 4; i++) s.rect(x + 3 * q + 2, y - h + 4 + i * 8, q - 4, 1, P.brown1);
  if (o.noren !== undefined) {
    for (let i = 0; i < 3; i++) s.rect(x + q + 2 + (i * (q - 2)) / 3, y - h + 4, (q - 2) / 3 - 1, 11, o.noren);
    s.ellipse(x + q + 2 + (q - 2) / 2, y - h + 9, 3, 3, P.white);
  }
  // steep thatched roof
  p.poly([x - 9, y - h + 4], [x + w + 9, y - h + 4], [x + w - 6, y - h - 26], [x + 6, y - h - 26]).fill(roof, { sh: 2 });
  p.poly([x + 2, y - h - 25], [x + w - 2, y - h - 25], [x + w - 4, y - h - 31], [x + 4, y - h - 31]).fill({ c: P.brown1, s: P.brown0 }, { sh: 1 });
  for (let i = 0; i < 5; i++) p.poly([x + 8 + (i * (w - 18)) / 4, y - h - 32], [x + 11 + (i * (w - 18)) / 4, y - h - 32], [x + 13 + (i * (w - 18)) / 4, y - h - 22], [x + 6 + (i * (w - 18)) / 4, y - h - 22]).fill({ c: P.brown2, s: P.brown1 }, { sh: 1 });
}

export function torii(p: Painter, x: number, y: number, w: number, h: number): void {
  const m: Mat = { c: P.red1, s: P.red0, l: P.red2 };
  const post = (px: number) => {
    p.poly([px - 3.6, y], [px + 3.6, y], [px + 2.8, y - h], [px - 2.8, y - h]).fill(m);
    p.s.rect(px - 4, y - 6, 8, 6, P.ink);
  };
  post(x);
  post(x + w);
  p.poly([x - 7, y - h * 0.72], [x + w + 7, y - h * 0.72], [x + w + 7, y - h * 0.72 - 5], [x - 7, y - h * 0.72 - 5]).fill(m, { sh: 1 });
  p.poly([x + w / 2 - 5, y - h * 0.72 - 5], [x + w / 2 + 5, y - h * 0.72 - 5], [x + w / 2 + 5, y - h + 1], [x + w / 2 - 5, y - h + 1]).fill({ c: P.ink2, s: P.ink }, { sh: 1 });
  p.s.frame(x + w / 2 - 3, y - h * 0.72 - 12, 6, 6, P.gold1);
  p.poly([x - 14, y - h - 4], [x + w / 2, y - h], [x + w + 14, y - h - 4], [x + w + 16, y - h - 9], [x + w / 2, y - h - 6], [x - 16, y - h - 9]).fill(m, { sh: 1 });
  p.poly([x - 16, y - h - 9], [x + w / 2, y - h - 5.5], [x + w + 16, y - h - 9], [x + w + 19, y - h - 14], [x + w / 2, y - h - 10], [x - 19, y - h - 14]).fill({ c: P.ink2, s: P.ink, l: P.gray1 }, { sh: 1 });
}

export function lantern(p: Painter, x: number, y: number, lit = true): void {
  const m: Mat = { c: P.gray2, s: P.gray1, l: P.gray3 };
  const b = (w: number, y0: number, y1: number) => p.poly([x - w, y - y0], [x + w, y - y0], [x + w, y - y1], [x - w, y - y1]).fill(m, { sh: 1 });
  b(8, 0, 4);
  b(3, 4, 20);
  b(7, 20, 24);
  b(5.5, 24, 34);
  p.s.rect(x - 3, y - 32, 6, 6, lit ? P.gold2 : P.ink2);
  if (lit) p.s.rect(x - 1, y - 31, 2, 4, P.gold3);
  p.poly([x - 11, y - 33], [x + 11, y - 33], [x + 4, y - 41], [x - 4, y - 41]).fill(m);
  p.disc([x, y - 43], 2.6).fill(m, { sh: 1 });
  p.s.rect(x - 8, y - 4, 5, 1, P.moss);
}

export function banner(p: Painter, x: number, y: number, h: number, m: Mat, mark: number): void {
  p.poly([x - 1, y], [x + 1, y], [x + 1, y - h], [x - 1, y - h]).fill({ c: P.brown2, s: P.brown1 }, { sh: 0 });
  p.poly([x + 1, y - h + 2], [x + 15, y - h + 2], [x + 14, y - h + 30], [x + 15, y - h + 52], [x + 1, y - h + 50]).fill(m);
  p.s.ellipse(x + 8, y - h + 14, 4.5, 4.5, mark);
  p.s.ellipse(x + 8, y - h + 14, 2, 2, m.c);
  p.s.rect(x + 4, y - h + 25, 8, 2, mark);
  p.s.rect(x + 4, y - h + 30, 8, 2, mark);
}

export function bambooFence(p: Painter, x0: number, x1: number, y: number, h: number): void {
  for (let x = x0; x < x1; x += 6) {
    const k = ((x * 7) % 5) - 2;
    p.poly([x, y], [x + 5, y], [x + 5, y - h - k], [x + 3, y - h - 3 - k], [x, y - h - k]).fill({ c: P.moss, s: P.pine2, l: P.moss2 }, { sh: 1 });
    p.s.rect(x, y - h * 0.45 + k, 5, 1, P.pine1);
  }
  for (const v of [0.25, 0.75]) p.poly([x0 - 2, y - h * v], [x1 + 2, y - h * v], [x1 + 2, y - h * v - 2.4], [x0 - 2, y - h * v - 2.4]).fill({ c: P.paper3, s: P.brown2 }, { sh: 0 });
}

/** Ishigaki: fitted castle stones. */
export function stoneWall(p: Painter, x0: number, x1: number, y0: number, y1: number, r: R): void {
  p.poly([x0, y1], [x1, y1], [x1 - 4, y0], [x0 + 4, y0]).fill({ c: P.gray1, s: P.gray0 });
  let y = y1 - 1;
  while (y > y0 + 4) {
    const h = 7 + Math.floor(r() * 5);
    let x = x0 + 2 - Math.floor(r() * 6);
    while (x < x1 - 4) {
      const w = 9 + Math.floor(r() * 12);
      const xa = Math.max(x0 + 2, x);
      const xb = Math.min(x1 - 3, x + w - 1);
      const top = Math.max(y0 + 1, y - h + 1 + Math.floor(r() * 2));
      if (xb - xa > 3) p.poly([xa, y], [xb, y], [xb - 1, top], [xa + 1, top]).fill(r() < 0.3 ? { c: P.gray2, s: P.gray1, l: P.gray3 } : { c: P.gray1, s: P.gray0, l: P.gray2 }, { sh: 1 });
      x += w;
    }
    y -= h;
  }
}

export function tileRoof(p: Painter, x0: number, x1: number, y: number, h: number, over = 12): void {
  const m: Mat = { c: P.ink2, s: P.ink, l: P.gray1, pat: (u, v) => (u % 5 === 0 ? P.ink : u % 5 === 2 && v % 4 === 0 ? P.gray1 : 0) };
  p.poly([x0 - over, y - 5], [x0 - over + 4, y], [x1 + over - 4, y], [x1 + over, y - 5], [x1 - 6, y - h], [x0 + 6, y - h]).fill(m);
  p.poly([x0 + 2, y - h], [x1 - 2, y - h], [x1 + 1, y - h - 6], [x0 - 1, y - h - 6]).fill({ c: P.gray0, s: P.ink2, l: P.gray2 }, { sh: 1 });
  for (const [x, k] of [[x0 - 1, 1], [x1 + 1, -1]]) p.poly([x, y - h - 4], [x + 6 * k, y - h - 6], [x + 2 * k, y - h - 14], [x - 3 * k, y - h - 9]).fill({ c: P.gold1, s: P.gold0, l: P.gold2 }, { sh: 1 });
}

export function castleGate(p: Painter, x: number, y: number): void {
  const s = p.s;
  const wood: Mat = { c: P.brown1, s: P.brown0, l: P.brown2 };
  // white plaster gatehouse
  p.poly([x - 6, y - 62], [x + 156, y - 62], [x + 156, y - 92], [x - 6, y - 92]).fill({ c: P.white, s: P.gray3 });
  for (let i = 0; i < 6; i++) {
    s.rect(x + 8 + i * 25, y - 84, 14, 14, P.ink2);
    for (let k = 0; k < 14; k += 4) s.rect(x + 8 + i * 25 + k, y - 84, 2, 14, P.brown2);
  }
  // doors
  p.poly([x + 18, y], [x + 132, y], [x + 132, y - 56], [x + 18, y - 56]).fill(wood);
  for (let i = 0; i < 12; i++) s.rect(x + 20 + i * 9.4, y - 55, 1, 55, P.brown0);
  s.rect(x + 74, y - 56, 2, 56, P.ink);
  for (const yy of [12, 30, 48]) {
    s.rect(x + 18, y - yy, 114, 3, P.ink2);
    for (let i = 0; i < 12; i++) s.rect(x + 23 + i * 9.4, y - yy, 2, 2, P.gold1);
  }
  for (const xx of [66, 84]) s.ring(x + xx, y - 24, 4, P.gold2, 2);
  for (const xx of [6, 134]) p.poly([x + xx, y], [x + xx + 12, y], [x + xx + 12, y - 64], [x + xx, y - 64]).fill(wood);
  p.poly([x - 4, y - 56], [x + 154, y - 56], [x + 154, y - 65], [x - 4, y - 65]).fill(wood);
  tileRoof(p, x - 6, x + 156, y - 90, 24, 16);
}

export function grass(s: Surface, x: number, y: number, r: R, c: number = P.pine1): void {
  const n = 3 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const h = 3 + r() * 5;
    s.line(x + i * 1.5, y, x + i * 1.5 + (i - n / 2) * 1.2, y - h, c);
  }
}

export function flame(s: Surface, x: number, y: number, h: number, t: number, w = h * 0.32, seed = 0): void {
  const k = (hh: number, ww: number, c: number, ph: number) => {
    const n = 8;
    const L: Pt[] = [];
    const Rr: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const wob = Math.sin(t * 0.22 + u * 4 + ph + seed) * u * u * hh * 0.17;
      const b = ww * Math.sin(Math.min(1, u * 0.86 + 0.2) * Math.PI) ** 0.8 * (1 - u * 0.35);
      L.push([x + wob - b, y - u * hh]);
      Rr.push([x + wob + b, y - u * hh]);
    }
    const o = [...L, ...Rr.reverse()];
    s.poly(o, c);
    return o;
  };
  const hh = h * (0.9 + 0.1 * Math.sin(t * 0.31 + seed * 2));
  const o = k(hh, w, P.red1, 0);
  s.path(o, P.red0);
  k(hh * 0.74, w * 0.72, P.red2, 0.3);
  k(hh * 0.52, w * 0.5, P.gold2, 0.6);
  k(hh * 0.26, w * 0.26, P.white, 0.9);
}

export function smoke(s: Surface, x: number, y: number, t: number, c: number = P.gray0): void {
  for (let i = 0; i < 7; i++) {
    const u = ((t * 0.006 + i / 7) % 1 + 1) % 1;
    const r = 4 + u * 13;
    s.ellipse(x + Math.sin(u * 6 + i) * 6 + u * 26, y - u * 90, r, r * 0.8, (a, b) => (dither(a, b, (1 - u) * 0.75) ? c : 0));
  }
}

/** Fine grain so that large painted areas do not look flat. */
export function grain(s: Surface, seed: number, amount = 0.012): void {
  const r = rng(seed);
  const n = Math.floor(s.w * s.h * amount);
  for (let i = 0; i < n; i++) {
    const k = Math.floor(r() * s.data.length);
    const c = s.data[k];
    if (c && c !== P.ink) s.data[k] = mix(c, r() < 0.5 ? P.white : P.brown1, 0.14);
  }
}
