import type { Pose } from '../gfx/rig.ts';
import { P } from '../gfx/palette.ts';
import type { Pt } from '../gfx/surface.ts';

/** t is in game ticks (60 per second). */
export interface Anim {
  f: Pose[];
  t: number[];
  loop?: boolean;
}
export type AnimSet = Record<string, Anim>;

type Over = Partial<Pose>;
const A = (loop: boolean, ...fr: [Pose, number][]): Anim => ({ f: fr.map((x) => x[0]), t: fr.map((x) => x[1]), loop });

function cycle(n: number, len: number, lift: number): { a: Pt; b: Pt; bob: number }[] {
  const foot = (p: number): Pt => {
    p = ((p % 1) + 1) % 1;
    if (p < 0.5) return [len - p * 4 * len, 0];
    const q = (p - 0.5) * 2;
    return [-len + q * 2 * len, Math.sin(q * Math.PI) * lift];
  };
  return Array.from({ length: n }, (_, i) => ({ a: foot(i / n), b: foot(i / n + 0.5), bob: Math.abs(Math.sin((i / n) * Math.PI * 2)) }));
}

/** Movement and reaction poses shared by every humanoid, built around a guard stance. */
function common(st: Pose, o: { walkT?: number; run?: Over; heavy?: boolean; armSwing?: boolean } = {}): AnimSet {
  const k = (v: Over): Pose => ({ ...st, smear: undefined, ...v });
  const bob = (d: number, sway: number): Pose =>
    k({ hip: [st.hip[0], st.hip[1] - d], hF: [st.hF[0], st.hF[1] + d * 0.5], sway });
  const walk = cycle(6, 9, 5).map(
    (c): [Pose, number] => [k({ hip: [0, st.hip[1] + 1 - c.bob * 1.6], fF: c.a, fB: c.b, toeF: c.a[1] > 1 ? -18 : 0, toeB: c.b[1] > 1 ? -18 : 0, sway: 0.25 + c.bob * 0.15 }), o.walkT ?? 6],
  );
  const run = cycle(6, 16, 12).map((c, i): [Pose, number] => [
    k({ hip: [2, st.hip[1] - 2 + c.bob * 3], lean: 20, fF: c.a, fB: c.b, toeF: c.a[1] > 1 ? -45 : 0, toeB: c.b[1] > 1 ? -45 : 0, sway: 0.8 + (i & 1) * 0.2, ...o.run }),
    4,
  ]);
  const drop: Over = { two: false, w: 160, wB: 200, hB: [-8, 4] };
  return {
    idle: A(true, [bob(0, 0), 14], [bob(0.6, 0.08), 10], [bob(1.2, 0.16), 14], [bob(0.6, 0.08), 10]),
    walk: A(true, ...walk),
    run: A(true, ...run),
    jump: A(false, [k({ hip: [0, 20], lean: 10, fF: [8, 0], fB: [-8, 0] }), 3], [k({ hip: [0, 31], lean: 6, fF: [9, 14], fB: [-6, 6], toeB: -40, sway: 0.4 }), 14], [k({ hip: [0, 32], lean: 2, fF: [7, 8], fB: [-7, 9], toeF: -20, toeB: -30, sway: -0.5 }), 99]),
    land: A(false, [k({ hip: [0, 19], lean: 14, fF: [9, 0], fB: [-9, 0], sway: -0.3 }), 6]),
    hurt: A(false, [k({ hip: [-4, 25], lean: -18, head: -20, hF: [8, -10], hB: [2, -14], two: false, w: 10, fF: [8, 0], fB: [-9, 0], sway: -0.6 }), 99]),
    hurt2: A(false, [k({ hip: [-3, 23], lean: 34, head: 26, hF: [4, -14], hB: [6, -12], two: false, w: -40, fF: [7, 0], fB: [-9, 0], sway: 0.5 }), 99]),
    knock: A(false, [k({ ...drop, hip: [-2, 24], lean: -48, head: -40, hF: [-2, 14], fF: [18, 20], fB: [16, 10], toeF: 40, toeB: 40, sway: -0.8 }), 10], [k({ ...drop, hip: [0, 16], lean: -74, hF: [-12, 8], fF: [22, 24], fB: [24, 16], toeF: 60, toeB: 60, sway: -0.5 }), 99]),
    down: A(false, [k({ ...drop, hip: [2, 5], lean: -86, head: -90, hF: [-10, 0], hB: [-14, 1], w: 176, wB: 184, fF: [27, 1], fB: [29, 3], toeF: 70, toeB: 60 }), 99]),
    getup: A(false, [k({ hip: [0, 11], lean: 38, head: 20, fF: [9, 0], fB: [-10, 0], hF: [8, -12], hB: [4, -14], two: false, w: -10 }), 9], [k({ hip: [0, 19], lean: 22, hF: [10, -12], hB: [8, -12], two: false, w: 10 }), 7]),
    grab: A(false, [k({ hip: [2, 26], lean: 12, hF: [17, 0], hB: [18, 3], two: false, w: 110, wB: 60 }), 8], [k({ hip: [-3, 24], lean: -24, hF: [-2, 18], hB: [2, 19], two: false, w: 150, wB: 120, fF: [10, 0], fB: [-10, 0], sway: -0.6 }), 7], [k({ hip: [5, 22], lean: 32, hF: [18, -8], hB: [19, -5], two: false, w: 60, wB: 30, fF: [15, 0], fB: [-12, 0], sway: 0.9 }), 14]),
    ride: A(true, [k({ hip: [0, 27], lean: 4, fF: [7, 11], fB: [8, 12], toeF: -15 }), 12], [k({ hip: [0, 26], lean: 6, fF: [7, 11], fB: [8, 12], toeF: -15, sway: 0.3 }), 12]),
    rideatk: A(false, [k({ hip: [0, 26], lean: 16, fF: [7, 11], fB: [8, 12], toeF: -15, sway: 0.5 }), 99]),
    cast: A(false, [k({ hip: [0, 22], lean: 12, hF: [9, -8], hB: [10, -6], two: false, w: 80 }), 14], [k({ hip: [0, 28], lean: -10, hF: [9, 17], hB: [-7, 16], two: false, w: 95, sway: -0.8 }), 99]),
    roar: A(false, [k({ hip: [0, 21], lean: 20, hF: [8, -12], w: -10, two: false, hB: [10, -12] }), 14], [k({ hip: [0, 27], lean: -16, head: -18, hF: [-14, 8], hB: [16, 10], two: false, w: 140, fF: [11, 0], fB: [-11, 0], sway: -0.8 }), 40]),
    kick: A(false, [k({ hip: [-1, 28], lean: -4, fF: [8, 16], fB: [-4, 0], toeF: 20 }), 4], [k({ hip: [2, 28], lean: -16, fF: [27, 25], fB: [-3, 0], toeF: 55, sway: 0.6 }), 7], [k({ hip: [0, 27], lean: -4, fF: [12, 10], fB: [-4, 0] }), 4]),
  };
}

// ---------- two-handed sword ----------
function sword(st: Pose, R = 37): AnimSet {
  const k = (v: Over): Pose => ({ ...st, ...v });
  return {
    ...common(st, { run: { hF: [-4, -14], w: 200, two: true } }),
    atk1: A(false,
      [k({ hip: [-2, 27], lean: -8, hF: [-1, 11], w: 128, sway: -0.2 }), 4],
      [k({ hip: [4, 25], lean: 15, hF: [18, -2], w: -8, fF: [14, 0], fB: [-10, 0], smear: { a0: 128, a1: -8, r: R }, sway: 0.7 }), 4],
      [k({ hip: [4, 25], lean: 13, hF: [15, -11], w: -38, fF: [14, 0], fB: [-10, 0], sway: 0.3 }), 7]),
    atk2: A(false,
      [k({ hip: [3, 24], lean: 18, hF: [2, -17], w: -120, fF: [14, 0], fB: [-10, 0] }), 3],
      [k({ hip: [5, 26], lean: 4, hF: [18, 4], w: 32, fF: [14, 0], fB: [-9, 0], smear: { a0: -110, a1: 32, r: R }, sway: -0.6 }), 4],
      [k({ hip: [4, 27], lean: -2, hF: [13, 11], w: 78, fF: [14, 0], fB: [-9, 0], sway: -0.2 }), 7]),
    fin: A(false,
      [k({ hip: [-3, 28], lean: -12, hF: [-4, 15], w: 152, sway: -0.4 }), 7],
      [k({ hip: [10, 20], lean: 24, hF: [19, -5], w: -16, fF: [22, 0], fB: [-14, 0], smear: { a0: 165, a1: -20, r: R + 4 }, sway: 1 }), 5],
      [k({ hip: [10, 20], lean: 26, hF: [16, -13], w: -30, fF: [22, 0], fB: [-14, 0], sway: 0.5 }), 13]),
    dash: A(false,
      [k({ hip: [6, 23], lean: 30, hF: [-6, -8], w: 185, fF: [14, 0], fB: [-14, 3], sway: 1 }), 3],
      [k({ hip: [12, 22], lean: 26, hF: [20, 0], w: 4, fF: [24, 0], fB: [-14, 0], smear: { a0: 170, a1: 4, r: R + 2 }, sway: 1 }), 13],
      [k({ hip: [8, 23], lean: 16, hF: [16, -9], w: -28, fF: [20, 0], fB: [-12, 0], sway: 0.4 }), 9]),
    back: A(false,
      [k({ hip: [0, 24], lean: 14, hF: [8, -10], w: 60 }), 3],
      [k({ hip: [-4, 23], lean: -22, head: -10, hF: [-19, -2], w: 184, two: false, hB: [4, -12], fF: [8, 0], fB: [-17, 0], smear: { a0: 40, a1: 188, r: R }, sway: 0.9 }), 7],
      [k({ hip: [-4, 23], lean: -18, hF: [-17, -8], w: 205, two: false, hB: [4, -12], fF: [8, 0], fB: [-17, 0] }), 11]),
    jatk: A(false,
      [k({ hip: [0, 31], lean: -4, hF: [0, 13], w: 125, fF: [8, 16], fB: [-6, 9], sway: 0.5 }), 4],
      [k({ hip: [2, 31], lean: 22, hF: [17, -5], w: -24, fF: [9, 14], fB: [-10, 10], smear: { a0: 125, a1: -24, r: R }, sway: -0.6 }), 99]),
    stab: A(false, [k({ hip: [2, 34], lean: 24, hF: [13, -6], w: -78, fF: [6, 22], fB: [-8, 18], toeF: -40, toeB: -50, sway: -1 }), 99]),
    cast: A(false,
      [k({ hip: [0, 21], lean: 12, hF: [10, -10], w: 90, fF: [10, 0], fB: [-10, 0] }), 14],
      [k({ hip: [0, 29], lean: -8, hF: [8, 19], w: 90, fF: [7, 0], fB: [-7, 0], sway: -0.7 }), 99]),
    win: A(true,
      [k({ hip: [0, 28], lean: -2, two: false, hF: [8, 19], hB: [4, -14], w: 78, fF: [7, 0], fB: [-7, 0], sway: 0.1 }), 16],
      [k({ hip: [0, 27.5], lean: -2, two: false, hF: [8, 19], hB: [4, -14], w: 80, fF: [7, 0], fB: [-7, 0], sway: 0.25 }), 16]),
  };
}

// ---------- twin short blades ----------
function dual(st: Pose): AnimSet {
  const k = (v: Over): Pose => ({ ...st, ...v });
  const R = 26;
  return {
    ...common(st, { walkT: 5, run: { lean: 30, hF: [-14, -6], hB: [-16, -2], w: 200, wB: 170 } }),
    atk1: A(false,
      [k({ hip: [-1, 26], lean: -4, hF: [-6, 6], w: 120 }), 3],
      [k({ hip: [5, 24], lean: 16, hF: [19, 1], hB: [-6, -8], w: 0, fF: [15, 0], fB: [-10, 0], smear: { a0: 120, a1: -10, r: R }, sway: 0.7 }), 4],
      [k({ hip: [5, 24], lean: 14, hF: [16, -6], hB: [-4, -6], w: -25, fF: [15, 0], fB: [-10, 0], sway: 0.4 }), 4]),
    atk2: A(false,
      [k({ hip: [3, 24], lean: 12, hF: [2, -12], hB: [-8, 6], w: -60, fF: [13, 0] }), 2],
      [k({ hip: [6, 24], lean: 10, hF: [18, 6], hB: [18, -5], w: 40, wB: -10, fF: [15, 0], fB: [-11, 0], smear: { a0: -90, a1: 50, r: R }, sway: -0.6 }), 4],
      [k({ hip: [5, 25], lean: 4, hF: [14, 12], hB: [14, -6], w: 70, wB: -20, fF: [15, 0], fB: [-11, 0] }), 4]),
    kick: A(false,
      [k({ hip: [-1, 28], lean: -8, fF: [6, 18], fB: [-3, 0], hF: [-6, -8], hB: [8, 0] }), 3],
      [k({ hip: [2, 29], lean: -34, fF: [26, 36], fB: [-2, 0], toeF: 70, hF: [-12, -6], hB: [6, 4], sway: 0.9 }), 7],
      [k({ hip: [0, 27], lean: -8, fF: [12, 10], fB: [-4, 0] }), 3]),
    fin: A(false,
      [k({ hip: [-2, 20], lean: 26, hF: [-8, -8], hB: [-10, -4], w: 210, wB: 190, sway: 0.4 }), 5],
      [k({ hip: [9, 24], lean: 14, hF: [19, 5], hB: [19, -3], w: 24, wB: -20, fF: [20, 0], fB: [-14, 0], smear: { a0: -140, a1: 60, r: R + 6 }, sway: 1 }), 5],
      [k({ hip: [9, 24], lean: 8, hF: [16, 10], hB: [18, -8], w: 60, wB: -40, fF: [20, 0], fB: [-14, 0], sway: 0.5 }), 10]),
    dash: A(false, // flying kick
      [k({ hip: [4, 24], lean: 14, fF: [10, 6], fB: [-8, 0] }), 2],
      [k({ hip: [6, 28], lean: -42, fF: [30, 24], fB: [8, 14], toeF: 60, toeB: -20, hF: [-10, 4], hB: [-6, 8], w: 190, wB: 160, sway: 1 }), 14],
      [k({ hip: [4, 20], lean: 10, fF: [14, 0], fB: [-8, 0] }), 7]),
    back: A(false,
      [k({ hip: [0, 24], lean: 14 }), 2],
      [k({ hip: [-2, 25], lean: 34, hF: [10, -12], hB: [12, -8], fF: [-26, 26], fB: [3, 0], toeF: -130, w: 40, sway: -0.8 }), 8],
      [k({ hip: [0, 25], lean: 16, fF: [-10, 6], fB: [3, 0] }), 7]),
    jatk: A(false,
      [k({ hip: [0, 31], lean: 4, hF: [-4, 10], w: 120, fF: [8, 18], fB: [-6, 10], sway: 0.6 }), 3],
      [k({ hip: [2, 31], lean: 24, hF: [18, -4], hB: [16, 4], w: -20, wB: 20, fF: [10, 18], fB: [-12, 14], smear: { a0: 120, a1: -20, r: R + 2 }, sway: -0.8 }), 99]),
    stab: A(false, [k({ hip: [0, 36], lean: 30, hF: [14, -8], hB: [16, -5], w: -70, wB: -80, fF: [-6, 30], fB: [-14, 26], toeF: -80, toeB: -80, sway: -1 }), 99]),
    cast: A(false,
      [k({ hip: [0, 21], lean: 8, hF: [9, -4], hB: [10, -3], noWeapon: true, fF: [10, 0], fB: [-10, 0] }), 14],
      [k({ hip: [0, 28], lean: -10, hF: [8, 18], hB: [-6, 17], noWeapon: true, fF: [8, 0], fB: [-8, 0], sway: -0.9 }), 99]),
    win: A(true,
      [k({ hip: [0, 27], lean: -4, hF: [-6, -12], hB: [12, 8], w: 200, wB: 60, sway: 0.2 }), 16],
      [k({ hip: [0, 26.5], lean: -4, hF: [-6, -12], hB: [12, 8], w: 200, wB: 60, sway: 0.4 }), 16]),
  };
}

// ---------- staff / spear ----------
function pole(st: Pose, R = 38): AnimSet {
  const k = (v: Over): Pose => ({ ...st, ...v });
  return {
    ...common(st, { walkT: 7, run: { hF: [4, -12], w: 20, two: true } }),
    atk1: A(false,
      [k({ hip: [-3, 25], lean: 2, hF: [-10, -6], w: 2, two: false, hB: [6, -8] }), 6],
      [k({ hip: [6, 24], lean: 16, hF: [16, -5], w: 0, two: false, hB: [22, -5], fF: [17, 0], fB: [-11, 0], sway: 0.8 }), 6],
      [k({ hip: [3, 25], lean: 8, hF: [6, -7], w: 2, two: false, hB: [16, -7], fF: [14, 0], fB: [-10, 0], sway: 0.2 }), 7]),
    atk2: A(false,
      [k({ hip: [0, 26], lean: -4, hF: [-4, 8], w: 130 }), 5],
      [k({ hip: [5, 25], lean: 14, hF: [17, -1], w: 0, fF: [15, 0], fB: [-10, 0], smear: { a0: 130, a1: -5, r: R }, sway: 0.7 }), 5],
      [k({ hip: [5, 25], lean: 12, hF: [15, -9], w: -28, fF: [15, 0], fB: [-10, 0], sway: 0.3 }), 8]),
    fin: A(false,
      [k({ hip: [-2, 27], lean: -10, hF: [-2, 14], w: 160 }), 8],
      [k({ hip: [8, 21], lean: 24, hF: [19, -4], w: -14, fF: [20, 0], fB: [-13, 0], smear: { a0: 165, a1: -16, r: R + 3 }, sway: 1 }), 5],
      [k({ hip: [8, 21], lean: 26, hF: [16, -12], w: -26, fF: [20, 0], fB: [-13, 0], sway: 0.4 }), 14]),
    dash: A(false,
      [k({ hip: [5, 23], lean: 26, hF: [-4, -8], w: 4, two: false, hB: [12, -8], sway: 1 }), 3],
      [k({ hip: [10, 22], lean: 24, hF: [17, -4], w: 2, two: false, hB: [22, -3], fF: [22, 0], fB: [-14, 0], sway: 1 }), 14],
      [k({ hip: [6, 23], lean: 14, hF: [8, -8], w: 6, two: false, hB: [16, -8], fF: [16, 0], fB: [-12, 0], sway: 0.4 }), 10]),
    back: A(false,
      [k({ hip: [0, 24], lean: 10, hF: [8, -8], w: 40 }), 4],
      [k({ hip: [-3, 24], lean: -18, hF: [-18, -3], w: 182, two: false, hB: [2, -10], fF: [8, 0], fB: [-16, 0], smear: { a0: 45, a1: 186, r: R }, sway: 0.8 }), 7],
      [k({ hip: [-3, 24], lean: -14, hF: [-16, -8], w: 200, two: false, hB: [2, -10], fF: [8, 0], fB: [-16, 0] }), 12]),
    jatk: A(false,
      [k({ hip: [0, 31], lean: -4, hF: [0, 12], w: 125, fF: [8, 15], fB: [-6, 9] }), 4],
      [k({ hip: [2, 31], lean: 20, hF: [17, -5], w: -22, fF: [9, 14], fB: [-9, 10], smear: { a0: 125, a1: -22, r: R }, sway: -0.6 }), 99]),
    stab: A(false, [k({ hip: [2, 34], lean: 20, hF: [12, -4], w: -80, fF: [6, 22], fB: [-8, 18], toeF: -40, toeB: -50, sway: -1 }), 99]),
    cast: A(false,
      [k({ hip: [0, 24], lean: 10, hF: [10, -6], w: 90, fF: [9, 0], fB: [-9, 0], two: false, hB: [9, -4] }), 14],
      [k({ hip: [0, 28], lean: -6, hF: [10, 14], w: 90, fF: [7, 0], fB: [-7, 0], two: false, hB: [-8, 15], sway: -0.7 }), 99]),
    win: A(true,
      [k({ hip: [0, 28], lean: 0, two: false, hF: [11, -4], hB: [7, -2], w: 90, fF: [6, 0], fB: [-6, 0], sway: 0.1 }), 18],
      [k({ hip: [0, 27.5], lean: 3, two: false, hF: [11, -4], hB: [7, -2], w: 90, fF: [6, 0], fB: [-6, 0], sway: 0.2 }), 18]),
  };
}

// ---------- iron club ----------
function club(st: Pose, slow = 1): AnimSet {
  const k = (v: Over): Pose => ({ ...st, ...v });
  const t = (n: number) => Math.round(n * slow);
  const smearC = { r: 44 };
  return {
    ...common(st, { walkT: 9, run: { hF: [4, 8], w: 150, two: false, hB: [10, -6] } }),
    atk1: A(false,
      [k({ hip: [-4, 26], lean: -14, hF: [-12, 4], w: 165, sway: -0.3 }), t(14)],
      [k({ hip: [6, 23], lean: 18, hF: [18, -4], w: -6, fF: [16, 0], fB: [-12, 0], smear: { a0: 150, a1: -10, ...smearC }, sway: 0.9 }), 6],
      [k({ hip: [6, 23], lean: 18, hF: [14, -13], w: -34, fF: [16, 0], fB: [-12, 0], sway: 0.4 }), t(14)]),
    atk2: A(false, // overhead slam
      [k({ hip: [-3, 28], lean: -14, hF: [-2, 16], w: 130, sway: -0.5 }), t(22)],
      [k({ hip: [8, 18], lean: 34, hF: [19, -9], w: -18, fF: [18, 0], fB: [-14, 0], smear: { a0: 140, a1: -20, ...smearC, r: 47 }, sway: 1 }), 7],
      [k({ hip: [8, 18], lean: 36, hF: [17, -13], w: -22, fF: [18, 0], fB: [-14, 0], sway: 0.3 }), t(22)]),
    dash: A(false,
      [k({ hip: [2, 23], lean: 26, hF: [-8, -4], w: 175, two: false, hB: [10, -6] }), t(6)],
      [k({ hip: [8, 22], lean: 30, hF: [16, 0], w: 20, fF: [18, 0], fB: [-14, 0], smear: { a0: 170, a1: 10, ...smearC }, sway: 1 }), 14],
      [k({ hip: [6, 23], lean: 16, hF: [14, -10], w: -20, fF: [15, 0], fB: [-12, 0] }), t(16)]),
  };
}

// ---------- bow ----------
function bowman(st: Pose): AnimSet {
  const k = (v: Over): Pose => ({ ...st, ...v });
  const aim: Over = { hip: [0, 26], lean: -3, hB: [19, 1], hF: [-3, 2], w: 0, fF: [11, 0], fB: [-11, 0] };
  return {
    ...common(st, { run: { hB: [12, -8], hF: [-8, -10], w: 30 } }),
    shoot: A(false, [k({ ...aim, draw: 0.5 }), 12], [k({ ...aim, draw: 1, sway: 0.2 }), 24], [k({ ...aim, hF: [-9, 4], sway: -0.4 }), 16]),
    atk1: A(false, [k({ hip: [-1, 28], lean: -8, fF: [8, 16], fB: [-4, 0], toeF: 20 }), 10], [k({ hip: [2, 28], lean: -18, fF: [28, 25], fB: [-3, 0], toeF: 55, sway: 0.6 }), 7], [k({ hip: [0, 27], lean: -4, fF: [12, 10], fB: [-4, 0] }), 9]),
  };
}

// ---------- bare hands ----------
function wrestler(st: Pose, slow = 1): AnimSet {
  const k = (v: Over): Pose => ({ ...st, ...v });
  const t = (n: number) => Math.round(n * slow);
  return {
    ...common(st, { walkT: 9, run: { hF: [16, -4], hB: [18, -7], lean: 30 } }),
    atk1: A(false, // open-hand thrusts
      [k({ hip: [-4, 21], lean: 2, hF: [-4, -6], hB: [14, -4] }), t(13)],
      [k({ hip: [8, 21], lean: 20, hF: [21, 2], hB: [2, -10], fF: [18, 0], fB: [-13, 0], sway: 0.8 }), 6],
      [k({ hip: [6, 21], lean: 16, hF: [16, -2], hB: [4, -8], fF: [18, 0], fB: [-13, 0] }), t(15)]),
    atk2: A(false, // shiko stomp
      [k({ hip: [-5, 25], lean: -14, fF: [16, 24], fB: [-8, 0], hF: [2, -12], hB: [10, -10], toeF: 20 }), t(24)],
      [k({ hip: [3, 17], lean: 22, fF: [18, 0], fB: [-14, 0], hF: [14, -14], hB: [16, -12], sway: 1 }), 7],
      [k({ hip: [3, 17], lean: 24, fF: [18, 0], fB: [-14, 0], hF: [13, -14], hB: [15, -13] }), t(20)]),
    dash: A(false,
      [k({ hip: [4, 20], lean: 34, hF: [14, -6], hB: [16, -8] }), 4],
      [k({ hip: [10, 20], lean: 42, hF: [21, 0], hB: [22, -3], fF: [20, 0], fB: [-15, 0], sway: 1 }), 18],
      [k({ hip: [6, 20], lean: 20, fF: [16, 0], fB: [-12, 0] }), t(16)]),
  };
}

// ---------- the snow lady: sleeves and spells ----------
function dancer(st: Pose): AnimSet {
  const k = (v: Over): Pose => ({ ...st, ...v });
  const ice = { c: P.white, c2: P.blue3 };
  return {
    ...common(st, { walkT: 9 }),
    atk1: A(false,
      [k({ hip: [-2, 28], lean: -10, hF: [-8, 12], sway: -0.6 }), 14],
      [k({ hip: [3, 27], lean: 16, hF: [20, -2], smear: { a0: 130, a1: -20, r: 36, ...ice }, sway: 0.9 }), 6],
      [k({ hip: [3, 27], lean: 12, hF: [15, -9], sway: 0.4 }), 14]),
    atk2: A(false,
      [k({ hip: [-2, 27], lean: 12, hF: [-6, -12], sway: 0.4 }), 14],
      [k({ hip: [2, 28], lean: -6, hF: [18, 8], hB: [16, 2], smear: { a0: -90, a1: 60, r: 36, ...ice }, sway: -0.9 }), 6],
      [k({ hip: [2, 28], lean: -8, hF: [12, 14], sway: -0.3 }), 14]),
    dash: A(false,
      [k({ hip: [2, 27], lean: 26, hF: [-14, 0], hB: [-10, 4], sway: 1 }), 5],
      [k({ hip: [4, 26], lean: 34, hF: [20, 2], hB: [21, -4], sway: 1 }), 16],
      [k({ hip: [0, 27], lean: 8, sway: 0.4 }), 14]),
  };
}

/** Hold every wind-up a little longer so that a player can read the blow. */
function telegraph(a: AnimSet, extra: number): AnimSet {
  for (const n of ['atk1', 'atk2', 'fin', 'dash']) if (a[n]) a[n] = { ...a[n], t: a[n].t.map((t, i) => (i ? t : t + extra)) };
  return a;
}

const base = (o: Over): Pose => ({ hip: [0, 26], lean: 5, hF: [12, -9], fF: [9, 0], fB: [-9, 0], w: 50, ...o }) as Pose;

export const ANIMS: Record<string, AnimSet> = {
  samurai: sword(base({ two: true, w: 48 })),
  ninja: dual(base({ hip: [0, 24], lean: 12, hF: [15, -4], hB: [-8, -8], w: 25, wB: 200, fF: [11, 0], fB: [-10, 0] })),
  priest: pole(base({ hip: [0, 27], lean: 2, hF: [11, -6], two: false, hB: [9, -14], w: 82, fF: [7, 0], fB: [-7, 0] })),
  ashigaru: pole(base({ hip: [0, 25], hF: [3, -9], two: false, hB: [14, -9], w: 8 }), 36),
  ronin: sword(base({ two: false, hF: [12, -13], hB: [6, -14], w: 18, lean: 10, hip: [0, 25] }), 33),
  oni: club(base({ hip: [0, 25], lean: 10, two: false, hF: [11, -11], hB: [13, -10], w: 62, fF: [10, 0], fB: [-10, 0] })),
  boss: club(base({ hip: [0, 26], lean: 6, two: false, hF: [13, -9], hB: [11, -13], w: 70, fF: [11, 0], fB: [-11, 0] }), 1.1),
};
ANIMS.ashigaru2 = ANIMS.ashigaru;
ANIMS.ronin2 = ANIMS.ronin;
ANIMS.oni2 = ANIMS.oni;
ANIMS.oniking = ANIMS.boss;
ANIMS.akagi = ANIMS.boss;
ANIMS.enma = club(base({ hip: [0, 27], lean: 2, two: false, hF: [12, -7], hB: [10, -11], w: 78, fF: [9, 0], fB: [-9, 0] }), 1.1);
ANIMS.captain = club(base({ hip: [0, 26], lean: 4, two: false, hF: [12, -8], hB: [8, -12], w: 74, fF: [11, 0], fB: [-11, 0] }));
ANIMS.aogi = telegraph(pole(base({ hip: [0, 25], hF: [6, -9], two: false, hB: [15, -8], w: 14, fF: [11, 0], fB: [-11, 0] }), 44), 12);
ANIMS.shinobi = ANIMS.shinobi2 = telegraph(dual(base({ hip: [0, 22], lean: 18, hF: [14, -7], hB: [-9, -8], w: 20, wB: 205, fF: [12, 0], fB: [-11, 0] })), 5);
ANIMS.kagemaru = telegraph(dual(base({ hip: [0, 24], lean: 8, hF: [13, -5], hB: [-8, -6], w: 40, wB: 215, fF: [11, 0], fB: [-10, 0] })), 8);
ANIMS.archer = ANIMS.archer2 = bowman(base({ hip: [0, 25], lean: 4, hB: [14, -8], hF: [4, -13], two: false, w: -20 }));
ANIMS.sohei = ANIMS.sohei2 = pole(base({ hip: [0, 26], hF: [7, -9], two: false, hB: [14, -8], w: 40 }), 40);
ANIMS.sumo = wrestler(base({ hip: [0, 21], lean: 14, hF: [15, -7], hB: [17, -9], two: false, fF: [12, 0], fB: [-12, 0] }));
ANIMS.yokozuna = wrestler(base({ hip: [0, 22], lean: 8, hF: [14, -6], hB: [16, -8], two: false, fF: [12, 0], fB: [-12, 0] }), 1.15);
ANIMS.skeleton = ANIMS.skeleton2 = telegraph(sword(base({ two: false, hF: [12, -8], hB: [9, -12], w: 55, lean: 8, hip: [0, 25] }), 33), 3);
ANIMS.tengu = telegraph(pole(base({ hip: [0, 27], lean: 2, hF: [11, -6], two: false, hB: [-9, -10], w: 80, fF: [8, 0], fB: [-8, 0] }), 42), 10);
ANIMS.yuki = dancer(base({ hip: [0, 28], lean: 0, hF: [10, -9], hB: [12, -4], two: false, fF: [4, 0], fB: [-4, 0], noWeapon: true }));
ANIMS.deadlord = telegraph(sword(base({ two: true, w: 60, hip: [0, 26] }), 44), 11);
ANIMS.kurogane = telegraph(sword(base({ two: true, w: 70, hip: [0, 27], lean: 2 }), 44), 9);
