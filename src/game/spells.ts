import { P } from '../gfx/palette.ts';
import { Painter, along, bitmap } from '../gfx/rig.ts';
import { Surface, dither } from '../gfx/surface.ts';
import type { Pt } from '../gfx/surface.ts';
import { flame } from '../art/scenery.ts';
import type { Fighter } from './world.ts';

export interface Spell {
  kind: 'water' | 'fire' | 'thunder';
  tier: number;
  by: Fighter;
  t: number;
  name: string;
  x: number;
  z: number;
  seed: number;
}
interface SpellDef {
  dur: number;
  hits: number[];
  dmg: number;
}
export const SPELLS: Record<Spell['kind'], SpellDef[]> = {
  water: [
    { dur: 95, hits: [44, 58, 72], dmg: 22 },
    { dur: 120, hits: [50, 66, 82, 98], dmg: 40 },
    { dur: 175, hits: [84, 98, 112, 126, 140], dmg: 72 },
  ],
  fire: [
    { dur: 95, hits: [44, 60, 74], dmg: 22 },
    { dur: 115, hits: [46, 62, 78, 94], dmg: 36 },
    { dur: 135, hits: [44, 58, 72, 86, 100, 114], dmg: 58 },
    { dur: 180, hits: [60, 76, 92, 108, 124, 140, 156], dmg: 92 },
  ],
  thunder: [
    { dur: 80, hits: [44, 56], dmg: 20 },
    { dur: 95, hits: [42, 58, 74], dmg: 32 },
    { dur: 115, hits: [42, 56, 70, 84, 98], dmg: 46 },
    { dur: 135, hits: [40, 52, 64, 76, 88, 100, 112], dmg: 66 },
    { dur: 155, hits: [60, 74, 88, 102, 116, 130], dmg: 94 },
    { dur: 215, hits: [118, 132, 146, 160, 174, 188], dmg: 140 },
  ],
};

const W = 384;
const H = 216;
const painters = new WeakMap<Surface, Painter>();
const painterOf = (s: Surface): Painter => {
  let p = painters.get(s);
  if (!p) painters.set(s, (p = new Painter(s)));
  return p;
};
const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// ---------- water ----------
function geyser(s: Surface, x: number, y: number, h: number, t: number): void {
  if (h < 4) return;
  const w = 7 + h * 0.07;
  const L: Pt[] = [];
  const Rr: Pt[] = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const ww = w * (1.25 - u * 0.6) + Math.sin(u * 9 + t * 0.5) * 1.6;
    L.push([x - ww, y - u * h]);
    Rr.push([x + ww, y - u * h]);
  }
  const o = [...L, ...Rr.reverse()];
  s.poly(o, (a, b) => ((a - x + Math.round(Math.sin(b * 0.12 + t * 0.4) * 2) + 90) % 6 < 2 ? P.blue3 : P.blue1));
  s.path(L, P.ink);
  s.path(Rr, P.ink);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + t * 0.1;
    foam(s, x + Math.cos(a) * w * 1.35, y - h + Math.sin(a) * 5, 4 + (i % 3));
  }
  for (let i = 0; i < 6; i++) foam(s, x - w * 1.6 + i * w * 0.65, y + (i % 2), 4);
}
function foam(s: Surface, x: number, y: number, r: number): void {
  s.ellipse(x, y, r + 1, r + 1, P.ink);
  s.ellipse(x, y, r, r, P.foam);
  s.ellipse(x + r * 0.2, y + r * 0.3, r * 0.6, r * 0.6, P.blue4);
  s.ellipse(x - r * 0.1, y - r * 0.1, r * 0.55, r * 0.55, P.white);
}

/** The towering claw-fingered breaker. x is the toe of the wave, moving right. */
function greatWave(s: Surface, x: number, base: number, h: number, t: number): void {
  const p = painterOf(s);
  const f = (a: number, b: number): Pt => [x + a * h, base - b * h];
  const body: Pt[] = [
    f(-2.4, 0), f(-1.9, 0.22), f(-1.4, 0.36), f(-0.95, 0.62), f(-0.62, 0.86), f(-0.28, 1), f(0.06, 1.02), f(0.32, 0.92), f(0.46, 0.76), f(0.48, 0.62),
    f(0.38, 0.7), f(0.22, 0.76), f(0.02, 0.72), f(-0.14, 0.58), f(-0.2, 0.4), f(-0.14, 0.2), f(0.06, 0.06), f(0.3, 0),
  ];
  p.poly(...body).fill({ c: P.blue1, s: P.blue0 }, { sh: 3 });
  // ribs of lighter water following the curl
  const outer = [f(-1.4, 0.3), f(-0.95, 0.56), f(-0.6, 0.8), f(-0.28, 0.93), f(0.05, 0.95), f(0.28, 0.86)];
  const inner = [f(-1.1, 0.02), f(-0.6, 0.08), f(-0.32, 0.3), f(-0.26, 0.52), f(-0.06, 0.72), f(0.2, 0.8)];
  for (let k = 0; k < 6; k++) {
    const u = (k + 0.5 + ((t * 0.02) % 0.2)) / 6;
    s.path(outer.map((o, i): Pt => [o[0] + (inner[i][0] - o[0]) * u, o[1] + (inner[i][1] - o[1]) * u]), k % 2 ? P.blue3 : P.blue4, k % 2 ? 1 : 2);
  }
  // foam claws along the crest
  const crest = body.slice(3, 10);
  for (let i = 0; i < crest.length - 1; i++)
    for (let k = 0; k < 3; k++) {
      const u = k / 3;
      const cx = crest[i][0] + (crest[i + 1][0] - crest[i][0]) * u;
      const cy = crest[i][1] + (crest[i + 1][1] - crest[i][1]) * u;
      const r = h * 0.045 * (0.8 + ((i * 3 + k) % 3) * 0.25);
      if (i > 1) {
        const a = -50 - i * 9 + Math.sin(t * 0.2 + i + k) * 12;
        const o: Pt = [cx, cy];
        p.poly(along(o, a + 90, r, 0), along(o, a, r * 2.6, r * 0.4), along(o, a - 14, r * 4, 0), along(o, a, r * 1.8, -r * 0.5), along(o, a - 90, r, 0)).fill({ c: P.white, s: P.blue4 }, { sh: 1 });
      }
      foam(s, cx, cy, r);
    }
  for (let i = 0; i < 16; i++) foam(s, x - h * 0.4 + i * h * 0.075, base - 2 - Math.abs(Math.sin(t * 0.3 + i * 1.7)) * h * 0.05, h * 0.035 + (i % 3));
  // flung droplets
  for (let i = 0; i < 26; i++) {
    const u = (t * 0.03 + hash(i)) % 1;
    s.rect(x + h * (0.3 + u * 0.5 + hash(i + 9) * 0.2), base - h * (0.95 - u * 0.9 + hash(i + 4) * 0.2), 2, 2, i % 3 ? P.foam : P.blue3);
  }
}

// ---------- fire ----------
const DRAGON = bitmap([
  '..............KK....KK........',
  '.............KgK...KgK........',
  '............KgK..KKgK.........',
  '...KK......KgGK.KgGK..........',
  '..KgKKKKKKKKGKKKGKK...........',
  '.KKggrrrrrrRRKRRRRRKK.........',
  'KgKKrrRRRRRRRRRRRRRRRKKKK.....',
  '.KgKrRRRRRKKKRRRRRRRRRRRRKK...',
  'KKgKRRRRRKWWKKRRRRRRRRRRRRRK..',
  'KgKKRRRRRKWKKRRRRRRRRRRKKRRRK.',
  '.KgKRRRRRRKKRRRRRRRRRRRRKRRRRK',
  'KKgK0RRRRRRRRRRRKKKKKKRRRRRRRK',
  'KgKK0RRRRRRRRKKKWKWKWKKKKKKKK.',
  '.KgK00RRRRRRKqqqqqqqqqqqKWK...',
  '..KgK0RRRRRRKqqqqqqqqqqqqK....',
  '.KKgK00RRRRRRKWKWKWKWKKKK.....',
  '.KgKKK00RRRRRRRRRRRRRRRK......',
  '..KK.K000RRRRRRRRRRRRKK.......',
  '......KK0000RRRRRKKKK.........',
  '........KKKKKKKKK.............',
], 10, 11);

function dragon(s: Surface, t: number): void {
  const p = painterOf(s);
  const head = -40 + t * 4.4;
  const pos = (d: number): Pt => {
    const u = head - d;
    return [u, 104 + Math.sin(u * 0.021 + 0.8) * 46];
  };
  const n = 46;
  for (let i = n; i >= 2; i--) {
    const c = pos(i * 8);
    if (c[0] < -30 || c[0] > W + 30) continue;
    const r = 13 * Math.min(1, (n - i + 4) / 16);
    if (i % 2 === 0) flame(s, c[0], c[1] - r + 4, 20 + (i % 3) * 6, t + i * 9, 6, i);
    p.disc(c, r).fill(i % 2 ? { c: P.red1, s: P.red0 } : { c: P.red2, s: P.red1 }, { sh: 3 });
    s.ellipse(c[0] + 2, c[1] + r * 0.5, r * 0.6, r * 0.32, P.gold2);
    if (i === 12 || i === 26) for (const k of [-1, 1]) p.cap(c, 3.4, [c[0] + 14 * k + 4, c[1] + 22], 2.4).disc([c[0] + 14 * k + 8, c[1] + 24], 3).fill({ c: P.gold1, s: P.gold0 }, { sh: 1 });
  }
  const h = pos(2);
  const a = pos(-6);
  p.stamp(DRAGON, [h[0] - 4, h[1]], (Math.atan2(a[1] - h[1], a[0] - h[0]) * 180) / Math.PI * 0.8, 1.7);
  for (let i = 0; i < 6; i++) flame(s, h[0] + 62 + i * 9, h[1] + 12 + i * 3 + Math.sin(t + i) * 3, 14 + i * 4, t + i * 5, 5, i);
}

// ---------- thunder ----------
function bolt(s: Surface, x: number, y0: number, y1: number, seed: number, big: boolean): void {
  const pts: Pt[] = [[x + (hash(seed) - 0.5) * 60, y0]];
  const n = 7;
  for (let i = 1; i <= n; i++) pts.push([x + (i === n ? 0 : (hash(seed + i * 3) - 0.5) * 34 + (i % 2 ? 9 : -9)), y0 + ((y1 - y0) * i) / n]);
  s.path(pts, P.ink, big ? 8 : 5);
  s.path(pts, P.gold2, big ? 6 : 3);
  s.path(pts, P.white, big ? 3 : 1);
  for (let i = 2; i < n; i += 2) {
    const q: Pt = [pts[i][0] + (hash(seed + i) - 0.5) * 50, pts[i][1] + 22];
    s.path([pts[i], q], P.gold2, 2);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    s.line(x + Math.cos(a) * 6, y1 + Math.sin(a) * 3, x + Math.cos(a) * (15 + hash(seed + i) * 10), y1 + Math.sin(a) * 7, P.gold3);
  }
}

function drums(s: Surface, cx: number, cy: number, t: number, k: number): void {
  const p = painterOf(s);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.02;
    const c: Pt = [cx + Math.cos(a) * 62 * k, cy + Math.sin(a) * 40 * k];
    const beat = (Math.floor(t / 7) + i) % 4 === 0;
    p.disc(c, beat ? 11 : 9).fill({ c: P.red1, s: P.red0 }, { sh: 2 });
    p.disc(c, beat ? 8 : 6.4).fill({ c: beat ? P.white : P.paper, s: P.paper2 }, { sh: 1 });
    for (let j = 0; j < 3; j++) {
      const b = (j / 3) * Math.PI * 2 + a;
      s.ellipse(c[0] + Math.cos(b) * 2.6, c[1] + Math.sin(b) * 2.6, 2, 2, P.ink);
    }
  }
}

const HALO_RAYS = 24;
function rays(s: Surface, cx: number, cy: number, t: number, k: number, c: number): void {
  for (let i = 0; i < HALO_RAYS; i++) {
    const a = (i / HALO_RAYS) * 360 + t * 0.35;
    s.poly([along([cx, cy], a - 2.4, 40, 0), along([cx, cy], a - 3.4, 330 * k, 0), along([cx, cy], a + 3.4, 330 * k, 0), along([cx, cy], a + 2.4, 40, 0)], (x, y) => (dither(x, y, 0.62) ? c : 0));
  }
}

function lotus(s: Surface, x: number, y: number, r: number): void {
  const p = painterOf(s);
  for (const [a, k] of [[160, 0.9], [20, 0.9], [135, 1], [45, 1], [112, 1.05], [68, 1.05], [90, 1.1]]) {
    const o: Pt = [x, y];
    p.poly(along(o, a, 0, r * 0.25), along(o, a, r * 0.6 * k, r * 0.3), along(o, a, r * k, 0), along(o, a, r * 0.6 * k, -r * 0.3), along(o, a, 0, -r * 0.25)).fill({ c: P.pink, s: P.red3, l: P.white }, { sh: 1 });
  }
}

/** Daibutsu: the seated bronze Buddha that fills the sky. */
function buddha(s: Surface, cx: number, base: number, palm: number): void {
  const p = painterOf(s);
  const g = { c: P.gold1, s: P.gold0, l: P.gold2 };
  const f = (x: number, y: number): Pt => [cx + x, base - y];
  // lotus throne
  for (let i = -5; i <= 5; i++) p.poly(f(i * 14 - 10, 4), f(i * 14 - 8, 16), f(i * 14, 25), f(i * 14 + 8, 16), f(i * 14 + 10, 4)).fill({ c: P.pink, s: P.red3 }, { sh: 2 });
  // crossed legs, torso, robe
  p.cap(f(-44, 26), 15, f(44, 26), 15).fill(g, { sh: 3, folds: [[f(-40, 22), f(6, 32)], [f(42, 22), f(-4, 34)], [f(-20, 14), f(24, 16)]], foldC: P.gold0 });
  p.poly(f(-37, 32), f(37, 32), f(44, 62), f(34, 86), f(12, 95), f(-12, 95), f(-34, 86), f(-44, 62)).fill(g, { sh: 4, folds: [[f(-32, 84), f(8, 38)], [f(-24, 88), f(16, 44)], [f(-14, 92), f(24, 52)], [f(-38, 70), f(-4, 34)]], foldC: P.gold0 });
  p.poly(f(4, 92), f(22, 84), f(14, 60), f(-2, 78)).fill({ c: P.gold2, s: P.gold1 }, { sh: 1 });
  // left arm resting
  p.cap(f(-38, 78), 11, f(-46, 50), 10).cap(f(-46, 50), 10, f(-14, 34), 8).fill(g, { sh: 3 });
  p.cap(f(-12, 35), 6, f(8, 35), 5).fill({ c: P.gold2, s: P.gold1 }, { sh: 1 });
  // head
  p.cap(f(0, 92), 11, f(0, 104), 11).fill({ c: P.gold2, s: P.gold1 });
  for (const k of [-1, 1]) p.cap(f(21 * k, 122), 4, f(20 * k, 106), 4).fill({ c: P.gold2, s: P.gold1 }, { sh: 1 });
  p.cap(f(0, 118), 19, f(0, 126), 20).fill({ c: P.gold2, s: P.gold1, l: P.gold3 }, { sh: 3 });
  p.poly(f(-21, 126), f(-14, 135), f(0, 137), f(14, 135), f(21, 126), f(19, 141), f(9, 150), f(7, 157), f(0, 160), f(-7, 157), f(-9, 150), f(-19, 141)).fill({ c: P.blue1, s: P.blue0, pat: (u, v) => ((u >> 1) % 2 === (v >> 1) % 2 ? P.blue2 : 0) }, { sh: 1 });
  s.ellipse(...f(0, 131), 2.4, 2.4, P.white);
  for (const k of [-1, 1]) {
    s.path([f(k * 4, 128), f(k * 9, 129), f(k * 15, 126)], P.gold0, 2);
    s.path([f(k * 4, 121), f(k * 9, 119), f(k * 15, 121)], P.ink, 2);
  }
  s.path([f(1, 122), f(3, 114), f(-1, 113)], P.gold0);
  s.path([f(-6, 108), f(0, 107), f(6, 108)], P.red0, 2);
  // raised palm, thrust forward as it strikes
  const k = 1 + palm * 1.9;
  const h = f(48 + palm * 8, 84 - palm * 24);
  p.cap(f(38, 78), 11, f(52, 56), 10).cap(f(52, 56), 10, h, 9 * k * 0.8).fill(g, { sh: 3 });
  const hand = { c: P.gold2, s: P.gold1, l: P.gold3 };
  for (const [i, L] of [[-6, 15], [-2, 18], [2, 18], [6, 15]]) p.cap([h[0] + i * k, h[1] - 6 * k], 2.3 * k, [h[0] + i * 1.1 * k, h[1] - L * k], 2 * k).fill(hand, { sh: 1 });
  p.cap([h[0] - 8 * k, h[1] + 1 * k], 2.4 * k, [h[0] - 12 * k, h[1] - 7 * k], 2 * k).fill(hand, { sh: 1 });
  p.cap([h[0], h[1] - 2 * k], 8.4 * k, [h[0], h[1] + 4 * k], 7 * k).fill(hand, { sh: 2 });
  s.ring(h[0], h[1], 4.4 * k, P.red1, k > 1.6 ? 2 : 1);
}

/** Behind the actors: sky phenomena and giants. */
export function spellBack(s: Surface, sp: Spell, cam: number): void {
  const t = sp.t;
  if (sp.kind === 'water' && sp.tier === 3 && t > 26) greatWave(s, -160 + (t - 26) * 4.6, 206, 168 * clamp01((t - 20) / 40), t);
  if (sp.kind === 'thunder') {
    const cx = sp.x - cam;
    if (sp.tier >= 3 && sp.tier <= 4 && t > 16) drums(s, W / 2, 62, t, clamp01((t - 16) / 22));
    if (sp.tier === 5 && t > 20) rays(s, W / 2, 70, t, clamp01((t - 20) / 30), P.gold2);
    if (sp.tier === 6) {
      const u = clamp01((t - 24) / 54);
      if (t > 40) rays(s, W / 2, 70, t, clamp01((t - 40) / 40), P.gold2);
      if (t > 50) {
        s.ring(W / 2, 74, 62, P.gold3, 3);
        s.ring(W / 2, 74, 56, P.red1, 2);
      }
      const palm = t > 104 ? clamp01((t - 104) / 12) : 0;
      buddha(s, W / 2, 196 + (1 - u) * 190, palm);
    }
    void cx;
  }
}

/** In front of the actors. */
export function spellFront(s: Surface, sp: Spell, cam: number, targets: [number, number][]): void {
  const t = sp.t;
  const spots: [number, number][] = [...targets];
  for (let i = 0; spots.length < 4 + sp.tier * 2; i++) spots.push([24 + hash(sp.seed + i * 7) * (W - 48), 148 + hash(sp.seed + i * 13) * 52]);
  if (sp.kind === 'water') {
    if (sp.tier === 1) spots.slice(0, 5).forEach(([x, y], i) => {
      const u = (t - 34 - i * 5) / 44;
      if (u > 0 && u < 1) geyser(s, x, y + 3, Math.sin(u * Math.PI) * 92, t);
    });
    if (sp.tier === 2 && t > 30) {
      for (const [k, z] of [[0, 160], [1, 182], [2, 206]]) {
        const x = -70 + (t - 30 - k * 7) * 6.4;
        greatWave(s, x, z, 62 * clamp01((t - 24 - k * 7) / 16), t + k * 20);
      }
    }
    if (sp.tier === 3 && t > 92) for (let i = 0; i < 8; i++) {
      const u = ((t - 92) / 50 + hash(i)) % 1;
      geyser(s, hash(i + sp.seed) * W, 210, Math.sin(u * Math.PI) * 70, t);
    }
  } else if (sp.kind === 'fire') {
    if (sp.tier === 1) spots.slice(0, 6).forEach(([x, y], i) => {
      const u = (t - 34 - i * 5) / 46;
      if (u > 0 && u < 1) flame(s, x, y + 3, Math.sin(u * Math.PI) * 74, t, 15, i);
    });
    if (sp.tier === 2) for (let i = 0; i < 15; i++) {
      const u = (t - 32 - i * 2.4) / 48;
      if (u > 0 && u < 1) flame(s, 6 + i * 27, 206 - (i % 3) * 20, Math.sin(u * Math.PI) * 108, t, 19, i);
    }
    if (sp.tier === 3) for (let i = 0; i < 22; i++) {
      const u = (t - 24 - hash(i) * 66) / 26;
      const gx = hash(i + 40) * W;
      const gy = 146 + hash(i + 80) * 60;
      if (u > 0 && u < 1) {
        const x = gx - (1 - u) * 90;
        const y = gy - (1 - u) * 210;
        for (let k = 5; k >= 0; k--) s.ellipse(x - k * 5, y - k * 11, 7 - k, 7 - k, [P.white, P.gold2, P.gold2, P.red2, P.red1, P.red0][k]);
      } else if (u >= 1 && u < 2.1) flame(s, gx, gy, Math.sin(((u - 1) / 1.1) * Math.PI) * 52, t, 15, i);
    }
    if (sp.tier === 4) {
      if (t > 40) for (let i = 0; i < 13; i++) {
        const u = (t - 50 - i * 6) / 60;
        if (u > 0 && u < 1) flame(s, 10 + i * 30, 208 - (i % 3) * 18, Math.sin(u * Math.PI) * 66, t, 17, i);
      }
      if (t > 24) dragon(s, t - 24);
    }
  } else {
    const every = [0, 14, 13, 11, 9, 14, 14][sp.tier];
    const from = [0, 40, 38, 38, 36, 56, 116][sp.tier];
    const n = [0, 1, 2, 3, 5, 2, 3][sp.tier];
    const until = SPELLS.thunder[sp.tier - 1].dur - 14;
    if (t >= from && t < until && (t - from) % every < every - 3) {
      const b = Math.floor((t - from) / every);
      for (let i = 0; i < n; i++) {
        const [x, y] = spots[(b * n + i) % spots.length];
        bolt(s, x, -6, y, sp.seed + b * 31 + i * 7, sp.tier > 2);
      }
    }
    if (sp.tier >= 5) for (let i = 0; i < 16; i++) {
      const u = (t * 0.008 + hash(i)) % 1;
      if (t > 40) lotus(s, (hash(i + 5) * W + Math.sin(t * 0.03 + i) * 14) % W, u * 230 - 10, 5 + (i % 3) * 2);
    }
    if (sp.tier === 6 && t > 116 && (t - 116) % 14 < 9) {
      const r = ((t - 116) % 14) * 22;
      s.ring(W / 2 + 56, 136, r + 10, P.gold3, 3, 0.7);
    }
  }
}
