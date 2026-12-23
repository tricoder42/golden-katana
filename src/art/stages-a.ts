// Stages 2 to 5: bamboo forest, harbour, autumn shrine, snow pass.
import { P } from '../gfx/palette.ts';
import { Painter } from '../gfx/rig.ts';
import { Surface, dither, rng } from '../gfx/surface.ts';
import type { Pt } from '../gfx/surface.ts';
import { VH, VW, banner, boat, clouds, fuji, gradient, grain, grass, hills, lantern, torii } from './scenery.ts';
import {
  G, bamboo, bambooLeaves, brazier, deck, embers, hall, haze, jizo, layer, leaves, ledge, paperLantern, peaks, rock, slabs, snowfall, strokes, tree,
} from './scenery2.ts';
import type { StageArt } from './stage1.ts';

export interface Gap {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** Uneven ground with a dark top edge; leaves the gaps empty. */
export function land(len: number, stops: [number, number][], edge: number, gaps: Gap[] = [], wob = 1.4): Surface {
  const g = new Surface(len, VH);
  const src = new Surface(len, VH);
  gradient(src, stops);
  for (let x = 0; x < len; x++) {
    if (gaps.some((q) => x > q.x0 - 6 && x < q.x1 + 6)) continue;
    const e = G + Math.round(Math.sin(x * 0.05) * wob + Math.sin(x * 0.013) * wob);
    for (let y = e; y < VH; y++) g.data[y * len + x] = y === e ? edge : src.data[y * len + x];
  }
  return g;
}

// ------------------------------------------------------------ 2: the bamboo sea
export const S2 = { len: 2560, gorge: { x0: 1400, x1: 1720, z0: 150, z1: 188 } as Gap };
export function stage2(): StageArt {
  const { len, gorge } = S2;
  const sky = layer(len, 0.02);
  gradient(sky, [[0, P.moss2], [50, P.gold3], [100, P.foam], [VH, P.moss2]]);
  for (let i = 0; i < 9; i++) {
    // shafts of light
    const x = 20 + i * 52;
    sky.poly([[x + 60, 0], [x + 84, 0], [x + 20, VH], [x - 20, VH]], (a, b) => (dither(a, b, 0.3) ? P.white : 0));
  }
  const far = layer(len, 0.12);
  const pf = new Painter(far);
  const r = rng(22);
  for (let x = -4; x < far.w; x += 7 + r() * 9) bamboo(pf, x, 3, 150, { c: P.moss, s: P.moss }, P.moss2, (r() - 0.5) * 14);
  haze(far, P.moss2, 0.35, 60, 90);
  const mid = layer(len, 0.3);
  const pm = new Painter(mid);
  for (let x = 0; x < mid.w; x += 15 + r() * 20) bamboo(pm, x, 5, 150, { c: P.moss, s: P.pine2, l: P.moss2 }, P.pine1, (r() - 0.5) * 18);
  for (let x = 0; x < mid.w; x += 26) bambooLeaves(mid, x, 8 + r() * 30, 9, r, P.pine2, P.moss);
  haze(mid, P.moss2, 0.12, 80, 60);
  const near = layer(len, 0.6);
  const pn = new Painter(near);
  for (let x = 10; x < near.w; x += 34 + r() * 48) bamboo(pn, x, 8, 140, { c: P.pine2, s: P.pine1, l: P.moss }, P.pine0, (r() - 0.5) * 16);
  for (let x = 0; x < near.w; x += 30) bambooLeaves(near, x, 2 + r() * 26, 12, r, P.pine1, P.pine2);
  for (let x = 0; x < near.w; x += 4) grass(near, x, 132, r, P.pine1);

  const g = land(len, [[G, P.pine1], [G + 9, P.pine2], [G + 16, P.paper3], [G + 40, P.paper2], [VH - 20, P.paper3], [VH + 10, P.pine1]], P.pine0, [gorge]);
  const p = new Painter(g);
  strokes(g, r, 4600, [P.paper3, P.paper, P.moss, P.brown3], G + 14);
  strokes(g, r, 900, [P.pine2, P.moss], G + 5);
  for (let x = 0; x < len; x += 3 + r() * 8) if (g.get(x, G + 5)) grass(g, x, G + 5, r, r() < 0.5 ? P.pine1 : P.pine2);
  const thick = (x: number, n: number) => {
    for (let i = 0; i < n; i++) bamboo(p, x + i * 16 + (i % 2) * 5, 10, G + 6 + (i % 3) * 2, { c: P.moss, s: P.pine2, l: P.moss2 }, P.pine1, (r() - 0.5) * 12);
    bambooLeaves(g, x + n * 8, 10, 22, r, P.pine1, P.pine2);
  };
  for (const [x, n] of [[24, 3], [196, 2], [420, 4], [640, 2], [860, 3], [1060, 2], [1250, 4], [1820, 3], [2010, 2], [2130, 3]]) thick(x, n);
  for (const x of [120, 150, 180, 770, 800, 830, 1180]) jizo(p, x, G + 7);
  for (const x of [330, 560, 1000, 1330, 1790, 2200]) lantern(p, x, G + 8);
  for (const [x, w] of [[290, 40], [720, 54], [950, 36], [1960, 60], [2100, 44]]) rock(p, x, G + 9, w, w * 0.55, { c: P.gray1, s: P.gray0, l: P.moss }, r);
  slabs(g, 880, 1130, 152, P.gray2, P.gray1, P.gray0);
  // the gorge and its rope bridge
  const gg = new Surface(gorge.x1 - gorge.x0 + 14, VH);
  gradient(gg, [[G - 30, P.moss2], [G, P.pine2], [G + 40, P.pine0], [VH, P.night]]);
  for (let i = 0; i < 26; i++) bambooLeaves(gg, r() * gg.w, 130 + r() * 80, 6, r, P.pine1, P.pine0);
  g.blit(gg, gorge.x0 - 7, 0);
  g.rect(gorge.x0 - 7, 0, gg.w, G - 6, 0);
  ledge(p, gorge.x0 - 7, gorge.x1 + 7, { c: P.brown2, s: P.brown1, l: P.moss }, r);
  deck(p, gorge.x0 - 14, gorge.x1 + 14, gorge.z0, gorge.z1, { c: P.paper2, s: P.paper3 }, P.brown1);
  for (let x = gorge.x0 - 10; x < gorge.x1 + 14; x += 24) p.poly([x, gorge.z0 - 4], [x + 3, gorge.z0 - 4], [x + 3, gorge.z0 - 24], [x, gorge.z0 - 24]).fill({ c: P.brown2, s: P.brown1 }, { sh: 0 });
  for (const k of [22, 12]) for (let x = gorge.x0 - 10; x < gorge.x1 + 12; x++) g.rect(x, gorge.z0 - k + Math.abs(Math.sin((x - gorge.x0 + 10) / 24 * Math.PI)) * 3, 1, 2, P.paper3);
  // the shrine of the hollow men
  hall(p, len - 300, G + 6, 170, { dark: true, wall: { c: P.brown2, s: P.brown1 } });
  torii(p, len - 372, G + 8, 44, 70);
  for (const x of [len - 322, len - 108]) lantern(p, x, G + 9);
  thick(len - 80, 4);
  grain(g, 6, 0.008);

  const f = layer(len, 1.35);
  const ff = new Painter(f);
  for (let x = 120; x < f.w; x += 420 + r() * 260) {
    bamboo(ff, x, 15, VH, { c: P.pine1, s: P.pine0 }, P.night, 20);
    bambooLeaves(f, x + 20, 4, 24, r, P.pine0, P.pine1);
  }
  return {
    back: [{ s: sky, f: 0.02 }, { s: far, f: 0.12 }, { s: mid, f: 0.3 }, { s: near, f: 0.6 }, { s: g, f: 1 }],
    front: [{ s: new Surface(1, 1), f: 1 }, { s: f, f: 1.35 }],
    live() {},
    over: (s, cam, t) => leaves(s, cam, t, 20, [P.moss2, P.moss, P.gold2]),
  };
}

// ------------------------------------------------------------ 3: the black ship
export const S3 = { len: 2640, pier: { x0: 420, x1: 1130, z0: 146, z1: 190 } as Gap, ship: 1210 };
export function stage3(): StageArt {
  const { len, pier, ship } = S3;
  const r = rng(33);
  const sky = layer(len, 0.02);
  gradient(sky, [[0, P.plum0], [30, P.plum1], [58, P.red1], [84, P.red3], [106, P.gold3], [VH, P.red3]]);
  for (const [q, k] of [[34, 0.3], [27, 0.6]]) sky.ellipse(120, 96, q, q, (x, y) => (dither(x, y, k) ? P.gold3 : 0));
  sky.ellipse(120, 96, 20, 20, P.white);
  for (let i = 0; i < 16; i++) sky.rect(r() * 380 - 30, 34 + i * 4, 50 + r() * 90, 1 + (i % 2), i % 3 ? P.plum2 : P.red2);
  const far = layer(len, 0.06);
  gradient(far, [[108, P.red3], [118, P.plum2], [150, P.plum1], [VH, P.blue0]]);
  for (let i = 0; i < 260; i++) far.rect(r() * far.w, 109 + r() * 36, 3 + r() * 9, 1, r() < 0.5 ? P.gold3 : P.red2);
  const pfar = new Painter(far);
  peaks(far, 108, 24, 40, P.plum1, P.plum0, null, rng(5));
  gradient(far, [[108, P.red3], [118, P.plum2], [150, P.plum1], [VH, P.blue0]]);
  for (let i = 0; i < 260; i++) far.rect(r() * far.w, 109 + r() * 36, 3 + r() * 9, 1, r() < 0.5 ? P.gold3 : P.red2);
  for (const [x, k] of [[60, 0.6], [210, 0.8], [330, 0.5], [420, 0.9]]) boat(pfar, x, 116, k);
  const mid = layer(len, 0.4);
  const pm = new Painter(mid);
  // moored junks
  for (const x of [330, 560, 800, 1020]) {
    pm.poly([x - 60, 112], [x + 62, 106], [x + 48, 136], [x - 46, 136]).fill({ c: P.brown1, s: P.brown0 }, { sh: 1 });
    for (const [q, h] of [[-26, 70], [16, 88]]) {
      pm.poly([x + q, 112], [x + q + 3, 112], [x + q + 3, 112 - h], [x + q, 112 - h]).fill({ c: P.brown1, s: P.brown0 }, { sh: 0 });
      pm.poly([x + q - 18, 108 - h], [x + q + 20, 104 - h], [x + q + 24, 92], [x + q - 20, 96]).fill({ c: P.red1, s: P.red0, pat: (_u, v) => (v % 10 === 0 ? P.plum0 : 0) }, { sh: 1 });
    }
  }
  haze(mid, P.red3, 0.18, 70, 90);
  const g = new Surface(len, VH);
  const p = new Painter(g);
  // dark evening water below everything
  gradient(g, [[G - 2, P.plum1], [G + 20, P.blue0], [VH, P.night]]);
  for (let y = G + 3; y < VH; y += 5) for (let x = r() * 20; x < len; x += 18 + r() * 34) g.rect(x, y, 6 + r() * 16, 1, r() < 0.35 ? P.red2 : P.blue1);
  // quay
  const quay = land(pier.x0 + 10, [[G, P.gray1], [G + 10, P.paper3], [VH, P.brown2]], P.ink2);
  slabs(quay, 0, pier.x0 + 2, G + 8, P.paper3, P.brown3, P.brown1);
  g.blit(quay, 0, 0);
  for (let y = G; y < VH; y += 8) p.poly([pier.x0 - 4, y], [pier.x0 + 9, y], [pier.x0 + 8, y + 9], [pier.x0 - 4, y + 9]).fill({ c: P.gray1, s: P.gray0 }, { sh: 1 });
  const barrel = (x: number, y: number) => {
    p.poly([x - 8, y], [x + 8, y], [x + 10, y - 10], [x + 8, y - 21], [x - 8, y - 21], [x - 10, y - 10]).fill({ c: P.brown3, s: P.brown2, pat: (u) => (u % 5 === 0 ? P.brown2 : 0) }, { sh: 1 });
    g.rect(x - 10, y - 7, 20, 2, P.brown0);
    g.rect(x - 10, y - 16, 20, 2, P.brown0);
  };
  const crate = (x: number, y: number) => {
    p.poly([x, y], [x + 24, y], [x + 24, y - 20], [x, y - 20]).fill({ c: P.paper2, s: P.paper3 }, { sh: 1 });
    g.line(x + 1, y - 1, x + 22, y - 19, P.brown1, 2);
    g.frame(x + 1, y - 19, 22, 18, P.brown1);
  };
  const store = (x: number, w: number) => {
    p.poly([x, G + 6], [x + w, G + 6], [x + w, G - 52], [x, G - 52]).fill({ c: P.white, s: P.gray3 }, { sh: 1 });
    p.poly([x, G + 6], [x + w, G + 6], [x + w, G - 16], [x, G - 16]).fill({ c: P.ink2, s: P.ink, pat: (u, v) => ((u + v) % 8 === 0 || (u - v + 800) % 8 === 0 ? P.gray3 : 0) }, { sh: 1 });
    p.poly([x - 12, G - 50], [x + w + 12, G - 50], [x + w - 8, G - 74], [x + 8, G - 74]).fill({ c: P.gray0, s: P.ink2, l: P.gray1, pat: (u) => (u % 5 === 0 ? P.ink2 : 0) }, { sh: 1 });
    g.rect(x + w / 2 - 10, G - 32, 20, 38, P.brown0);
    g.ellipse(x + w / 2, G - 42, 5, 5, P.blue1);
  };
  store(26, 96);
  store(164, 110);
  for (const x of [140, 300, 320]) barrel(x, G + 10);
  crate(340, G + 10);
  crate(346, G - 9);
  banner(p, 386, G + 6, 86, { c: P.ink2, s: P.ink }, P.red2);
  // pier
  for (let x = pier.x0 + 20; x < ship; x += 64) p.poly([x, pier.z1 + 6], [x + 9, pier.z1 + 6], [x + 9, VH], [x, VH]).fill({ c: P.brown1, s: P.brown0 }, { sh: 1 });
  deck(p, pier.x0 - 8, ship + 14, pier.z0, pier.z1, { c: P.brown3, s: P.brown2 }, P.brown1);
  for (let x = pier.x0 + 16; x < pier.x1; x += 86) {
    p.poly([x, pier.z0 - 2], [x + 7, pier.z0 - 2], [x + 7, pier.z0 - 26], [x, pier.z0 - 26]).fill({ c: P.brown2, s: P.brown1 }, { sh: 1 });
    p.cap([x - 1, pier.z0 - 14], 1.6, [x + 8, pier.z0 - 16], 1.6).fill({ c: P.paper, s: P.paper3 }, { sh: 0 });
    if ((x >> 1) % 3) paperLantern(p, x + 3, pier.z0 - 44, 1);
  }
  for (const x of [600, 900]) crate(x, pier.z0 - 1);
  for (const x of [640, 1000, 1016]) barrel(x, pier.z0);
  // the black ship: hull, bulwark, deck, masts
  p.poly([ship - 30, G - 16], [len, G - 16], [len, 206], [ship + 12, 206], [ship - 12, 160]).fill({ c: P.ink2, s: P.ink, l: P.gray0 });
  deck(p, ship, len, 138, 198, { c: P.paper2, s: P.paper3 }, P.brown2);
  p.poly([ship - 24, 136], [len, 136], [len, 112], [ship - 34, 104]).fill({ c: P.ink2, s: P.ink, l: P.red1, pat: (u, v) => (v % 9 === 0 ? P.ink : 0) }, { sh: 1 });
  p.poly([ship - 36, 106], [len, 114], [len, 109], [ship - 40, 99]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 1 });
  for (let x = ship + 90; x < len - 260; x += 118) {
    g.rect(x - 8, 120, 18, 12, P.ink);
    p.cap([x - 2, 128], 5, [x + 13, 130], 4).fill({ c: P.gold1, s: P.gold0, l: P.gold2 });
  }
  for (const x of [ship + 190, ship + 560, ship + 880]) {
    p.poly([x - 6, 140], [x + 6, 140], [x + 4, -4], [x - 4, -4]).fill({ c: P.brown2, s: P.brown1 });
    p.poly([x - 86, 6], [x + 70, -2], [x + 82, 78], [x - 92, 84]).fill({ c: P.ink2, s: P.ink, l: P.gray0, pat: (_u, v) => (v % 14 === 0 ? P.gray0 : 0) }, { sh: 1 });
    g.ring(x - 6, 42, 17, P.red1, 4);
    g.ellipse(x - 6, 42, 7, 7, P.red1);
    for (const d of [-1, 1]) g.line(x, 10, x + d * 74, 112, P.ink);
    for (let i = 1; i < 6; i++) g.line(x + i * 12, 10 + i * 17, x + 6, 26 + i * 17, P.ink2);
  }
  for (const x of [ship + 70, ship + 330, ship + 350, ship + 720]) barrel(x, 139);
  for (const x of [ship + 420, ship + 760, ship + 1000]) crate(x, 139);
  // stern castle
  p.poly([len - 210, 138], [len, 138], [len, 56], [len - 210, 56]).fill({ c: P.brown1, s: P.brown0, pat: (_u, v) => (v % 12 === 0 ? P.brown0 : 0) }, { sh: 1 });
  p.poly([len - 224, 58], [len, 58], [len, 48], [len - 224, 48]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 1 });
  for (let i = 0; i < 5; i++) {
    g.rect(len - 196 + i * 40, 72, 24, 26, P.gold2);
    for (let k = 0; k < 24; k += 6) g.rect(len - 196 + i * 40 + k, 72, 2, 26, P.brown0);
  }
  g.rect(len - 118, 100, 34, 38, P.ink);
  for (const x of [len - 150, len - 60]) paperLantern(p, x, 102, 1.3);
  for (const x of [len - 236, len - 20]) brazier(p, x, 140);
  grain(g, 9, 0.006);
  const f1 = new Surface(len, VH);
  const f2 = layer(len, 1.3);
  const pf = new Painter(f2);
  for (let x = 700; x < f2.w; x += 560) {
    f2.line(x, 0, x - 120, VH, P.ink, 3);
    f2.line(x + 14, 0, x - 60, VH, P.ink, 2);
    for (let y = 20; y < VH; y += 22) f2.line(x - y * 0.55, y, x + 14 - y * 0.34, y, P.ink, 1);
  }
  pf.poly([260, VH], [330, VH], [322, VH - 16], [268, VH - 16]).fill({ c: P.brown0, s: P.ink }, { sh: 1 });
  return {
    back: [{ s: sky, f: 0.02 }, { s: far, f: 0.06 }, { s: mid, f: 0.4 }, { s: g, f: 1 }],
    front: [{ s: f1, f: 1 }, { s: f2, f: 1.3 }],
    live(s, cam, t) {
      for (let i = 0; i < 30; i++) {
        const y = 203 + (i % 4) * 4;
        const x = (((i * 97 + t * (0.3 + (i % 3) * 0.15)) % (len + 60)) + 0) - cam;
        if (x + cam > pier.x0 + 14) s.rect(x, y, 10 + (i % 4) * 3, 1, i % 3 ? P.blue2 : P.red3);
      }
      for (const x of [len - 236, len - 20]) if (x - cam < VW + 20) fire(s, x - cam, 122, 24, t);
    },
    over: (s, cam, t) => embers(s, cam, t, 10, [P.foam, P.gold3], 0.25),
  };
}
export const fire = (s: Surface, x: number, y: number, h: number, t: number): void => {
  for (const [k, w, c] of [[1, 8, P.red1], [0.75, 6, P.red2], [0.5, 4.4, P.gold2], [0.26, 2.4, P.white]] as const) {
    const o: Pt[] = [];
    const q: Pt[] = [];
    for (let i = 0; i <= 6; i++) {
      const u = i / 6;
      const b = w * Math.sin(Math.min(1, u * 0.86 + 0.2) * Math.PI) ** 0.8;
      const z = Math.sin(t * 0.2 + u * 4 + x) * u * u * h * 0.16;
      o.push([x + z - b, y - u * h * k]);
      q.push([x + z + b, y - u * h * k]);
    }
    s.poly([...o, ...q.reverse()], c);
  }
};

// ------------------------------------------------------------ 4: the maple shrine
export const S4 = { len: 2600, brook: { x0: 980, x1: 1240, z0: 146, z1: 194 } as Gap };
export function stage4(): StageArt {
  const { len, brook } = S4;
  const r = rng(44);
  const sky = layer(len, 0.02);
  gradient(sky, [[0, P.blue2], [40, P.blue3], [76, P.blue4], [104, P.gold3], [VH, P.gold3]]);
  clouds(sky, 40, 26, 120, r);
  clouds(sky, 240, 44, 120, r);
  const far = layer(len, 0.08);
  peaks(far, 124, 84, 62, P.blue2, P.blue1, P.white, rng(14), P.blue4);
  const mid = layer(len, 0.22);
  hills(mid, 132, 62, P.red2, P.red1, P.gold3, rng(41), 0.011);
  for (let i = 0; i < 700; i++) {
    const x = r() * mid.w;
    const y = 74 + r() * 60;
    if (mid.get(x, y) && mid.get(x, y - 5)) mid.ellipse(x, y, 3 + r() * 3, 2.4, [P.gold1, P.red2, P.red1, P.gold2, P.pine2][Math.floor(r() * 5)]);
  }
  haze(mid, P.gold3, 0.15, 80, 70);
  const maple = (i: number) => [
    { bark: { c: P.brown2, s: P.brown1 }, leaf: { c: P.red2, s: P.red1, l: P.red3 } },
    { bark: { c: P.brown2, s: P.brown1 }, leaf: { c: P.gold2, s: P.gold1, l: P.gold3 } },
    { bark: { c: P.brown1, s: P.brown0 }, leaf: { c: P.red1, s: P.red0, l: P.red2 } },
  ][i % 3];
  const near = layer(len, 0.55);
  const pn = new Painter(near);
  for (let x = 0, i = 0; x < near.w; x += 40 + r() * 34, i++) tree(pn, x, 132, 70 + r() * 34, (r() - 0.5) * 20, r, maple(i));
  haze(near, P.gold3, 0.2, 90, 80);
  const g = land(len, [[G, P.brown2], [G + 8, P.paper2], [G + 40, P.paper], [VH, P.paper3]], P.brown0, [brook]);
  const p = new Painter(g);
  strokes(g, r, 2600, [P.paper3, P.brown3, P.paper2], G + 10);
  strokes(g, r, 2600, [P.red2, P.red1, P.gold2, P.red3], G + 5, 2);
  slabs(g, 300, 940, 150, P.gray3, P.gray2, P.gray1);
  slabs(g, 1300, 2600, 150, P.gray3, P.gray2, P.gray1);
  strokes(g, r, 900, [P.red2, P.red1, P.gold2], G + 14, 2);
  for (let i = 0; i < 6; i++) torii(p, 330 + i * 92, G + 8, 52, 80);
  tree(p, 70, G + 8, 118, 14, r, maple(0));
  jizo(p, 160, G + 8);
  jizo(p, 188, G + 8);
  tree(p, 250, G + 6, 100, -16, r, maple(1));
  tree(p, 914, G + 7, 120, 10, r, maple(2));
  // brook with a red drum bridge
  const b = new Surface(brook.x1 - brook.x0 + 14, VH);
  gradient(b, [[G - 2, P.blue3], [G + 26, P.blue2], [VH, P.blue1]]);
  for (let i = 0; i < 160; i++) b.rect(r() * b.w, G + r() * 90, 5 + r() * 14, 1, r() < 0.6 ? P.blue4 : P.foam);
  for (let i = 0; i < 60; i++) b.rect(r() * b.w, G + r() * 90, 3, 2, r() < 0.5 ? P.red2 : P.gold2);
  g.blit(b, brook.x0 - 7, 0);
  g.rect(brook.x0 - 7, 0, b.w, G - 2, 0);
  ledge(p, brook.x0 - 7, brook.x1 + 7, { c: P.gray1, s: P.gray0, l: P.gray2 }, r);
  deck(p, brook.x0 - 14, brook.x1 + 14, brook.z0, brook.z1, { c: P.red1, s: P.red0 }, P.red0);
  for (let x = brook.x0 - 12; x < brook.x1 + 14; x += 44) {
    p.poly([x - 3, brook.z0 - 3], [x + 3, brook.z0 - 3], [x + 3, brook.z0 - 26], [x - 3, brook.z0 - 26]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 1 });
    p.disc([x, brook.z0 - 28], 3).fill({ c: P.gold2, s: P.gold1 }, { sh: 1 });
  }
  for (const k of [20, 10]) p.poly([brook.x0 - 14, brook.z0 - k], [brook.x1 + 14, brook.z0 - k], [brook.x1 + 14, brook.z0 - k - 4], [brook.x0 - 14, brook.z0 - k - 4]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 0 });
  // temple precinct
  for (const x of [1300, 1430, 1660, 1880, 2060]) lantern(p, x, G + 9);
  tree(p, 1366, G + 7, 112, -8, r, maple(1));
  hall(p, 1480, G + 6, 130, { wall: { c: P.white, s: P.gray3 } });
  tree(p, 1720, G + 7, 122, 12, r, maple(0));
  // five storey pagoda
  for (let i = 0; i < 5; i++) {
    const y = G + 6 - i * 25;
    const w = 44 - i * 4;
    p.poly([1810 - w, y], [1810 + w, y], [1810 + w, y - 18], [1810 - w, y - 18]).fill({ c: P.red1, s: P.red0, l: P.red2, pat: (u) => (u % 12 < 2 ? P.red0 : 0) }, { sh: 1 });
    g.rect(1804, y - 14, 12, 14, P.gold2);
    p.poly([1810 - w - 18, y - 21], [1810 - w - 12, y - 15], [1810 + w + 12, y - 15], [1810 + w + 18, y - 21], [1810 + w - 4, y - 28], [1810 - w + 4, y - 28]).fill({ c: P.pine1, s: P.pine0, l: P.pine2 }, { sh: 1 });
  }
  tree(p, 1960, G + 7, 116, -12, r, maple(2));
  for (const x of [2120, 2560]) banner(p, x, G + 6, 88, { c: P.white, s: P.gray3 }, P.red1);
  torii(p, 2150, G + 8, 58, 92);
  hall(p, 2280, G + 6, 230, { roof: { c: P.gray0, s: P.ink2, l: P.gray1, pat: (u) => (u % 6 === 0 ? P.ink2 : 0) } });
  for (const x of [2250, 2540]) brazier(p, x, G + 14);
  grain(g, 11, 0.007);
  const f = layer(len, 1.3);
  const pf = new Painter(f);
  for (let x = 160; x < f.w; x += 460 + r() * 200) {
    for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) pf.disc([x + i * 22 + k * 7, -5 + Math.sin(i * 2 + k) * 6], 10 - k);
    pf.fill({ c: P.red0, s: P.plum0, pat: (u, v) => ((u * 3 + v * 5) % 11 === 0 ? P.red1 : 0) }, { sh: 1 });
  }
  return {
    back: [{ s: sky, f: 0.02 }, { s: far, f: 0.08 }, { s: mid, f: 0.22 }, { s: near, f: 0.55 }, { s: g, f: 1 }],
    front: [{ s: new Surface(1, 1), f: 1 }, { s: f, f: 1.3 }],
    live(s, cam, t) {
      for (const x of [2250, 2540]) if (x - cam < VW + 20) fire(s, x - cam, G - 4, 26, t);
    },
    over: (s, cam, t) => leaves(s, cam, t, 34, [P.red2, P.gold2, P.red1, P.red3], 0.65),
  };
}

// ------------------------------------------------------------ 5: the snow pass
export const S5 = { len: 2680, chasm: { x0: 1080, x1: 1400, z0: 148, z1: 192 } as Gap, cave: [1640, 2180] as [number, number] };
export function stage5(): StageArt {
  const { len, chasm, cave } = S5;
  const r = rng(55);
  const sky = layer(len, 0.02);
  gradient(sky, [[0, P.gray1], [40, P.steel0], [90, P.blue4], [VH, P.foam]]);
  const far = layer(len, 0.07);
  const pfar = new Painter(far);
  fuji(pfar, 250, 118, 84, { c: P.blue3, s: P.blue2 }, P.white, P.blue4);
  peaks(far, 128, 58, 44, P.steel0, P.blue1, P.white, rng(3), P.blue4);
  const mid = layer(len, 0.22);
  peaks(mid, 138, 74, 70, P.blue3, P.blue1, P.foam, rng(8), P.foam);
  const snowy = { bark: { c: P.brown1, s: P.brown0 }, leaf: { c: P.pine1, s: P.pine0, l: P.pine2 }, snow: true };
  const near = layer(len, 0.55);
  const pn = new Painter(near);
  for (let x = 0; x < near.w; x += 32 + r() * 38) tree(pn, x, 134, 60 + r() * 40, (r() - 0.5) * 14, r, snowy);
  haze(near, P.foam, 0.3, 90, 70);
  const g = land(len, [[G, P.foam], [G + 24, P.blue4], [G + 60, P.foam], [VH, P.blue4]], P.white, [chasm]);
  const p = new Painter(g);
  strokes(g, r, 2600, [P.white, P.blue4, P.foam], G + 4, 12);
  strokes(g, r, 700, [P.blue3], G + 12, 9);
  // trampled track
  for (let i = 0; i < 420; i++) {
    const x = r() * len;
    const y = 158 + r() * 30;
    if (g.get(x, y)) g.ellipse(x, y, 4, 1.6, P.blue3);
  }
  for (const [x, h, l] of [[40, 116, 10], [230, 100, -14], [470, 124, 6], [820, 108, 12], [1000, 96, -8], [1470, 118, 10], [2240, 104, -10]]) tree(p, x, G + 8, h, l, r, snowy);
  // tea house under snow
  p.poly([300, G + 6], [410, G + 6], [410, G - 28], [300, G - 28]).fill({ c: P.brown2, s: P.brown1, pat: (u) => (u % 9 === 0 ? P.brown1 : 0) }, { sh: 1 });
  g.rect(312, G - 20, 34, 16, P.gold2);
  for (let i = 0; i < 34; i += 5) g.rect(312 + i, G - 20, 1, 16, P.brown0);
  g.rect(362, G - 22, 26, 28, P.ink2);
  for (let i = 0; i < 3; i++) g.rect(362 + i * 9, G - 22, 8, 11, P.red1);
  p.poly([286, G - 24], [424, G - 24], [398, G - 56], [312, G - 56]).fill({ c: P.white, s: P.blue4 }, { sh: 2 });
  for (let i = 0; i < 16; i++) p.poly([290 + i * 8.4, G - 24], [294 + i * 8.4, G - 24], [292 + i * 8.4, G - 16 + (i % 3) * 2]).fill({ c: P.foam, s: P.blue3 }, { sh: 0 });
  for (const x of [560, 700, 1520]) {
    lantern(p, x, G + 8);
    p.poly([x - 12, G - 26], [x + 12, G - 26], [x + 5, G - 36], [x - 5, G - 36]).fill({ c: P.white, s: P.blue4 }, { sh: 1 });
  }
  for (const x of [610, 640, 670]) jizo(p, x, G + 8);
  for (const [x, w] of [[760, 60], [930, 80], [1580, 70]]) {
    rock(p, x, G + 9, w, w * 0.6, { c: P.gray1, s: P.gray0, l: P.gray2 }, r);
    p.cap([x - w * 0.24, G + 6 - w * 0.5], w * 0.1, [x + w * 0.22, G + 6 - w * 0.5], w * 0.09).fill({ c: P.white, s: P.blue4 }, { sh: 1 });
  }
  // chasm crossed by an ice bridge
  const c = new Surface(chasm.x1 - chasm.x0 + 14, VH);
  gradient(c, [[G - 4, P.blue3], [G + 30, P.blue1], [VH, P.night]]);
  g.blit(c, chasm.x0 - 7, 0);
  g.rect(chasm.x0 - 7, 0, c.w, G - 2, 0);
  ledge(p, chasm.x0 - 7, chasm.x1 + 7, { c: P.blue4, s: P.blue2, l: P.white }, r);
  p.poly([chasm.x0 - 14, chasm.z0 - 6], [chasm.x1 + 14, chasm.z0 - 6], [chasm.x1 + 14, chasm.z1 + 5], [chasm.x0 - 14, chasm.z1 + 5]).fill({ c: P.blue4, s: P.blue3, l: P.white }, { sh: 1 });
  for (let i = 0; i < 70; i++) {
    const x = chasm.x0 + r() * (chasm.x1 - chasm.x0);
    const y = chasm.z0 - 2 + r() * (chasm.z1 - chasm.z0);
    g.line(x, y, x + 8 + r() * 16, y - 3, r() < 0.5 ? P.white : P.blue3);
  }
  for (let x = chasm.x0 - 8; x < chasm.x1 + 8; x += 11) p.poly([x, chasm.z1 + 4], [x + 10, chasm.z1 + 4], [x + 5, chasm.z1 + 13 + (x % 3) * 4]).fill({ c: P.blue3, s: P.blue2, l: P.white }, { sh: 0 });
  // ice cave
  p.poly([cave[0], G + 6], [cave[0] - 10, 40], [cave[0] + 40, -2], [cave[1] - 40, -2], [cave[1] + 10, 40], [cave[1], G + 6]).fill({ c: P.blue1, s: P.blue0 }, { sh: 1 });
  for (let i = 0; i < 90; i++) {
    const x = cave[0] + 8 + r() * (cave[1] - cave[0] - 30);
    const y = 20 + r() * 96;
    p.poly([x, y], [x + 8 + r() * 14, y - 4], [x + 5, y + 10 + r() * 14]).fill(r() < 0.5 ? { c: P.blue2, s: P.blue1 } : { c: P.blue0, s: P.night }, { sh: 0, outline: false });
  }
  for (let x = cave[0] + 6; x < cave[1] - 8; x += 13 + r() * 10) {
    const h = 18 + r() * 40;
    p.poly([x - 6, 0], [x + 6, 0], [x, h]).fill({ c: P.blue3, s: P.blue2, l: P.white }, { sh: 1 });
  }
  for (let x = cave[0] + 30; x < cave[1] - 20; x += 60 + r() * 50) p.poly([x - 9, G + 7], [x + 9, G + 7], [x + 2, G - 26 - r() * 20]).fill({ c: P.blue3, s: P.blue2, l: P.white }, { sh: 1 });
  // the frozen fall
  for (let i = 0; i < 24; i++) {
    const x = len - 270 + i * 9;
    p.cap([x, -4], 6, [x + (r() - 0.5) * 4, 90 + r() * 38], 5).fill(i % 3 ? { c: P.blue2, s: P.blue1, l: P.blue4 } : { c: P.blue3, s: P.blue2, l: P.white }, { sh: 1 });
  }
  for (const [x, w, h] of [[len - 300, 80, 116], [len - 30, 90, 124]]) {
    rock(p, x, G + 8, w, h, { c: P.gray1, s: P.gray0, l: P.blue4 }, r);
    p.cap([x - w * 0.2, G - h * 0.84], 9, [x + w * 0.2, G - h * 0.84], 8).fill({ c: P.white, s: P.blue4 }, { sh: 1 });
  }
  const f = layer(len, 1.3);
  const pf = new Painter(f);
  for (let x = 90; x < f.w; x += 330 + r() * 260) pf.cap([x, VH + 8], 18, [x + 60, VH + 10], 14).fill({ c: P.white, s: P.blue4 }, { sh: 2 });
  return {
    back: [{ s: sky, f: 0.02 }, { s: far, f: 0.07 }, { s: mid, f: 0.22 }, { s: near, f: 0.55 }, { s: g, f: 1 }],
    front: [{ s: new Surface(1, 1), f: 1 }, { s: f, f: 1.3 }],
    live() {},
    over: (s, cam, t) => snowfall(s, cam, t, 130, 0.8),
  };
}
