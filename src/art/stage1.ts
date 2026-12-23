import { P } from '../gfx/palette.ts';
import { Painter } from '../gfx/rig.ts';
import { Surface, dither, rng } from '../gfx/surface.ts';
import type { Pt } from '../gfx/surface.ts';
import {
  VH, VW, bambooFence, banner, boat, castleGate, clouds, flame, fuji, gradient, grain, grass, hills, house, lantern,  pine, sea, smoke, stoneWall, torii,
} from './scenery.ts';

export interface Layer {
  s: Surface;
  f: number; // parallax factor
}
export interface StageArt {
  back: Layer[]; // drawn far to near; the last one has f = 1 and holds the ground
  front: Layer[];
  /** animated extras between the ground layer and the actors */
  live(s: Surface, cam: number, t: number): void;
  /** weather, drawn over everything */
  over?(s: Surface, cam: number, t: number): void;
}

export const S1_LEN = 2700;
/** river crossing: inside this range only the bridge deck can be walked on */
export const BRIDGE = { x0: 1330, x1: 1730, z0: 148, z1: 192 };
const G = 126; // top edge of the ground

const FIRES: [number, number, number][] = [
  [1905, 74, 40], [1950, 66, 50], [1972, 70, 34], [2130, 84, 44], [2170, 70, 40], [1880, 126, 18], [2060, 127, 22], [2215, 126, 16],
];

export function stage1(): StageArt {
  const w = (f: number) => Math.ceil(VW + (S1_LEN - VW) * f);

  // sky
  const sky = new Surface(w(0.03), VH);
  gradient(sky, [[0, P.blue1], [26, P.blue2], [58, P.blue4], [82, P.paper], [104, P.pink], [130, P.red3]]);
  sky.rect(0, 130, sky.w, 90, P.red3);
  for (const [r, k] of [[34, 0.25], [27, 0.5], [21, 0.8]]) sky.ellipse(292, 66, r, r, (x, y) => (dither(x, y, k) ? P.gold3 : 0));
  sky.ellipse(292, 66, 14, 14, P.white);
  const r0 = rng(4);
  clouds(sky, 250, 66, 110, r0);
  clouds(sky, -20, 30, 130, r0);
  clouds(sky, 150, 18, 90, r0);
  clouds(sky, 380, 34, 90, r0);

  // Fuji and the sea
  const far = new Surface(w(0.09), VH);
  const pf = new Painter(far);
  fuji(pf, 150, 112, 78, { c: P.blue2, s: P.blue1 }, P.white, P.blue4);
  const r1 = rng(9);
  clouds(far, 40, 92, 150, r1);
  clouds(far, 180, 99, 170, r1);
  clouds(far, 400, 90, 150, r1);
  const water = new Surface(far.w, VH);
  sea(water, 106, VH, rng(3));
  far.blit(water, 0, 0);
  const seaP = new Painter(far);
  boat(seaP, 92, 119, 0.7);
  boat(seaP, 262, 116, 0.5);
  boat(seaP, 330, 121, 0.8);
  grain(far, 2);

  // headlands
  const mid = new Surface(w(0.24), VH);
  const hl = new Surface(mid.w, VH);
  hills(hl, 128, 44, P.pine2, P.pine1, P.blue4, rng(12), 0.012);
  for (let x = 0; x < mid.w; x++) {
    // land rises out of the sea and sinks again
    const k = Math.sin(x * 0.0085 + 3.9);
    if (k > -0.35) for (let y = 0; y < VH; y++) {
      const v = hl.get(x, y - Math.round(Math.max(0, 0.35 - k) * 46) + 0);
      if (v) mid.px(x, y, v);
    }
  }
  grain(mid, 3);

  // near tree line and roofs
  const near = new Surface(w(0.55), VH);
  const pn = new Painter(near);
  const r3 = rng(21);
  for (let x = -20; x < near.w; x += 34 + Math.floor(r3() * 46)) {
    if (x > 700 && x < 910) continue; // open water behind the bridge
    if (r3() < 0.24) house(pn, x, 130, 62, { roof: { c: P.gray1, s: P.gray0, pat: (u, v) => (v % 4 === 0 || (u + v) % 6 === 0 ? P.gray0 : 0) }, wall: { c: P.paper2, s: P.paper3 }, lit: true });
    else pine(pn, x, 130, 50 + r3() * 34, (r3() - 0.5) * 30, r3, true);
  }
  // veil the whole layer in dawn haze so that actors stand out
  for (let y = 0; y < VH; y++) for (let x = 0; x < near.w; x++) {
    const i = y * near.w + x;
    if (near.data[i] && dither(x, y, 0.1 + Math.max(0, (y - 88) / 90))) near.data[i] = P.blue4;
  }

  // ground
  const g = new Surface(S1_LEN, VH);
  const p = new Painter(g);
  const r = rng(77);
  const gnd = new Surface(S1_LEN, VH);
  gradient(gnd, [[G, P.moss], [G + 7, P.paper3], [G + 26, P.paper2], [VH - 14, P.paper2], [VH + 20, P.brown3]]);
  for (let x = 0; x < S1_LEN; x++) {
    const river = x > BRIDGE.x0 - 6 && x < BRIDGE.x1 + 6;
    if (river) continue;
    const e = G + Math.round(Math.sin(x * 0.05) * 1.2 + Math.sin(x * 0.013) * 1.5);
    for (let y = e; y < VH; y++) g.data[y * S1_LEN + x] = y === e ? P.pine1 : gnd.data[y * S1_LEN + x];
  }
  // wheel ruts, pebbles, grass
  for (let i = 0; i < 520; i++) {
    const x = Math.floor(r() * S1_LEN);
    const y = G + 14 + Math.floor(r() * 74);
    if (!g.get(x, y) || !g.get(x + 14, y)) continue;
    const k = r();
    if (k < 0.55) g.rect(x, y, 4 + r() * 12, 1, P.paper3);
    else if (k < 0.8) {
      g.rect(x, y, 3, 2, P.gray2);
      g.rect(x, y + 2, 3, 1, P.brown2);
    } else grass(g, x, y, r, P.pine2);
  }
  for (let x = 0; x < S1_LEN; x += 4 + Math.floor(r() * 14)) if (g.get(x, G + 4) && (x < 1860 || x > 2240)) grass(g, x, G + 3, r, r() < 0.5 ? P.pine1 : P.pine2);

  // broken, earthy ground
  const re = rng(8);
  for (let i = 0; i < 5200; i++) {
    const x = Math.floor(re() * S1_LEN);
    const y = G + 9 + Math.floor(re() * 80);
    if (!g.get(x, y) || !g.get(x + 5, y)) continue;
    g.rect(x, y, 2 + re() * 4, 1, re() < 0.5 ? P.paper3 : re() < 0.5 ? P.paper : P.brown3);
  }

  // --- fishing village
  house(p, 34, G + 5, 96, { noren: P.blue1 });
  bambooFence(p, 146, 236, G + 5, 22);
  pine(p, 268, G + 7, 104, 26, r);
  banner(p, 330, G + 6, 74, { c: P.blue1, s: P.blue0 }, P.white);
  house(p, 392, G + 4, 110, { noren: P.red1, wall: { c: P.paper2, s: P.paper3 } });
  // drying nets
  for (let i = 0; i < 4; i++) p.poly([530 + i * 22, G + 4], [532 + i * 22, G + 4], [532 + i * 22, G - 28], [530 + i * 22, G - 28]).fill({ c: P.brown2, s: P.brown1 }, { sh: 0 });
  for (let x = 530; x < 598; x++) for (let y = G - 26; y < G - 6 + Math.sin((x - 530) * 0.28) * 4; y++) if ((x + y) % 5 === 0 || (x - y + 500) % 5 === 0) g.px(x, y, P.blue0);
  pine(p, 660, G + 6, 96, -30, r);
  bambooFence(p, 700, 770, G + 5, 20);

  // --- shrine approach
  for (const x of [842, 960, 1078, 1196]) lantern(p, x, G + 6);
  torii(p, 880, G + 6, 62, 84);
  torii(p, 1112, G + 6, 62, 84);
  pine(p, 1016, G + 6, 112, 18, r);
  pine(p, 1258, G + 6, 90, -24, r);
  // stone slabs
  for (let i = 0; i < 12; i++) {
    const x = 850 + i * 34;
    p.poly([x, 158], [x + 28, 158], [x + 25, 168], [x - 4, 168]).fill({ c: P.gray3, s: P.gray2 }, { sh: 1 });
    p.poly([x - 8, 172], [x + 22, 172], [x + 18, 184], [x - 13, 184]).fill({ c: P.gray3, s: P.gray2 }, { sh: 1 });
  }

  // --- the bridge
  const { x0, x1, z0, z1 } = BRIDGE;
  const riv = new Surface(x1 - x0 + 14, VH);
  gradient(riv, [[G - 2, P.blue3], [G + 24, P.blue2], [VH, P.blue1]]);
  const rr = rng(5);
  for (let y = G + 4; y < VH; y += 6) for (let x = 0; x < riv.w; x += 14 + Math.floor(rr() * 26)) {
    const L = 8 + rr() * 18;
    riv.rect(x, y, L, 1, P.blue4);
    riv.rect(x + 3, y + 1, L * 0.6, 1, P.blue1);
  }
  g.blit(riv, x0 - 7, 0);
  g.rect(x0 - 7, 0, riv.w, G - 2, 0);
  for (const [bx, d] of [[x0 - 7, 1], [x1 + 7, -1]]) {
    for (let y = G - 2; y < VH; y += 7) p.poly([bx - 7 * d, y], [bx + (3 + ((y * 5) % 4)) * d, y + 1], [bx + (4 + ((y * 3) % 4)) * d, y + 8], [bx - 7 * d, y + 8]).fill({ c: P.gray1, s: P.gray0, l: P.gray2 }, { sh: 1 });
  }
  // piles, deck, rails
  for (let x = x0 + 26; x < x1; x += 58) p.poly([x, z1], [x + 7, z1], [x + 7, VH], [x, VH]).fill({ c: P.brown1, s: P.brown0 }, { sh: 1 });
  p.poly([x0 - 14, z0 - 5], [x1 + 14, z0 - 5], [x1 + 14, z1 + 5], [x0 - 14, z1 + 5]).fill({ c: P.brown3, s: P.brown2 }, { sh: 1 });
  for (let x = x0 - 14; x < x1 + 14; x += 9) {
    g.line(x + 3, z0 - 5, x, z1 + 4, P.brown2);
    if ((x * 13) % 5 === 0) g.rect(x + 4, z0 + 9 + ((x * 7) % 26), 4, 1, P.brown1);
  }
  p.poly([x0 - 14, z1 + 5], [x1 + 14, z1 + 5], [x1 + 14, z1 + 11], [x0 - 14, z1 + 11]).fill({ c: P.brown1, s: P.brown0 }, { sh: 1 });
  const rail = (y: number, h: number) => {
    p.poly([x0 - 14, y - h * 0.5], [x1 + 14, y - h * 0.5], [x1 + 14, y - h * 0.5 - 2.5], [x0 - 14, y - h * 0.5 - 2.5]).fill({ c: P.red1, s: P.red0 }, { sh: 0 });
    p.poly([x0 - 16, y - h], [x1 + 16, y - h], [x1 + 16, y - h - 4], [x0 - 16, y - h - 4]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 1 });
    for (let x = x0 - 12; x <= x1 + 12; x += 53) {
      p.poly([x - 2.6, y], [x + 2.6, y], [x + 2.6, y - h - 7], [x - 2.6, y - h - 7]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 1 });
      p.disc([x, y - h - 9], 3).fill({ c: P.gold2, s: P.gold1 }, { sh: 1 });
    }
  };
  rail(z0 - 4, 18);

  // --- the burning post town
  pine(p, 1790, G + 6, 92, 22, r);
  house(p, 1880, G + 5, 104, { burnt: true, lit: true, roof: { c: P.brown1, s: P.brown0, pat: (u, v) => ((u + v * 2) % 7 === 0 ? P.red1 : 0) } });
  bambooFence(p, 2010, 2060, G + 5, 16);
  house(p, 2092, G + 5, 112, { burnt: true, noren: P.red0, roof: { c: P.brown1, s: P.brown0, pat: (u, v) => ((u + v * 2) % 7 === 0 ? P.red1 : 0) } });
  for (let i = 0; i < 40; i++) g.rect(1860 + r() * 380, G + 12 + r() * 72, 2 + r() * 5, 1, r() < 0.5 ? P.ink2 : P.gray0);

  // --- the gate
  const gy = G + 8;
  stoneWall(p, 2262, 2440, gy - 62, gy, r);
  stoneWall(p, 2588, 2720, gy - 62, gy, r);
  for (const [a, b] of [[2262, 2440], [2588, 2720]]) {
    p.poly([a + 4, gy - 62], [b - 4, gy - 62], [b - 4, gy - 84], [a + 4, gy - 84]).fill({ c: P.white, s: P.gray3 });
    for (let x = a + 18; x < b - 12; x += 26) p.poly([x, gy - 68], [x + 6, gy - 68], [x + 3, gy - 76]).fill({ c: P.ink2, s: P.ink }, { sh: 0 });
  }
  const roofs: Pt[] = [[2262, 2440], [2588, 2720]];
  for (const [a, b] of roofs) {
    p.poly([a - 4, gy - 80], [b + 4, gy - 80], [b - 2, gy - 92], [a + 2, gy - 92]).fill({ c: P.ink2, s: P.ink, l: P.gray1, pat: (u) => (u % 5 === 0 ? P.ink : 0) }, { sh: 1 });
  }
  castleGate(p, 2440, gy);
  for (const x of [2300, 2388, 2612]) banner(p, x, gy + 2, 82, { c: P.red1, s: P.red0 }, P.gold2);
  lantern(p, 2428, gy + 3);
  lantern(p, 2602, gy + 3);
  grain(g, 5, 0.008);

  // foreground: bridge front rail plus dark pine boughs and grasses
  const fr = new Surface(S1_LEN, VH);
  const frp = new Painter(fr);
  const railF = (y: number) => {
    for (let x = x0 - 12; x <= x1 + 12; x += 106) {
      frp.poly([x - 3, VH], [x + 3, VH], [x + 3, y], [x - 3, y]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 1 });
      frp.disc([x, y - 3], 3.6).fill({ c: P.gold2, s: P.gold1 }, { sh: 1 });
    }
    frp.poly([x0 - 18, y + 9], [x1 + 18, y + 9], [x1 + 18, y + 5], [x0 - 18, y + 5]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 1 });
  };
  railF(200);

  const f2 = new Surface(w(1.3), VH);
  const pf2 = new Painter(f2);
  const r6 = rng(31);
  for (const x of [210, 900, 1500, 2330]) {
    for (let i = 0; i < 4; i++) {
      const cx = x + i * 24;
      for (let k = 0; k < 4; k++) pf2.disc([cx + k * 8, -4 + Math.sin(i * 2 + k) * 4], 9 - Math.abs(k - 1.5) * 2);
      pf2.fill({ c: P.pine0, s: P.night, pat: (u, v) => ((u * 3 + v * 5) % 11 === 0 ? P.pine1 : 0) }, { sh: 1 });
    }
  }
  for (let x = 40; x < f2.w; x += 190 + Math.floor(r6() * 260)) for (let i = 0; i < 9; i++) {
    if (x > 1600 && x < 2300) break; // nothing grows on the bridge
    const h = 8 + r6() * 13;
    f2.line(x + i * 3, VH, x + i * 3 + (i - 4) * 1.4, VH - h, i % 3 ? P.pine0 : P.pine1, 2);
  }

  return {
    back: [{ s: sky, f: 0.03 }, { s: far, f: 0.09 }, { s: mid, f: 0.24 }, { s: near, f: 0.55 }, { s: g, f: 1 }],
    front: [{ s: fr, f: 1 }, { s: f2, f: 1.3 }],
    live(s, cam, t) {
      // glints drifting on the river
      if (cam + VW > x0 && cam < x1) for (let i = 0; i < 22; i++) {
        const y = [132, 137, 141, 206, 210, 214][i % 6];
        const x = x0 + ((i * 53 + t * (0.2 + (i % 3) * 0.1)) % (x1 - x0 - 12));
        s.rect(x - cam, y, 7 + (i % 4) * 2, 1, P.foam);
      }
      for (const [x, y, h] of FIRES) {
        const sx = x - cam;
        if (sx < -90 || sx > VW + 40) continue;
        if (h > 30) smoke(s, sx, y - h * 0.7, t + x);
        flame(s, sx, y, h, t, h * 0.36, x);
        if (h > 30) flame(s, sx + 12, y + 3, h * 0.6, t, h * 0.24, x + 2);
      }
    },
  };
}
