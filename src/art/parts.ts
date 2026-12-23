// Building blocks shared by every costume: cloth, limbs, armour, weapons.
import { P } from '../gfx/palette.ts';
import { along, drawSmear } from '../gfx/rig.ts';
import type { Bitmap, Joints, Mat, Painter } from '../gfx/rig.ts';
import type { Pt } from '../gfx/surface.ts';

// ---------- materials & textile patterns ----------
export const dark = (m: Mat): Mat => ({ c: m.s, s: m.s, pat: undefined });
export const M = {
  skin: { c: P.skin2, s: P.skin1 } as Mat,
  skinD: { c: P.skin1, s: P.skin0 } as Mat,
  tabi: { c: P.white, s: P.gray3 } as Mat,
  tabiD: { c: P.gray3, s: P.gray2 } as Mat,
  sandal: { c: P.paper3, s: P.brown2 } as Mat,
  black: { c: P.ink2, s: P.ink } as Mat,
  steel: { c: P.steel, s: P.steel0 } as Mat,
  gold: { c: P.gold2, s: P.gold1, l: P.gold3 } as Mat,
  iron: { c: P.gray1, s: P.gray0, l: P.gray2 } as Mat,
};
export const seigaiha = (c: number) => (u: number, v: number) => {
  const row = v >> 2;
  const x = (u + (row & 1) * 4) & 7;
  return (v & 3) === [3, 1, 0, 0, 0, 0, 1, 3][x] ? c : 0;
};
export const dots = (c: number, n = 5) => (u: number, v: number) => (u % n === 0 && (v + ((u / n) & 1) * 2) % n === 0 ? c : 0);
export const stripes = (c: number, n = 4) => (u: number, _v: number) => (u % n === 0 ? c : 0);
export const checks = (c: number) => (u: number, v: number) => (((u >> 1) + (v >> 1)) & 3) === 0 ? c : 0;
export const lacing = (c: number) => (u: number, v: number) => (v % 4 === 0 ? P.ink : v % 4 === 2 && u % 3 === 0 ? c : 0);

// ---------- body building blocks ----------
export const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const off = (a: Pt, x: number, y: number): Pt => [a[0] + x, a[1] + y];
/** Torso-local point: u forward, v up from the hips. */
export const body = (j: Joints, u: number, v: number): Pt => along(j.pelvis, 90 - j.lean, v * j.S, -u * j.S);

export function foot(p: Painter, j: Joints, near: boolean, m: Mat, sole?: Mat): void {
  const f = near ? j.fF : j.fB;
  const toe = (near ? j.pose.toeF : j.pose.toeB) ?? (Math.abs(j.lean) > 60 ? 70 : 0);
  const S = j.S;
  if (sole) p.cap(along(f, toe, -2 * S, -1.6 * S), 1.2 * S, along(f, toe, 5.5 * S, -1.6 * S), 1.2 * S).fill(sole);
  p.cap(along(f, toe, -0.5 * S, 0), 2.3 * S, along(f, toe, 4.5 * S, -0.6 * S), 1.7 * S).fill(m);
}

export function leg(p: Painter, j: Joints, near: boolean, thigh: Mat, shin: Mat, rt = 4.6): void {
  const [h, k, f] = near ? [j.hipF, j.kF, j.fF] : [j.hipB, j.kB, j.fB];
  const S = j.S;
  p.cap(k, 3 * S, off(f, 0, -1), 2.2 * S).fill(shin);
  p.cap(h, rt * S, k, 3.3 * S).fill(thigh);
}

export function hakama(p: Painter, j: Joints, near: boolean, m: Mat, hem = 7.5): void {
  const [h, k, f] = near ? [j.hipF, j.kF, j.fF] : [j.hipB, j.kB, j.fB];
  const S = j.S;
  const e = lerp(k, f, 0.86);
  const L = Math.hypot(f[0] - k[0], f[1] - k[1]) || 1;
  const n: Pt = [-(f[1] - k[1]) / L, (f[0] - k[0]) / L];
  const back = 1.5 - j.sway * 3;
  const w = hem * S;
  p.cap(h, 5.6 * S, k, 5.6 * S);
  p.poly(
    off(k, n[0] * 5.4 * S, n[1] * 5.4 * S),
    off(e, n[0] * (w + back * S), n[1] * (w + back * S)),
    off(e, -n[0] * w * 0.75, -n[1] * w * 0.75),
    off(k, -n[0] * 5.4 * S, -n[1] * 5.4 * S),
  );
  p.fill(m, {
    anchor: k,
    folds: [
      [lerp(h, k, 0.6), lerp(k, off(e, n[0] * 3 * S, n[1] * 3 * S), 0.98)],
      [k, off(e, -n[0] * 2 * S, -n[1] * 2 * S)],
    ],
    foldC: m.s === P.ink ? P.ink : m.s,
  });
}

export function sleeve(p: Painter, j: Joints, near: boolean, m: Mat, fore: Mat, hand: Mat, droop = 7, len = 0.55): void {
  const [s, e, h] = near ? [j.sF, j.eF, j.hF] : [j.sB, j.eB, j.hB];
  const S = j.S;
  p.cap(e, 2.7 * S, h, 2.1 * S).fill(fore);
  p.disc(h, 2.5 * S).fill(hand);
  const c = lerp(e, h, len);
  p.cap(s, 4.9 * S, e, 4.3 * S);
  if (droop > 0) {
    const sw = j.sway * -4 * S;
    p.poly(off(e, 0, -4.2 * S), off(c, 0, -3 * S), off(c, sw, droop * S), off(e, -2 * S + sw, droop * S), off(e, -4 * S, 0));
  } else p.cap(e, 4.3 * S, c, 3.4 * S);
  p.fill(m, { anchor: e });
}

export function bareArm(p: Painter, j: Joints, near: boolean, m: Mat, r = 3.6, cuff?: Mat): void {
  const [s, e, h] = near ? [j.sF, j.eF, j.hF] : [j.sB, j.eB, j.hB];
  const S = j.S;
  p.cap(s, (r + 1) * S, e, r * S);
  p.cap(e, r * 0.95 * S, h, r * 0.7 * S);
  p.disc(h, (r * 0.75 + 0.5) * S).fill(m);
  if (cuff) p.cap(lerp(e, h, 0.45), r * S, lerp(e, h, 0.75), r * 0.9 * S).fill(cuff);
}

export function torso(p: Painter, j: Joints, m: Mat, o: { chest?: number; waist?: number; collar?: number; open?: Mat } = {}): void {
  const c = o.chest ?? 7;
  const w = o.waist ?? 5.4;
  const b = (u: number, v: number) => body(j, u, v);
  p.poly(b(-w, -2), b(w, -2), b(c - 0.5, 12), b(c - 1.5, 18.5), b(1, 21), b(-c + 1.5, 19.5), b(-c, 13));
  p.fill(m, { anchor: b(0, 0) });
  if (o.open) {
    p.poly(b(2, 20), b(5.5, 18), b(4.8, 7), b(3.4, 7)).fill(o.open, { outline: false, sh: 0 });
  }
  if (o.collar !== undefined) {
    const s = p.s;
    s.path([b(-1, 20.5), b(3.6, 7)], o.collar, 2);
    s.path([b(5.5, 19.5), b(3.4, 9)], o.collar, 2);
    s.path([b(-2.4, 20), b(2.4, 7)], P.ink);
  }
}

export function belt(p: Painter, j: Joints, m: Mat, w = 6, v0 = 0, v1 = 4.5): void {
  const b = (u: number, v: number) => body(j, u, v);
  p.poly(b(-w, v0), b(w, v0), b(w, v1), b(-w, v1)).fill(m, { sh: 1 });
}

export function neck(p: Painter, j: Joints, m: Mat): void {
  p.cap(body(j, 0.5, 18), 3 * j.S, body(j, 1.5, 24), 2.8 * j.S).fill(m);
}

export function streamer(p: Painter, j: Joints, from: Pt, len: number, r0: number, r1: number, m: Mat, droop: number, phase = 0): void {
  let a = from;
  const n = 5;
  if (Math.abs(j.lean) > 60) droop = Math.min(droop, 2);
  const pull = 0.35 + Math.abs(j.sway) * 0.65;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const wob = Math.sin(phase + j.sway * 5 + i * 1.3) * (1 + Math.abs(j.sway)) * j.S;
    const b: Pt = [a[0] - (len / n) * pull * j.S, a[1] + (droop / n) * (1.25 - pull) * j.S * (1 + t) + wob * 0.6];
    p.cap(a, (r0 + (r1 - r0) * t) * j.S, b, (r0 + (r1 - r0) * (t + 1 / n)) * j.S);
    a = b;
  }
  p.fill(m);
}

// ---------- weapons ----------
export function blade(p: Painter, o: Pt, a: number, len: number, S: number, wrap: Mat, gold = false, reverse = false): void {
  const q = (x: number, y: number) => along(o, a, x * S, (reverse ? -y : y) * S);
  p.cap(q(-7, 0), 1.2 * S, q(3, 0), 1.2 * S).fill(wrap, { sh: 0 });
  const top: Pt[] = [];
  const bot: Pt[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const x = 4 + t * len;
    const c = t * t * len * 0.1;
    top.push(q(x, c + 1.1));
    bot.push(q(x - (i === 6 ? 3 : 0), c - 1.1));
  }
  p.poly(...top, ...bot.reverse()).fill(gold ? { c: P.gold2, s: P.gold2, l: P.gold3 } : { c: P.steel, s: P.steel0 }, { sh: 0 });
  p.cap(q(3.6, -2.4), 0.9 * S, q(3.6, 2.4), 0.9 * S).fill(M.gold, { sh: 0 });
}

export function spear(p: Painter, o: Pt, a: number, S: number): void {
  const q = (x: number, y: number) => along(o, a, x * S, y * S);
  p.cap(q(-24, 0), 0.9 * S, q(24, 0), 0.9 * S).fill({ c: P.brown2, s: P.brown1 }, { sh: 1 });
  p.poly(q(24, -2), q(27, -2.6), q(38, 0), q(27, 2.6), q(24, 2)).fill(M.steel, { sh: 0 });
  p.cap(q(22, 0), 1.7 * S, q(24, 0), 1.7 * S).fill({ c: P.red1, s: P.red0 }, { sh: 0 });
}

export function shakujo(p: Painter, o: Pt, a: number, S: number): void {
  const q = (x: number, y: number) => along(o, a, x * S, y * S);
  p.cap(q(-22, 0), 1 * S, q(24, 0), 1 * S).fill({ c: P.brown2, s: P.brown1 }, { sh: 1 });
  p.disc(q(29, 0), 5.2 * S).fill(M.gold, { sh: 1 });
  const c = q(29, 0);
  p.s.ellipse(c[0], c[1], 3 * S, 3 * S, P.ink);
  p.s.ellipse(c[0], c[1], 2.4 * S, 2.4 * S, P.blue1);
  p.cap(q(24, 0), 1.2 * S, q(37, 0), 0.6 * S).fill(M.gold, { sh: 0 });
  for (const s of [-1, 1]) p.disc(off(q(29, 5 * s), 0, 2 * S), 1.3 * S).fill(M.gold, { sh: 0 });
}

export function kanabo(p: Painter, o: Pt, a: number, S: number, len = 32, r = 4): void {
  const q = (x: number, y: number) => along(o, a, x * S, y * S);
  p.cap(q(-6, 0), 1.6 * S, q(8, 0), 1.6 * S).fill({ c: P.red1, s: P.red0 }, { sh: 1 });
  p.cap(q(9, 0), r * 0.62 * S, q(len, 0), r * S).fill(M.iron);
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 0, 1]) {
      const c = q(14 + i * ((len - 14) / 3.4) + (s ? 0 : 3), s * r * 0.75);
      p.s.rect(c[0] - 1, c[1] - 1, 2, 2, P.gray3);
      p.s.px(c[0], c[1] + 1, P.ink);
    }
  p.disc(q(-7, 0), 2.2 * S).fill(M.gold, { sh: 0 });
}

export const smear = (p: Painter, j: Joints) => {
  if (j.pose.smear) drawSmear(p.s, j.hF, j.pose.smear, j.S);
};

export const recolor = (b: Bitmap, map: [number, number][]): Bitmap => {
  const s = structuredClone(b.s) as unknown as Bitmap['s'];
  Object.setPrototypeOf(s, Object.getPrototypeOf(b.s));
  for (let i = 0; i < s.data.length; i++) for (const [a, c] of map) if (b.s.data[i] === a) s.data[i] = c;
  return { s, ax: b.ax, ay: b.ay };
};

export const head = (p: Painter, j: Joints, b: Bitmap, scale = 1) => p.stamp(b, j.neck, j.headRot, scale);

export function naginata(p: Painter, o: Pt, a: number, S: number): void {
  const q = (x: number, y: number) => along(o, a, x * S, y * S);
  p.cap(q(-26, 0), 1 * S, q(22, 0), 1 * S).fill({ c: P.ink2, s: P.ink, l: P.red1 }, { sh: 1 });
  p.poly(q(22, -1.6), q(30, -2.4), q(40, 3.4), q(32, 3), q(22, 1.8)).fill(M.steel, { sh: 0 });
  p.cap(q(21, -2.4), 0.9 * S, q(21, 2.4), 0.9 * S).fill(M.gold, { sh: 0 });
}

export function bow(p: Painter, o: Pt, a: number, S: number, draw: number): void {
  const q = (x: number, y: number) => along(o, a, x * S, y * S);
  const pts: Pt[] = [];
  for (let i = 0; i <= 10; i++) {
    const v = i / 10 - 0.42;
    pts.push(q(5 - Math.abs(v) * 24 * (0.8 + Math.abs(v)) * 0.55, v * 48));
  }
  const nock = q(-3 - draw * 11, 0);
  p.s.path([pts[0], nock, pts[10]], P.gray3);
  if (draw > 0) {
    p.s.path([nock, q(20, 0)], P.paper, 1);
    p.poly(q(18, -1.8), q(24, 0), q(18, 1.8)).fill(M.steel, { sh: 0 });
  }
  for (let i = 0; i < 10; i++) p.cap(pts[i], 1.1 * S, pts[i + 1], 1.1 * S);
  p.fill({ c: P.red1, s: P.red0 }, { sh: 0 });
}

export function anchor(p: Painter, o: Pt, a: number, S: number): void {
  const q = (x: number, y: number) => along(o, a, x * S, y * S);
  p.cap(q(-10, 0), 1.7 * S, q(34, 0), 2 * S).fill(M.iron);
  p.cap(q(-3, -7), 1.4 * S, q(-3, 7), 1.4 * S).fill(M.iron);
  for (const k of [-1, 1]) {
    p.cap(q(34, 0), 2.4 * S, q(29, 9 * k), 2 * S);
    p.cap(q(29, 9 * k), 2 * S, q(22, 13 * k), 1 * S);
    p.poly(q(19, 10 * k), q(25, 16 * k), q(27, 8 * k));
  }
  p.fill(M.iron);
  p.s.ring(...q(-13, 0), 3 * S, P.gray2, 2);
}

/** A length of bone with knuckles at both ends. */
export function bone(p: Painter, a: Pt, b: Pt, S: number, r = 1.3): void {
  p.cap(a, r * S, b, r * S);
  p.disc(a, (r + 0.9) * S);
  p.disc(b, (r + 0.7) * S);
  p.fill({ c: P.foam, s: P.gray2, l: P.white }, { sh: 1 });
}
