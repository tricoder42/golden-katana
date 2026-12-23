// Stages 6 to 10 and the arena.
import { P } from '../gfx/palette.ts';
import { Painter } from '../gfx/rig.ts';
import type { Mat } from '../gfx/rig.ts';
import { Surface, dither, rng } from '../gfx/surface.ts';
import { VH, VW, banner, clouds, gradient, grain, grass, hills, lantern, torii } from './scenery.ts';
import {
  G, brazier, deadTree, deck, embers, fog, grave, hall, haze, keep, lanternString, layer, ledge, machiya, paperLantern, peaks, pillar, rainfall, rock, skullGate, slabs, sotoba, strokes,
} from './scenery2.ts';
import { fire, land } from './stages-a.ts';
import type { Gap } from './stages-a.ts';
import type { StageArt } from './stage1.ts';

function stars(s: Surface, n: number, y1: number, r: () => number): void {
  for (let i = 0; i < n; i++) s.px(r() * s.w, r() * y1, r() < 0.4 ? P.white : P.blue3);
}
function moon(s: Surface, x: number, y: number, q: number, c: number, halo: number): void {
  for (const [k, d] of [[1.9, 0.14], [1.45, 0.3]]) s.ellipse(x, y, q * k, q * k, (a, b) => (dither(a, b, d) ? halo : 0));
  s.ellipse(x, y, q, q, c);
  s.ellipse(x - q * 0.3, y - q * 0.2, q * 0.22, q * 0.18, halo);
  s.ellipse(x + q * 0.3, y + q * 0.35, q * 0.28, q * 0.2, halo);
}
const empty = () => ({ s: new Surface(1, 1), f: 1 });

// ------------------------------------------------------------ 6: the lantern quarter
export const S6 = { len: 2640, canal: { x0: 1180, x1: 1440, z0: 146, z1: 192 } as Gap };
export function stage6(): StageArt {
  const { len, canal } = S6;
  const r = rng(66);
  const sky = layer(len, 0.02);
  gradient(sky, [[0, P.night], [50, P.blue0], [100, P.plum1], [VH, P.plum2]]);
  stars(sky, 120, 80, r);
  moon(sky, 300, 38, 19, P.paper, P.gold2);
  const far = layer(len, 0.12);
  const pf = new Painter(far);
  keep(pf, 250, 132, 0.72, { c: P.plum1, s: P.plum0 }, { c: P.plum0, s: P.night }, P.gold1);
  for (let x = -10; x < far.w; x += 22 + r() * 22) {
    const h = 26 + r() * 24;
    pf.poly([x, 140], [x, 122 - h * 0.5], [x + 18, 110 - h * 0.5], [x + 36, 122 - h * 0.5], [x + 36, 140]).fill({ c: P.plum0, s: P.night }, { sh: 1 });
    if (r() < 0.7) far.rect(x + 10, 126 - h * 0.3, 5, 6, P.gold1);
    if (r() < 0.5) far.rect(x + 20, 126 - h * 0.3, 5, 6, P.gold2);
  }
  const mid = layer(len, 0.45);
  const pm = new Painter(mid);
  for (let x = -20; x < mid.w; x += 96 + r() * 22) machiya(pm, x, 138, 84, { h: 70 + r() * 20, wall: { c: P.plum1, s: P.plum0 }, noren: P.red0, lit: r() < 0.8 });
  haze(mid, P.plum0, 0.35, 90, 90);
  const g = land(len, [[G, P.brown1], [G + 12, P.brown2], [G + 50, P.brown3], [VH, P.brown1]], P.brown0, [canal]);
  const p = new Painter(g);
  strokes(g, r, 2600, [P.brown1, P.brown3, P.paper3], G + 12);
  slabs(g, 0, canal.x0 - 20, 148, P.gray1, P.gray0, P.ink2);
  slabs(g, canal.x1 + 20, len, 148, P.gray1, P.gray0, P.ink2);
  const shops = (x0: number, x1: number) => {
    const col = [P.blue1, P.red1, P.pine1, P.plum1];
    for (let x = x0, i = 0; x + 100 < x1; x += 122, i++) {
      machiya(p, x, G + 6, 104, { h: 74 + (i % 3) * 8, noren: col[i % 4], sign: [P.paper, P.gold2, P.red2][i % 3], wall: i % 2 ? { c: P.brown1, s: P.brown0 } : { c: P.brown2, s: P.brown1 } });
      for (const d of [6, 98]) paperLantern(p, x + d, G - 34, 0.95, true, i % 3 === 1 ? { c: P.gold2, s: P.gold1, l: P.gold3 } : undefined);
    }
  };
  shops(20, canal.x0 - 30);
  shops(canal.x1 + 40, len - 420);
  for (let x = 70; x < len - 460; x += 244) if (x < canal.x0 - 200 || x > canal.x1) lanternString(p, x, x + 200, 14, 7);
  // canal with an arched bridge
  const b = new Surface(canal.x1 - canal.x0 + 14, VH);
  gradient(b, [[G - 2, P.blue0], [G + 30, P.night], [VH, P.ink]]);
  for (let i = 0; i < 130; i++) b.rect(r() * b.w, G + r() * 90, 4 + r() * 12, 1, r() < 0.4 ? P.gold1 : r() < 0.6 ? P.blue1 : P.red1);
  g.blit(b, canal.x0 - 7, 0);
  g.rect(canal.x0 - 7, 0, b.w, G - 2, 0);
  ledge(p, canal.x0 - 7, canal.x1 + 7, { c: P.gray1, s: P.gray0, l: P.gray2 }, r);
  deck(p, canal.x0 - 14, canal.x1 + 14, canal.z0, canal.z1, { c: P.brown3, s: P.brown2 }, P.brown0);
  for (let x = canal.x0 - 12; x < canal.x1 + 14; x += 46) {
    p.poly([x - 3, canal.z0 - 3], [x + 3, canal.z0 - 3], [x + 3, canal.z0 - 26], [x - 3, canal.z0 - 26]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 1 });
    paperLantern(p, x, canal.z0 - 44, 0.9, true, { c: P.gold2, s: P.gold1, l: P.gold3 });
  }
  p.poly([canal.x0 - 14, canal.z0 - 20], [canal.x1 + 14, canal.z0 - 20], [canal.x1 + 14, canal.z0 - 24], [canal.x0 - 14, canal.z0 - 24]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 0 });
  // the wrestlers' hall: a dohyo under a hanging roof
  const cx = len - 192;
  p.poly([cx - 170, G + 6], [cx + 170, G + 6], [cx + 170, 20], [cx - 170, 20]).fill({ c: P.brown1, s: P.brown0, pat: (u) => (u % 14 === 0 ? P.brown0 : 0) }, { sh: 1 });
  for (let i = -6; i <= 6; i++) paperLantern(p, cx + i * 25, 62, 1.1, true, i % 2 ? { c: P.white, s: P.paper2 } : undefined);
  p.poly([cx - 190, 30], [cx + 190, 30], [cx + 150, -6], [cx - 150, -6]).fill({ c: P.gray0, s: P.ink2, l: P.gray1, pat: (u) => (u % 6 === 0 ? P.ink2 : 0) }, { sh: 1 });
  for (let i = -5; i <= 5; i++) p.poly([cx + i * 34 - 16, 32], [cx + i * 34 + 16, 32], [cx + i * 34 + 14, 52], [cx + i * 34 - 14, 52]).fill({ c: P.plum1, s: P.plum0, pat: (u, v) => ((u - 0) % 32 > 12 && (u - 0) % 32 < 20 && v > 38 && v < 46 ? P.white : 0) }, { sh: 1 });
  crowdRows(g, cx - 164, cx + 164, 86, 3, r, 5);
  g.ellipse(cx, 172, 176, 36, (x, y) => ((x * 7 + y * 13) % 17 === 0 ? P.paper3 : P.paper2));
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    g.ellipse(cx + Math.cos(a) * 168, 172 + Math.sin(a) * 31, 6, 2.4, i % 2 ? P.paper : P.brown3);
  }
  for (const x of [cx - 176, cx + 176]) banner(p, x, G + 6, 90, { c: P.red1, s: P.red0 }, P.white);
  grain(g, 9, 0.006);
  const f = layer(len, 1.3);
  const pfg = new Painter(f);
  for (let x = 200; x < f.w - 500; x += 520 + r() * 160) {
    f.line(x + 10, 0, x + 10, 14, P.ink);
    paperLantern(pfg, x + 10, 8, 2.6);
  }
  return {
    back: [{ s: sky, f: 0.02 }, { s: far, f: 0.12 }, { s: mid, f: 0.45 }, { s: g, f: 1 }],
    front: [empty(), { s: f, f: 1.3 }],
    live() {},
    over: (s, cam, t) => embers(s, cam, t, 14, [P.gold2, P.gold3], 0.3),
  };
}

/** Rows of onlookers: heads and shoulders, drawn small. */
export function crowdRows(s: Surface, x0: number, x1: number, y: number, rows: number, r: () => number, step = 9): void {
  const cloth = [P.blue1, P.red1, P.pine1, P.plum1, P.brown2, P.gray0, P.gold1];
  for (let k = 0; k < rows; k++)
    for (let x = x0 + (k & 1) * 6; x < x1; x += step * 1.6 + r() * 3) {
      const yy = y + k * 13 + r() * 3;
      const c = cloth[Math.floor(r() * cloth.length)];
      s.ellipse(x, yy + 11, 7.4, 7, P.ink);
      s.ellipse(x, yy + 11, 6.4, 6, c);
      s.ellipse(x, yy, 4.6, 5, P.ink);
      s.ellipse(x, yy + 0.6, 3.6, 3.8, r() < 0.5 ? P.skin2 : P.skin1);
      s.rect(x - 4, yy - 4, 8, 3, P.ink);
    }
}

// ------------------------------------------------------------ 7: the drowned graves
export const S7 = { len: 2640, bog: { x0: 1000, x1: 1480, z0: 150, z1: 190 } as Gap };
export function stage7(): StageArt {
  const { len, bog } = S7;
  const r = rng(77);
  const sky = layer(len, 0.02);
  gradient(sky, [[0, P.night], [60, P.pine0], [110, P.pine1], [VH, P.pine2]]);
  stars(sky, 50, 60, r);
  moon(sky, 110, 46, 27, P.moss2, P.moss);
  const far = layer(len, 0.1);
  hills(far, 128, 40, P.pine1, P.pine0, P.pine2, rng(71), 0.013);
  const mid = layer(len, 0.3);
  const pm = new Painter(mid);
  for (let x = 0; x < mid.w; x += 60 + r() * 50) deadTree(pm, x, 136, 70 + r() * 34, r, { c: P.pine0, s: P.night });
  haze(mid, P.pine2, 0.1, 80, 60);
  const near = layer(len, 0.6);
  const pn = new Painter(near);
  for (let x = 0; x < near.w; x += 17 + r() * 16) (r() < 0.6 ? grave : (q: Painter, a: number, b: number, h: number, rr: () => number) => sotoba(q, a, b, h + 14, (rr() - 0.5) * 10))(pn, x, 132, 24 + r() * 14, r);
  haze(near, P.pine1, 0.3, 90, 60);
  const g = land(len, [[G, P.pine0], [G + 10, P.pine1], [G + 30, P.brown1], [G + 60, P.gray0], [VH, P.pine0]], P.night, [bog]);
  const p = new Painter(g);
  strokes(g, r, 3400, [P.pine1, P.pine2, P.brown2, P.gray1], G + 8);
  for (let x = 0; x < len; x += 4 + r() * 9) if (g.get(x, G + 6)) grass(g, x, G + 6, r, r() < 0.6 ? P.pine2 : P.moss);
  for (const [x, h] of [[90, 120], [420, 108], [760, 124], [1560, 118], [1900, 126], [2230, 112]]) deadTree(p, x, G + 8, h, r, { c: P.brown1, s: P.ink2, l: P.gray0 });
  for (let x = 20; x < len - 380; x += 30 + r() * 36) {
    if (x > bog.x0 - 30 && x < bog.x1 + 30) continue;
    if (r() < 0.6) grave(p, x, G + 8 + r() * 4, 28 + r() * 16, r);
    else for (let i = 0; i < 3; i++) sotoba(p, x + i * 7, G + 7, 40 + r() * 14, (r() - 0.5) * 12);
  }
  for (const x of [250, 640, 1540, 2050]) lantern(p, x, G + 9);
  torii(p, 880, G + 8, 56, 88);
  // bones scattered on the path
  for (let i = 0; i < 26; i++) {
    const x = r() * len;
    const y = 150 + r() * 58;
    if (!g.get(x, y) || (x > bog.x0 && x < bog.x1)) continue;
    if (i % 3) {
      p.cap([x, y], 1.2, [x + 9, y - 2], 1.2).fill({ c: P.paper, s: P.gray2 }, { sh: 0 });
      for (const [dx, dy] of [[0, -1], [0, 1], [9, -3], [9, -1]]) g.ellipse(x + dx, y + dy, 1.4, 1.4, P.paper);
    } else {
      p.disc([x, y - 3], 4.4).fill({ c: P.paper, s: P.gray2 }, { sh: 1 });
      g.rect(x - 2, y - 4, 2, 2, P.ink);
      g.rect(x + 1, y - 4, 2, 2, P.ink);
    }
  }
  // black water and a rotten causeway
  const b = new Surface(bog.x1 - bog.x0 + 14, VH);
  gradient(b, [[G - 2, P.pine1], [G + 24, P.pine0], [VH, P.night]]);
  for (let i = 0; i < 220; i++) b.rect(r() * b.w, G + r() * 90, 5 + r() * 16, 1, r() < 0.5 ? P.pine2 : P.moss);
  for (let i = 0; i < 14; i++) b.ellipse(r() * b.w, G + 4 + r() * 80, 7, 2.4, P.pine2);
  g.blit(b, bog.x0 - 7, 0);
  g.rect(bog.x0 - 7, 0, b.w, G - 2, 0);
  ledge(p, bog.x0 - 7, bog.x1 + 7, { c: P.brown1, s: P.ink2, l: P.pine2 }, r);
  for (let x = bog.x0 + 30; x < bog.x1; x += 70) {
    grave(p, x, G + 6, 22 + r() * 10, r);
    for (let i = 0; i < 6; i++) g.line(x + 24 + i * 3, G + 10, x + 22 + i * 4, G - 10 - r() * 12, P.pine2);
  }
  deck(p, bog.x0 - 14, bog.x1 + 14, bog.z0, bog.z1, { c: P.gray1, s: P.gray0, l: P.gray2 }, P.ink2);
  for (let x = bog.x0; x < bog.x1; x += 58) p.poly([x, bog.z1 + 10], [x + 7, bog.z1 + 10], [x + 7, VH], [x, VH]).fill({ c: P.gray0, s: P.ink2 }, { sh: 1 });
  // the war-lord's mausoleum
  hall(p, len - 290, G + 6, 200, { dark: true, wall: { c: P.gray0, s: P.ink2 }, roof: { c: P.ink2, s: P.ink, l: P.gray0, pat: (u) => (u % 6 === 0 ? P.ink : 0) } });
  for (const x of [len - 350, len - 40]) banner(p, x, G + 6, 88, { c: P.plum1, s: P.plum0 }, P.paper3);
  for (const x of [len - 318, len - 66]) lantern(p, x, G + 10);
  grain(g, 8, 0.008);
  const f = layer(len, 1.35);
  const ff = new Painter(f);
  for (let x = 140; x < f.w; x += 420 + r() * 240) {
    grave(ff, x, VH + 6, 48, r);
    sotoba(ff, x + 20, VH + 4, 62, 8);
  }
  const wisp = (s: Surface, x: number, y: number, t: number) => {
    const u = t * 0.05;
    s.ellipse(x, y, 5 + Math.sin(u) * 0.8, 6, P.blue2);
    s.poly([[x - 4, y - 2], [x + 4, y - 2], [x + Math.sin(u * 2) * 4, y - 15]], P.blue2);
    s.ellipse(x, y + 0.6, 2.8, 3.6, P.foam);
  };
  return {
    back: [{ s: sky, f: 0.02 }, { s: far, f: 0.1 }, { s: mid, f: 0.3 }, { s: near, f: 0.6 }, { s: g, f: 1 }],
    front: [empty(), { s: f, f: 1.35 }],
    live(s, cam, t) {
      for (let i = 0; i < 12; i++) wisp(s, 110 + i * 219 + Math.sin(t * 0.012 + i * 2) * 34 - cam, 84 + Math.sin(t * 0.021 + i) * 17, t + i * 31);
    },
    over: (s, cam, t) => fog(s, cam, t, 128, 0.34, P.pine2),
  };
}

// ------------------------------------------------------------ 8: the mouth of hell
export const S8 = { len: 2700, lava: [{ x0: 760, x1: 1060, z0: 148, z1: 192 }, { x0: 1560, x1: 1900, z0: 146, z1: 188 }] as Gap[] };
export function stage8(): StageArt {
  const { len, lava } = S8;
  const r = rng(88);
  const sky = layer(len, 0.02);
  gradient(sky, [[0, P.ink], [40, P.plum0], [80, P.red0], [112, P.red1], [VH, P.red2]]);
  clouds(sky, 60, 30, 110, r);
  for (let i = 0; i < sky.data.length; i++) if (sky.data[i] === P.white || sky.data[i] === P.foam || sky.data[i] === P.blue4 || sky.data[i] === P.blue3) sky.data[i] = sky.data[i] === P.blue3 ? P.red1 : P.plum1;
  const far = layer(len, 0.07);
  const pf = new Painter(far);
  // the volcano
  pf.poly([90, 140], [196, 40], [208, 46], [222, 42], [236, 46], [248, 38], [370, 140]).fill({ c: P.plum1, s: P.plum0, l: P.red2 });
  for (const [a, d] of [[214, -16], [226, 10], [238, 34]]) {
    let x = a;
    for (let y = 44; y < 138; y += 4) {
      far.rect(x, y, 4, 5, P.red2);
      far.rect(x + 1, y, 2, 5, P.gold2);
      x += (d / 24) + (r() - 0.5) * 3;
    }
  }
  far.ellipse(222, 43, 24, 5, P.gold2);
  far.ellipse(222, 42, 17, 3, P.white);
  const mid = layer(len, 0.3);
  peaks(mid, 140, 66, 30, P.plum0, P.ink, null, rng(81));
  const near = layer(len, 0.6);
  const pn = new Painter(near);
  for (let x = 0; x < near.w; x += 60 + r() * 60) rock(pn, x, 136, 50 + r() * 40, 36 + r() * 40, { c: P.ink2, s: P.ink, l: P.red1 }, r);
  const g = land(len, [[G, P.ink2], [G + 10, P.gray0], [G + 44, P.brown1], [VH, P.ink2]], P.red1, lava);
  const p = new Painter(g);
  strokes(g, r, 3000, [P.ink2, P.gray0, P.brown2, P.gray1], G + 8, 9);
  // glowing cracks
  for (let i = 0; i < 54; i++) {
    let x = r() * len;
    let y = 140 + r() * 66;
    for (let k = 0; k < 7; k++) {
      const nx = x + (r() - 0.3) * 15;
      const ny = y + (r() - 0.5) * 8;
      if (ny > 134 && g.get(x, y) && g.get(nx, ny)) {
        g.line(x, y, nx, ny, P.red1, 3);
        g.line(x, y, nx, ny, P.gold1);
      }
      x = nx;
      y = ny;
    }
  }
  const spikes: Mat = { c: P.gray0, s: P.ink2, l: P.red2 };
  for (let x = 30; x < len; x += 70 + r() * 70) {
    if (lava.some((q) => x > q.x0 - 50 && x < q.x1 + 50) || x > len - 360) continue;
    rock(p, x, G + 9, 40 + r() * 34, 40 + r() * 56, spikes, r);
  }
  for (const [x, h] of [[260, 104], [600, 112], [1200, 100], [1420, 116], [2020, 108]]) deadTree(p, x, G + 8, h, r, { c: P.ink2, s: P.ink, l: P.red1 });
  for (const x of [150, 420, 700, 1120, 1500, 1960, 2200]) {
    // impaled skulls
    p.cap([x, G + 10], 1.6, [x + 2, G - 32], 1.2).fill({ c: P.brown2, s: P.brown1 }, { sh: 0 });
    p.disc([x + 2, G - 36], 6);
    p.cap([x + 1, G - 31], 3.4, [x + 4, G - 31], 3.4).fill({ c: P.paper, s: P.gray2 }, { sh: 1 });
    for (const d of [-1, 3]) g.rect(x + d, G - 38, 3, 3, P.ink);
    for (const d of [-1, 1]) p.poly([x + 2 + d * 3, G - 41], [x + 2 + d * 6, G - 40], [x + 2 + d * 8, G - 49]).fill({ c: P.gold1, s: P.gold0 }, { sh: 0 });
  }
  for (const q of lava) {
    const b = new Surface(q.x1 - q.x0 + 14, VH);
    gradient(b, [[G - 2, P.red1], [G + 24, P.red2], [VH, P.gold1]]);
    for (let i = 0; i < 170; i++) b.rect(r() * b.w, G + r() * 90, 6 + r() * 18, 1 + r() * 2, r() < 0.5 ? P.gold2 : r() < 0.6 ? P.red1 : P.gold3);
    for (let i = 0; i < 16; i++) b.ellipse(r() * b.w, G + 6 + r() * 80, 9 + r() * 10, 3, P.red0);
    g.blit(b, q.x0 - 7, 0);
    g.rect(q.x0 - 7, 0, b.w, G - 2, 0);
    ledge(p, q.x0 - 7, q.x1 + 7, { c: P.ink2, s: P.ink, l: P.red2 }, r);
    p.poly([q.x0 - 14, q.z0 - 6], [q.x1 + 14, q.z0 - 6], [q.x1 + 14, q.z1 + 5], [q.x0 - 14, q.z1 + 5]).fill({ c: P.gray0, s: P.ink2, l: P.gray1, pat: (u, v) => ((u * 5 + v * 11) % 29 === 0 ? P.gray1 : (u * 3 + v * 7) % 31 === 0 ? P.ink2 : 0) }, { sh: 1 });
    p.poly([q.x0 - 14, q.z1 + 5], [q.x1 + 14, q.z1 + 5], [q.x1 + 14, q.z1 + 13], [q.x0 - 14, q.z1 + 13]).fill({ c: P.ink2, s: P.ink, l: P.red2 }, { sh: 1 });
  }
  skullGate(p, len - 190, G + 8, 1);
  for (const x of [len - 320, len - 60]) brazier(p, x, G + 14);
  for (const x of [len - 280, len - 100]) banner(p, x, G + 6, 86, { c: P.red1, s: P.red0 }, P.ink);
  grain(g, 10, 0.006);
  const f = layer(len, 1.35);
  const ff = new Painter(f);
  for (let x = 220; x < f.w; x += 460 + r() * 240) rock(ff, x, VH + 6, 90, 36, { c: P.ink2, s: P.ink, l: P.red1 }, r);
  return {
    back: [{ s: sky, f: 0.02 }, { s: far, f: 0.07 }, { s: mid, f: 0.3 }, { s: near, f: 0.6 }, { s: g, f: 1 }],
    front: [empty(), { s: f, f: 1.35 }],
    live(s, cam, t) {
      for (const q of lava)
        for (let i = 0; i < 12; i++) {
          // bubbles bursting on the lava
          const k = (t + i * 23) % 70;
          const x = q.x0 + 8 + ((i * 83 + Math.floor((t + i * 23) / 70) * 47) % (q.x1 - q.x0 - 16)) - cam;
          const y = i % 2 ? G + 5 + (i % 5) * 2 : q.z1 + 16 + (i % 3) * 3;
          if (x < -10 || x > VW + 10) continue;
          if (k < 40) s.ellipse(x, y, 1 + k * 0.09, 1 + k * 0.06, k > 34 ? P.white : P.gold2);
          else if (k < 50) for (const d of [-1, 0, 1]) s.rect(x + d * (k - 38), y - (50 - k) - (d ? 0 : 3), 2, 2, P.gold2);
        }
      for (const x of [len - 320, len - 60]) if (x - cam < VW + 20) fire(s, x - cam, G - 4, 30, t);
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.4 + i * 26) % 104;
        s.ellipse(222 - cam * 0.07 + Math.sin(k * 0.1 + i) * 4 + k * 0.3, 38 - k * 0.5, 7 + k * 0.17, 5 + k * 0.1, (x, y) => (dither(x, y, 0.8 - k / 130) ? P.plum1 : 0));
      }
    },
    over: (s, cam, t) => embers(s, cam, t, 40),
  };
}

// ------------------------------------------------------------ 9: the storm ramparts
export const S9 = { len: 2700, breach: { x0: 1260, x1: 1540, z0: 146, z1: 190 } as Gap };
export function stage9(): StageArt {
  const { len, breach } = S9;
  const r = rng(99);
  const sky = layer(len, 0.02);
  gradient(sky, [[0, P.ink2], [50, P.night], [100, P.gray0], [VH, P.gray1]]);
  for (let i = 0; i < 60; i++) sky.ellipse(r() * sky.w, 4 + r() * 46, 26 + r() * 30, 5 + r() * 8, (x, y) => (dither(x, y, 0.5) ? P.gray0 : P.ink2));
  const far = layer(len, 0.08);
  peaks(far, 136, 50, 50, P.gray0, P.ink2, null, rng(91));
  const mid = layer(len, 0.16);
  const pm = new Painter(mid);
  keep(pm, 360, 136, 1.02, { c: P.gray2, s: P.gray1 }, { c: P.night, s: P.ink, l: P.blue1 }, P.gold2);
  haze(mid, P.gray0, 0.1, 100, 60);
  const near = layer(len, 0.5);
  const pn = new Painter(near);
  for (let x = 40; x < near.w; x += 260) {
    // corner turrets of the outer wall
    pn.poly([x, 140], [x + 90, 140], [x + 82, 84], [x + 8, 84]).fill({ c: P.gray3, s: P.gray2 }, { sh: 1 });
    for (let i = 0; i < 3; i++) near.rect(x + 20 + i * 22, 98, 8, 9, P.ink);
    pn.poly([x - 14, 86], [x + 104, 86], [x + 84, 64], [x + 6, 64]).fill({ c: P.night, s: P.ink, l: P.blue1 }, { sh: 1 });
  }
  pn.poly([-4, 142], [near.w, 142], [near.w, 114], [-4, 114]).fill({ c: P.gray2, s: P.gray1 }, { sh: 1 });
  pn.poly([-4, 116], [near.w, 116], [near.w, 107], [-4, 107]).fill({ c: P.night, s: P.ink, l: P.blue1 }, { sh: 1 });
  haze(near, P.gray0, 0.16, 90, 80);
  const g = land(len, [[G, P.gray0], [VH, P.gray0]], P.ink, [breach], 0);
  const p = new Painter(g);
  slabs(g, 0, breach.x0 - 6, 141, P.gray1, P.gray0, P.ink2);
  slabs(g, breach.x1 + 6, len, 141, P.gray1, P.gray0, P.ink2);
  for (let i = 0; i < 260; i++) {
    // puddles
    const x = r() * len;
    const y = 150 + r() * 60;
    if (g.get(x, y) && i < 60) g.ellipse(x, y, 12 + r() * 12, 2.4, (a, b) => (dither(a, b, 0.6) ? P.blue1 : 0));
  }
  // parapet with loopholes
  const wall = (x0: number, x1: number) => {
    p.poly([x0, G + 14], [x1, G + 14], [x1, G - 16], [x0, G - 16]).fill({ c: P.gray3, s: P.gray1 }, { sh: 1 });
    p.poly([x0 - 2, G - 14], [x1 + 2, G - 14], [x1 + 2, G - 23], [x0 - 2, G - 23]).fill({ c: P.night, s: P.ink, l: P.blue2, pat: (u) => (u % 7 === 0 ? P.ink : 0) }, { sh: 1 });
    for (let x = x0 + 22, i = 0; x < x1 - 12; x += 40, i++) {
      if (i % 3 === 0) g.ellipse(x, G - 3, 4, 4, P.ink);
      else if (i % 3 === 1) g.rect(x - 2, G - 9, 5, 12, P.ink);
      else g.poly([[x - 5, G + 2], [x + 5, G + 2], [x, G - 8]], P.ink);
    }
  };
  wall(0, breach.x0 - 40);
  wall(breach.x1 + 40, len - 330);
  for (let x = 90; x < len - 400; x += 180) if (x < breach.x0 - 60 || x > breach.x1 + 50) banner(p, x, G + 12, 96, x % 360 === 90 ? { c: P.red1, s: P.red0 } : { c: P.blue1, s: P.blue0 }, P.gold2);
  for (const x of [180, 540, 900, 1160, 1640, 2000, 2300]) brazier(p, x, G + 18);
  for (const x of [330, 1020, 1800]) {
    // racks of spears
    p.poly([x, G + 16], [x + 50, G + 16], [x + 50, G + 12], [x, G + 12]).fill({ c: P.brown2, s: P.brown1 }, { sh: 0 });
    for (let i = 0; i < 6; i++) {
      p.cap([x + 4 + i * 8, G + 14], 0.9, [x + 6 + i * 8, G - 40], 0.9).fill({ c: P.brown3, s: P.brown2 }, { sh: 0 });
      p.poly([x + 4 + i * 8, G - 40], [x + 8 + i * 8, G - 40], [x + 6 + i * 8, G - 52]).fill({ c: P.steel, s: P.steel0 }, { sh: 0 });
    }
  }
  // breach bridged with siege timber
  const b = new Surface(breach.x1 - breach.x0 + 14, VH);
  gradient(b, [[G - 2, P.gray0], [G + 30, P.ink2], [VH, P.ink]]);
  g.blit(b, breach.x0 - 7, 0);
  g.rect(breach.x0 - 7, 0, b.w, G + 6, 0);
  ledge(p, breach.x0 - 7, breach.x1 + 7, { c: P.gray1, s: P.gray0, l: P.gray2 }, r);
  deck(p, breach.x0 - 14, breach.x1 + 14, breach.z0, breach.z1, { c: P.brown2, s: P.brown1 }, P.ink2);
  for (let x = breach.x0 + 20; x < breach.x1; x += 80) p.poly([x, breach.z1 + 10], [x + 9, breach.z1 + 10], [x + 26, VH], [x + 16, VH]).fill({ c: P.brown1, s: P.brown0 }, { sh: 1 });
  // the inner gate
  const gx = len - 190;
  p.poly([gx - 170, G + 14], [gx + 190, G + 14], [gx + 190, 30], [gx - 170, 30]).fill({ c: P.gray3, s: P.gray1 }, { sh: 1 });
  p.poly([gx - 80, G + 14], [gx + 80, G + 14], [gx + 80, 52], [gx - 80, 52]).fill({ c: P.brown1, s: P.brown0, pat: (u) => (u % 16 === 0 ? P.ink : 0) }, { sh: 1 });
  for (const y of [62, 92, 124]) p.poly([gx - 80, y], [gx + 80, y], [gx + 80, y + 6], [gx - 80, y + 6]).fill({ c: P.gray0, s: P.ink2, l: P.gray2 }, { sh: 0 });
  for (let x = gx - 72; x < gx + 78; x += 12) for (const y of [65, 95, 127]) g.rect(x, y, 2, 2, P.gold2);
  g.rect(gx - 1, 52, 2, G - 38, P.ink);
  for (const d of [-1, 1]) g.ring(gx + d * 11, 108, 6, P.gold2, 2);
  p.poly([gx - 196, 34], [gx + 196, 34], [gx + 160, -4], [gx - 160, -4]).fill({ c: P.night, s: P.ink, l: P.blue2, pat: (u) => (u % 7 === 0 ? P.ink : 0) }, { sh: 1 });
  for (const x of [gx - 112, gx + 112]) {
    brazier(p, x, G + 20);
    g.ellipse(x, 66, 13, 13, P.ink);
    g.ring(x, 66, 11, P.gold2, 3);
    g.ellipse(x, 66, 4, 4, P.gold2);
  }
  grain(g, 7, 0.006);
  const flash = (t: number) => {
    const k = t % 420;
    return k < 5 || (k > 9 && k < 13);
  };
  return {
    back: [{ s: sky, f: 0.02 }, { s: far, f: 0.08 }, { s: mid, f: 0.16 }, { s: near, f: 0.5 }, { s: g, f: 1 }],
    front: [empty()],
    live(s, cam, t) {
      if (flash(t)) for (let y = 0; y < 96; y++) for (let x = 0; x < VW; x++) if (s.data[y * s.w + x] === P.ink2 || s.data[y * s.w + x] === P.night) s.data[y * s.w + x] = P.blue3;
      for (const x of [180, 540, 900, 1160, 1640, 2000, 2300]) if (Math.abs(x - cam - VW / 2) < 220) fire(s, x - cam - 1, G, 22, t + x);
      for (const x of [gx - 112, gx + 112]) if (x - cam < VW + 20) fire(s, x - cam, G + 2, 28, t);
    },
    over: (s, cam, t) => rainfall(s, cam, t, 90),
  };
}

// ------------------------------------------------------------ 10: the golden keep
export const S10 = { len: 2500 };
export function stage10(): StageArt {
  const { len } = S10;
  const r = rng(100);
  // through the open screens: night garden and moon
  const sky = layer(len, 0.02);
  gradient(sky, [[0, P.night], [70, P.blue0], [120, P.blue1], [VH, P.blue1]]);
  stars(sky, 160, 90, r);
  moon(sky, 210, 60, 28, P.gold3, P.gold1);
  const far = layer(len, 0.1);
  hills(far, 128, 34, P.blue0, P.night, P.blue1, rng(5), 0.012);
  const mid = layer(len, 0.4);
  const pm = new Painter(mid);
  for (let x = 0; x < mid.w; x += 30) if (r() < 0.8) deadTree(pm, x + r() * 20, 138, 60 + r() * 30, r, { c: P.night, s: P.ink });
  const g = new Surface(len, VH);
  const p = new Painter(g);
  // polished floor
  gradient(g, [[G, P.brown0], [G + 14, P.red0], [G + 60, P.brown2], [VH, P.brown1]]);
  g.rect(0, 0, len, G, 0);
  for (let i = 0; i < 9; i++) {
    const y = G + 5 + i * i * 1.15 + i * 2;
    g.rect(0, y, len, 1, P.brown0);
  }
  for (let x = -200; x < len; x += 58) g.line(x + 60, G, x, VH, P.brown0);
  strokes(g, r, 900, [P.brown3, P.red1], G + 6, 12);
  // red carpet towards the throne
  p.poly([len - 960, 156], [len, 156], [len, 190], [len - 984, 190]).fill({ c: P.red1, s: P.red0, l: P.red2, pat: (_u, v) => (v === 159 || v === 187 ? P.gold2 : 0) }, { sh: 0 });
  // walls: painted golden screens between open bays
  const screen = (x: number, w: number, kind: number) => {
    p.poly([x, G + 4], [x + w, G + 4], [x + w, 26], [x, 26]).fill({ c: P.gold2, s: P.gold1, l: P.gold3 }, { sh: 1 });
    for (let i = 0; i < w * 1.6; i++) g.rect(x + 3 + r() * (w - 10), 30 + r() * 92, 3 + r() * 5, 1, r() < 0.5 ? P.gold3 : P.gold1);
    if (kind === 0) {
      // pine
      p.cap([x + w * 0.2, G], 6, [x + w * 0.42, 86], 4);
      p.cap([x + w * 0.42, 86], 4, [x + w * 0.3, 58], 3);
      p.cap([x + w * 0.42, 86], 3, [x + w * 0.78, 74], 1.6).fill({ c: P.brown1, s: P.brown0 }, { sh: 1 });
      for (const [a, b, q] of [[0.3, 50, 18], [0.62, 68, 15], [0.84, 72, 12], [0.14, 72, 12], [0.5, 42, 12]]) p.cap([x + w * a - q * 0.5, b], q * 0.42, [x + w * a + q * 0.5, b], q * 0.42).fill({ c: P.pine2, s: P.pine1, l: P.moss }, { sh: 1 });
    } else if (kind === 1) {
      // waves
      for (let k = 0; k < 4; k++) for (let i = 0; i < w / 15; i++) for (const [q, c] of [[9, P.blue1], [6.5, P.foam], [4.5, P.blue2]] as const) if (x + i * 15 + (k & 1) * 7 + 9 < x + w - 1) g.ellipse(x + 10 + i * 15 + (k & 1) * 7, 92 + k * 9, q, q * 0.8, c);
      g.ellipse(x + w * 0.66, 54, 13, 13, P.red2);
    } else {
      // cranes
      for (const [a, b, k] of [[0.3, 56, 1], [0.68, 84, 0.8]]) {
        const cx = x + w * a;
        p.poly([cx - 20 * k, b - 14 * k], [cx + 2 * k, b], [cx + 22 * k, b - 16 * k], [cx + 8 * k, b + 6 * k], [cx - 8 * k, b + 6 * k]).fill({ c: P.white, s: P.gray3 }, { sh: 1 });
        g.line(cx + 6 * k, b + 3, cx + 20 * k, b + 9 * k, P.ink, 2);
        g.rect(cx + 19 * k, b + 8 * k, 3, 2, P.red2);
        g.line(cx - 8 * k, b + 5, cx - 22 * k, b + 11 * k, P.ink);
      }
    }
    g.frame(x, 26, w, G - 22, P.ink);
    g.frame(x + 1, 27, w - 2, G - 24, P.red1);
  };
  const lacquer: Mat = { c: P.red1, s: P.red0, l: P.red2 };
  const bay = 132;
  for (let i = 0; i * bay < len; i++) {
    const x = i * bay;
    if (i % 3 === 1 && x < len - 420) {
      // open to the garden, with a railing
      p.poly([x, G + 4], [x + bay, G + 4], [x + bay, G - 3], [x, G - 3]).fill(lacquer, { sh: 0 });
      p.poly([x, G - 18], [x + bay, G - 18], [x + bay, G - 22], [x, G - 22]).fill(lacquer, { sh: 0 });
      for (let k = 14; k < bay; k += 26) g.rect(x + k, G - 18, 3, 16, P.red1);
      paperLantern(p, x + bay / 2, 40, 1.5, true, { c: P.gold2, s: P.gold1, l: P.gold3 });
    } else screen(x + 6, bay - 12, (i * 2 + (i >> 2)) % 3);
  }
  // ceiling beam and transom
  p.poly([0, 28], [len, 28], [len, -2], [0, -2]).fill({ c: P.brown1, s: P.brown0, pat: (u, v) => (v > 8 && v < 22 && ((u + v) % 12 === 0 || (u - v + 1200) % 12 === 0) ? P.gold1 : 0) }, { sh: 1 });
  p.poly([0, 32], [len, 32], [len, 25], [0, 25]).fill({ c: P.red1, s: P.red0, l: P.gold2 }, { sh: 1 });
  for (let i = 0; i * bay < len; i++) pillar(p, i * bay, 24, G + 8, 7, lacquer, P.gold2);
  for (const x of [300, 830, 1360]) {
    // suits of armour on stands
    p.poly([x - 14, G + 10], [x + 14, G + 10], [x + 11, G - 10], [x - 11, G - 10]).fill({ c: P.blue1, s: P.blue0, l: P.blue2, pat: (_u, v) => (v % 4 === 0 ? P.gold1 : 0) }, { sh: 1 });
    p.poly([x - 18, G - 8], [x + 18, G - 8], [x + 13, G - 26], [x - 13, G - 26]).fill({ c: P.ink2, s: P.ink, l: P.gold1 }, { sh: 1 });
    p.disc([x, G - 33], 7).fill({ c: P.ink2, s: P.ink, l: P.gray1 }, { sh: 1 });
    for (const d of [-1, 1]) p.poly([x + d * 3, G - 39], [x + d * 6, G - 37], [x + d * 13, G - 54]).fill({ c: P.gold2, s: P.gold1 }, { sh: 0 });
    g.rect(x - 4, G - 34, 8, 2, P.red2);
  }
  // the throne dais
  const tx = len - 190;
  p.poly([tx - 100, G + 12], [tx + 100, G + 12], [tx + 92, G - 2], [tx - 92, G - 2]).fill({ c: P.ink2, s: P.ink, l: P.gold2 }, { sh: 1 });
  p.poly([tx - 70, G - 2], [tx + 70, G - 2], [tx + 64, G - 12], [tx - 64, G - 12]).fill({ c: P.red1, s: P.red0, l: P.gold2 }, { sh: 1 });
  for (let i = 0; i < 16; i++) {
    const a = Math.PI + (i / 15) * Math.PI;
    p.poly([tx, 84], [tx + Math.cos(a) * 58, 84 + Math.sin(a) * 50], [tx + Math.cos(a + 0.12) * 58, 84 + Math.sin(a + 0.12) * 50]).fill({ c: P.white, s: P.gold3 }, { sh: 0, outline: false });
  }
  g.ellipse(tx, 70, 21, 21, P.red1);
  g.ring(tx, 70, 21, P.gold2, 3);
  p.poly([tx - 24, G - 10], [tx + 24, G - 10], [tx + 20, G - 40], [tx - 20, G - 40]).fill({ c: P.ink2, s: P.ink, l: P.gold2 }, { sh: 1 });
  p.poly([tx - 18, G - 10], [tx + 18, G - 10], [tx + 18, G - 18], [tx - 18, G - 18]).fill({ c: P.plum1, s: P.plum0, l: P.plum2 }, { sh: 1 });
  for (const x of [tx - 118, tx + 118]) brazier(p, x, G + 14);
  grain(g, 8, 0.004);
  const f = layer(len, 1.4);
  const pf = new Painter(f);
  for (let x = 300; x < f.w - 300; x += 640) pillar(pf, x, -4, VH + 4, 15, { c: P.red0, s: P.ink2, l: P.red1 }, P.gold0);
  return {
    back: [{ s: sky, f: 0.02 }, { s: far, f: 0.1 }, { s: mid, f: 0.4 }, { s: g, f: 1 }],
    front: [empty(), { s: f, f: 1.4 }],
    live(s, cam, t) {
      for (const x of [tx - 118, tx + 118]) if (x - cam < VW + 20) fire(s, x - cam, G - 4, 30, t);
    },
    over: (s, cam, t) => embers(s, cam, t, 16, [P.gold2, P.gold3], 0.22),
  };
}

// ------------------------------------------------------------ the arena
export const S0 = { len: VW };
export function arena(): StageArt {
  const r = rng(24);
  const sky = new Surface(VW, VH);
  gradient(sky, [[0, P.night], [40, P.blue0], [70, P.plum1], [VH, P.plum1]]);
  stars(sky, 60, 40, r);
  moon(sky, 192, 20, 14, P.paper, P.gold2);
  const g = new Surface(VW, VH);
  const p = new Painter(g);
  // stands
  p.poly([-4, 118], [VW + 4, 118], [VW + 4, 34], [-4, 34]).fill({ c: P.brown0, s: P.ink2 }, { sh: 0 });
  for (let k = 0; k < 4; k++) g.rect(0, 46 + k * 18, VW, 2, P.brown1);
  crowdRows(g, 4, 146, 42, 5, r);
  crowdRows(g, 240, 384, 42, 5, r);
  // roofs over the stands
  for (const [x0, x1] of [[-10, 142], [242, 394]]) {
    p.poly([x0, 34], [x1, 34], [x1 - 14, 16], [x0 + 14, 16]).fill({ c: P.gray0, s: P.ink2, l: P.gray1, pat: (u) => (u % 6 === 0 ? P.ink2 : 0) }, { sh: 1 });
    lanternString(p, Math.max(0, x0), Math.min(VW, x1), 34, 5);
    for (const x of [x0 + 14, x1 - 14]) p.poly([x - 3, 116], [x + 3, 116], [x + 3, 32], [x - 3, 32]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 1 });
  }
  // gate of the champions
  p.poly([146, G + 8], [238, G + 8], [238, 48], [146, 48]).fill({ c: P.gray2, s: P.gray1, l: P.gray3, pat: (u, v) => ((u + (v >> 3) * 6) % 14 === 0 || v % 8 === 0 ? P.gray1 : 0) }, { sh: 1 });
  g.rect(164, 66, 56, G - 60, P.ink);
  for (let x = 168; x < 220; x += 9) p.poly([x, 66], [x + 3, 66], [x + 3, G - 6], [x + 1.5, G], [x, G - 6]).fill({ c: P.steel0, s: P.gray0, l: P.steel }, { sh: 0 });
  for (const y of [82, 104]) g.rect(164, y, 56, 3, P.gray1);
  p.poly([134, 52], [250, 52], [236, 32], [148, 32]).fill({ c: P.red1, s: P.red0, l: P.gold2, pat: (u) => (u % 6 === 0 ? P.red0 : 0) }, { sh: 1 });
  g.ellipse(192, 57, 7, 7, P.ink);
  g.ring(192, 57, 6, P.gold2, 2);
  // timber wall of the pit
  p.poly([-4, G + 10], [146, G + 10], [146, G - 14], [-4, G - 14]).fill({ c: P.brown2, s: P.brown1, pat: (u) => (u % 12 === 0 ? P.brown0 : 0) }, { sh: 1 });
  p.poly([238, G + 10], [VW + 4, G + 10], [VW + 4, G - 14], [238, G - 14]).fill({ c: P.brown2, s: P.brown1, pat: (u) => (u % 12 === 0 ? P.brown0 : 0) }, { sh: 1 });
  for (const [x0, x1] of [[-4, 146], [238, VW + 4]]) p.poly([x0, G - 12], [x1, G - 12], [x1, G - 18], [x0, G - 18]).fill({ c: P.red1, s: P.red0, l: P.red2 }, { sh: 0 });
  // sand
  const sand = new Surface(VW, VH);
  gradient(sand, [[G + 9, P.brown2], [G + 16, P.paper3], [G + 44, P.paper2], [VH, P.paper3]]);
  for (let y = G + 9; y < VH; y++) for (let x = 0; x < VW; x++) g.data[y * VW + x] = sand.data[y * VW + x];
  strokes(g, r, 900, [P.paper3, P.paper, P.brown3], G + 12);
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2;
    g.ellipse(192 + Math.cos(a) * 170, 174 + Math.sin(a) * 31, 4, 1.4, P.paper);
  }
  for (const x of [128, 256]) brazier(p, x, G + 15);
  for (const x of [20, 364]) banner(p, x, G + 10, 78, { c: P.ink2, s: P.ink }, P.gold2);
  grain(g, 4, 0.006);
  return {
    back: [{ s: sky, f: 0 }, { s: g, f: 1 }],
    front: [empty()],
    live(s, _cam, t) {
      // waving arms in the stands
      for (let i = 0; i < 34; i++) {
        const side = i % 2 ? 240 : 4;
        const x = side + ((i * 41) % 140);
        const y = 48 + ((i * 29) % 58);
        const k = Math.sin(t * 0.12 + i * 1.7);
        if (k > 0.1) {
          s.line(x, y + 6, x + (i % 3) - 1, y - k * 6, P.skin1, 2);
          if (i % 5 === 0) s.rect(x - 2, y - k * 6 - 4, 6, 4, i % 2 ? P.red2 : P.gold2);
        }
      }
      for (const x of [128, 256]) fire(s, x, G - 3, 26, t + x);
    },
    over: (s, cam, t) => embers(s, cam, t, 8, [P.gold2, P.red2], 0.3),
  };
}
