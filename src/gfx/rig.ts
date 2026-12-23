// A tiny software "puppet" rig. Poses are described by where the hips, hands
// and feet are; elbows and knees are solved, then every body part is
// rasterised as a rounded, multi-tone shape with a dark coloured outline.
import { P } from './palette.ts';
import { Surface, crop, dither, mix, scanPoly } from './surface.ts';
import type { Pt, Sprite } from './surface.ts';

export interface Smear {
  a0: number;
  a1: number;
  r: number;
  c?: number;
  c2?: number;
}

/** All positions in pixels, x forward, y up, origin on the ground between the feet. */
export interface Pose {
  hip: Pt;
  lean: number; // torso, degrees, + = forward
  head?: number; // head rotation override, degrees, + = forward
  hF: Pt; // near hand, relative to the shoulders
  hB?: Pt; // far hand
  fF: Pt; // near foot
  fB: Pt; // far foot
  toeF?: number;
  toeB?: number;
  w?: number; // weapon angle, 0 forward, 90 up
  wB?: number;
  two?: boolean; // both hands on the weapon
  smear?: Smear;
  sway?: number; // cloth / hair streaming, -1..1
  noWeapon?: boolean;
  draw?: number; // bowstring, 0 at rest .. 1 full draw
}

export interface Mat {
  c: number;
  s: number;
  l?: number;
  pat?: (u: number, v: number) => number;
}

export interface Joints {
  S: number;
  pelvis: Pt;
  neck: Pt;
  sF: Pt;
  sB: Pt;
  eF: Pt;
  eB: Pt;
  hF: Pt;
  hB: Pt;
  hipF: Pt;
  hipB: Pt;
  kF: Pt;
  kB: Pt;
  fF: Pt;
  fB: Pt;
  lean: number;
  headRot: number;
  sway: number;
  pose: Pose;
}

export interface Costume {
  id: string;
  scale: number;
  draw(p: Painter, j: Joints): void;
}

const RAD = Math.PI / 180;

export class Painter {
  s: Surface;
  private m: Uint8Array;
  private x0 = 0;
  private x1 = 0;
  private y0 = 0;
  private y1 = -1;

  constructor(s: Surface) {
    this.s = s;
    this.m = new Uint8Array(s.w * s.h);
    this.reset();
  }

  private reset(): void {
    // only the touched rows need clearing; stage layers are thousands of pixels wide
    for (let y = this.y0; y <= this.y1; y++) this.m.fill(0, y * this.s.w + this.x0, y * this.s.w + this.x1 + 1);
    this.x0 = this.s.w;
    this.y0 = this.s.h;
    this.x1 = -1;
    this.y1 = -1;
  }

  private span(y: number, a: number, b: number): void {
    this.m.fill(1, y * this.s.w + a, y * this.s.w + b);
    if (a < this.x0) this.x0 = a;
    if (b - 1 > this.x1) this.x1 = b - 1;
    if (y < this.y0) this.y0 = y;
    if (y > this.y1) this.y1 = y;
  }

  poly(...pts: Pt[]): this {
    scanPoly(pts, this.s.w, this.s.h, (y, a, b) => this.span(y, a, b));
    return this;
  }

  /** Tapered capsule. */
  cap(a: Pt, ra: number, b: Pt, rb: number): this {
    const r = Math.max(ra, rb);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L = dx * dx + dy * dy || 1;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - r)); y <= Math.min(this.s.h - 1, Math.ceil(Math.max(a[1], b[1]) + r)); y++)
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - r)); x <= Math.min(this.s.w - 1, Math.ceil(Math.max(a[0], b[0]) + r)); x++) {
        const px = x + 0.5 - a[0];
        const py = y + 0.5 - a[1];
        const t = Math.max(0, Math.min(1, (px * dx + py * dy) / L));
        const q = (px - dx * t) ** 2 + (py - dy * t) ** 2;
        const rr = ra + (rb - ra) * t;
        if (q <= rr * rr) this.span(y, x, x + 1);
      }
    return this;
  }

  disc(c: Pt, r: number): this {
    return this.cap(c, r, c, r);
  }

  private creases(folds: [Pt, Pt][], c: number, at: (x: number, y: number) => boolean): void {
    for (const [a, b] of folds) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
      for (let k = 0; k <= n; k++) {
        const x = Math.floor(a[0] + ((b[0] - a[0]) * k) / n);
        const y = Math.floor(a[1] + ((b[1] - a[1]) * k) / n);
        if (at(x, y)) this.s.data[y * this.s.w + x] = c;
      }
    }
  }

  /**
   * Paint the accumulated mask with rounded five-tone modelling and a coloured
   * outline. `folds` are creases clipped to the shape; `sh: 0` keeps it flat.
   */
  fill(mat: Mat, o: { outline?: boolean; anchor?: Pt; folds?: [Pt, Pt][]; foldC?: number; sh?: number } = {}): void {
    const { s, m } = this;
    const W = s.w;
    if (this.x1 < 0) return;
    const ax = Math.round(o.anchor?.[0] ?? 0);
    const ay = Math.round(o.anchor?.[1] ?? 0);
    const sh = o.sh ?? 2;
    const outline = o.outline !== false;
    const at = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < s.h && m[y * W + x] === 1;
    const deep = mix(mat.s, P.ink, 0.42);
    const light = mat.l ?? mix(mat.c, P.white, 0.26);
    const spec = mix(light, P.white, 0.45);
    const edge = mix(mat.s, P.ink, 0.78);
    const big = Math.min(this.x1 - this.x0, this.y1 - this.y0);
    const k = big > 16 ? 2 : 1;
    for (let y = Math.max(0, this.y0 - 1); y <= Math.min(s.h - 1, this.y1 + 1); y++)
      for (let x = Math.max(0, this.x0 - 1); x <= Math.min(W - 1, this.x1 + 1); x++) {
        const i = y * W + x;
        if (m[i]) {
          let c = mat.c;
          const p = mat.pat ? mat.pat(x - ax + 640, y - ay + 640) : 0;
          if (p) c = p;
          if (sh) {
            if (!at(x - k, y) || !at(x, y + k)) c = p ? mix(p, P.ink, 0.45) : big > 5 ? deep : mat.s;
            else if (!at(x - 1 - 2 * k, y) || !at(x - 1, y + 1 + k * 2)) c = p ? mix(p, P.ink, 0.22) : mat.s;
            else if (big > 9 && (!at(x - 2 - 3 * k, y) || !at(x, y + 2 + 3 * k)) && dither(x, y, 0.5)) c = p || mat.s;
            else if (big > 5 && !at(x + 1, y - 1)) c = p ? c : big > 9 ? spec : light;
            else if (big > 9 && !at(x + 1 + k, y - 1 - k)) c = p ? c : light;
          }
          s.data[i] = c;
        } else if (outline && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) s.data[i] = at(x + 1, y) || at(x, y - 1) ? P.ink : edge;
      }
    if (o.folds) this.creases(o.folds, o.foldC ?? P.ink, at);
    this.reset();
  }

  /** Stamp a hand-pixelled bitmap, rotated in 90° steps or freely by nearest sampling. */
  stamp(b: Bitmap, at: Pt, rot: number, scale = 1): void {
    const r = Math.abs(rot) < 14 ? 0 : rot * RAD;
    const c = Math.cos(r);
    const sn = Math.sin(r);
    const R = Math.ceil(Math.hypot(b.s.w, b.s.h) * scale);
    const X = Math.round(at[0]);
    const Y = Math.round(at[1]);
    for (let y = -R; y <= R; y++)
      for (let x = -R; x <= R; x++) {
        const u = Math.floor((x * c + y * sn) / scale + b.ax + 0.5);
        const v = Math.floor((-x * sn + y * c) / scale + b.ay + 0.5);
        const p = b.s.get(u, v);
        if (p) this.s.px(X + x, Y + y, p);
      }
  }
}

export interface Bitmap {
  s: Surface;
  ax: number;
  ay: number;
}

const CH: Record<string, number> = {
  K: P.ink, k: P.ink2, H: P.night, h: P.blue1, S: P.skin2, s: P.skin1, d: P.skin0,
  W: P.white, R: P.red1, r: P.red2, '0': P.red0, B: P.blue1, b: P.blue2, c: P.blue3,
  G: P.gold1, g: P.gold2, Y: P.paper2, y: P.paper3, N: P.brown0, n: P.brown1, o: P.brown2,
  P: P.plum1, p: P.plum2, T: P.gray3, t: P.gray2, u: P.gray1, U: P.gray0, M: P.moss, m: P.pine1,
  E: P.steel, e: P.steel0, F: P.foam, q: P.pink, Q: P.red3,
};

export function bitmap(rows: string[], ax: number, ay: number, swap: Record<string, number> = {}): Bitmap {
  const s = new Surface(Math.max(...rows.map((r) => r.length)), rows.length);
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) if (r[x] !== '.' && r[x] !== ' ') s.px(x, y, swap[r[x]] ?? CH[r[x]] ?? P.red2);
  });
  return { s, ax, ay };
}

function ik(a: Pt, t: Pt, l1: number, l2: number, bend: 1 | -1): { mid: Pt; end: Pt } {
  let dx = t[0] - a[0];
  let dy = t[1] - a[1];
  let d = Math.hypot(dx, dy) || 0.001;
  const max = (l1 + l2) * 0.995;
  if (d > max) {
    dx *= max / d;
    dy *= max / d;
    d = max;
  }
  const min = Math.abs(l1 - l2) + 0.5;
  const dd = Math.max(d, min);
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd)));
  const base = Math.atan2(dy, dx);
  const ang = base + bend * Math.acos(cosA);
  return { mid: [a[0] + Math.cos(ang) * l1, a[1] + Math.sin(ang) * l1], end: [a[0] + dx, a[1] + dy] };
}

export const CANVAS_W = 290;
export const CANVAS_H = 215;
const OX = 140;
const OY = 182;

export function solve(p: Pose, S: number): Joints {
  const lr = p.lean * RAD;
  const up: Pt = [Math.sin(lr), Math.cos(lr)];
  const fw: Pt = [Math.cos(lr), -Math.sin(lr)];
  const hip = p.hip;
  const add = (a: Pt, u: number, v: number): Pt => [a[0] + fw[0] * u + up[0] * v, a[1] + fw[1] * u + up[1] * v];
  const neck = add(hip, 1.5, 23.5);
  const sh = add(hip, 0, 18);
  const sF = add(hip, -4, 17.5);
  const sB = add(hip, 4.5, 17.5);
  const hF: Pt = [sh[0] + p.hF[0], sh[1] + p.hF[1]];
  const w = (p.w ?? 0) * RAD;
  const hB: Pt = p.two
    ? [hF[0] - Math.cos(w) * 5, hF[1] - Math.sin(w) * 5]
    : p.hB
      ? [sh[0] + p.hB[0], sh[1] + p.hB[1]]
      : [sh[0] + 6, sh[1] - 14];
  const near = ik(sF, hF, 11, 11, -1);
  const far = ik(sB, hB, 11, 11, -1);
  const hipF = add(hip, -2, 0);
  const hipB = add(hip, 2.5, 0);
  const lF = ik(hipF, [p.fF[0], p.fF[1] + 2], 14, 14, 1);
  const lB = ik(hipB, [p.fB[0], p.fB[1] + 2], 14, 14, 1);
  const T = (q: Pt): Pt => [OX + q[0] * S, OY - q[1] * S];
  return {
    S,
    pelvis: T(hip), neck: T(neck), sF: T(sF), sB: T(sB),
    eF: T(near.mid), eB: T(far.mid), hF: T(near.end), hB: T(far.end),
    hipF: T(hipF), hipB: T(hipB), kF: T(lF.mid), kB: T(lB.mid), fF: T(lF.end), fB: T(lB.end),
    lean: p.lean,
    headRot: p.head ?? (Math.abs(p.lean) > 50 ? p.lean : p.lean * 0.3),
    sway: p.sway ?? 0,
    pose: p,
  };
}

const scratch = new Surface(CANVAS_W, CANVAS_H);
const painter = new Painter(scratch);

export function renderPose(c: Costume, pose: Pose): Sprite {
  scratch.clear();
  c.draw(painter, solve(pose, c.scale));
  return crop(scratch, OX, OY);
}

/** Point in a frame rotated so that `a` runs along the angle and `b` is to its left (up side). */
export const along = (o: Pt, deg: number, a: number, b: number): Pt => {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  return [o[0] + c * a - s * b, o[1] - s * a - c * b];
};

export function drawSmear(s: Surface, o: Pt, m: Smear, S: number): void {
  const n = 16;
  const R = m.r * S;
  const outer: Pt[] = [];
  const mid: Pt[] = [];
  const inner: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = m.a0 + (m.a1 - m.a0) * t;
    const th = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) * R * 0.42;
    outer.push(along(o, a, R, 0));
    mid.push(along(o, a, R - th * 0.6, 0));
    inner.push(along(o, a, R - th, 0));
  }
  s.poly([...outer, ...inner.reverse()], m.c2 ?? P.blue3);
  s.poly([...outer, ...mid.reverse()], m.c ?? P.white);
}
