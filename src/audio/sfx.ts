import { rng } from '../gfx/surface.ts';
import { SR, norm, voice } from './dsp.ts';
import type { Buf } from './dsp.ts';

const TAU = Math.PI * 2;
type Gen = (t: number, i: number) => number;
const make = (len: number, peak: number, g: Gen): Buf => {
  const b = new Float32Array(Math.floor(len * SR));
  for (let i = 0; i < b.length; i++) b[i] = g(i / SR, i);
  const tail = Math.min(b.length, 300);
  for (let i = 0; i < tail; i++) b[b.length - 1 - i] *= i / tail;
  return norm(b, peak);
};
/** Noise through a resonant band-pass whose centre can move. */
const band = (seed: number, fc: (t: number) => number, q: number): Gen => {
  const r = rng(seed);
  let lo = 0;
  let bp = 0;
  return (t) => {
    const f = 2 * Math.sin((Math.PI * Math.min(SR / 7, fc(t))) / SR);
    lo += f * bp;
    bp += f * (r() * 2 - 1 - lo - q * bp);
    return bp;
  };
};
const tone = (f: (t: number) => number, shape: (p: number) => number = Math.sin): Gen => {
  let p = 0;
  return (t) => shape((p += (TAU * f(t)) / SR));
};
const saw = (p: number) => ((p / TAU) % 1) * 2 - 1;
const sq = (p: number) => (Math.sin(p) > 0 ? 1 : -1);
/** A cry: a buzzing throat through two formants. */
const cry = (len: number, f0: number, f1: number, fa: number, fb: number, seed: number): Buf => {
  const v = tone((t) => f0 + (f1 - f0) * (t / len) + Math.sin(t * 40) * 6, saw);
  const r = rng(seed);
  let l1 = 0, b1 = 0, l2 = 0, b2 = 0;
  return make(len, 0.7, (t) => {
    const x = v(t, 0) + (r() - 0.5) * 0.5;
    const k = 1 - (t / len) * 0.35;
    const a = 2 * Math.sin((Math.PI * fa * k) / SR);
    const b = 2 * Math.sin((Math.PI * fb * k) / SR);
    l1 += a * b1; b1 += a * (x - l1 - 0.16 * b1);
    l2 += b * b2; b2 += b * (x - l2 - 0.16 * b2);
    return Math.tanh((b1 + b2 * 0.6) * 1.4) * Math.min(1, t * 60) * (1 - t / len) ** 0.7;
  });
};
const seq = (gap: number, ...b: Buf[]): Buf => {
  const n = Math.max(...b.map((x, i) => Math.floor(i * gap * SR) + x.length));
  const o = new Float32Array(n);
  b.forEach((x, i) => x.forEach((v, k) => (o[Math.floor(i * gap * SR) + k] += v * 0.7)));
  return norm(o, 0.8);
};
const mixB = (...b: [Buf, number][]): Buf => {
  const o = new Float32Array(Math.max(...b.map((x) => x[0].length)));
  for (const [x, g] of b) x.forEach((v, i) => (o[i] += v * g));
  return norm(o, 0.85);
};
const rumble = (len: number, seed: number, f = 180): Buf => {
  const n = band(seed, (t) => f * (1 - (t / len) * 0.6), 0.7);
  return make(len, 0.95, (t, i) => n(t, i) * Math.exp((-t / len) * 3.4) * Math.min(1, t * 90));
};
const swish = (len: number, a: number, b: number, seed: number): Buf => {
  const n = band(seed, (t) => a + (b - a) * (t / len), 0.35);
  return make(len, 0.5, (t, i) => n(t, i) * Math.sin((t / len) * Math.PI) ** 1.4);
};
const clang = (): Buf => {
  const fs = [1730, 2470, 3390, 4210];
  return make(0.22, 0.35, (t) => fs.reduce((s, f, k) => s + Math.sin(TAU * f * t) * Math.exp(-t * (18 + k * 9)), 0));
};
const thump = (f: number, len: number): Buf => {
  const s = tone((t) => f * (1 + 2.5 * Math.exp(-t * 40)));
  return make(len, 0.9, (t, i) => Math.tanh(s(t, i) * 1.6) * Math.exp(-t * (4 / len)));
};

export function buildSfx(): Record<string, Buf> {
  const pluck = (n: number) => voice('koto', n, 0.3, 3);
  const thunder = mixB([rumble(1.3, 4, 420), 1], [make(0.3, 0.9, band(9, (t) => 3600 - t * 9000, 0.6)), 0.7]);
  const water = make(1.5, 0.8, ((n) => (t: number, i: number) => n(t, i) * Math.min(1, t * 3) * Math.exp(-Math.max(0, t - 0.6) * 3))(band(5, (t) => 500 + 900 * Math.sin(t * 2.2), 0.8)));
  const fire = make(1.2, 0.8, ((n, r) => (t: number, i: number) => n(t, i) * Math.min(1, t * 8) * (0.6 + 0.4 * r()) * Math.exp(-Math.max(0, t - 0.4) * 3.4))(band(6, (t) => 260 + 700 * Math.exp(-t * 3), 0.8), rng(3)));
  const blip = (f: number, len: number) => make(len, 0.35, ((o) => (t: number, i: number) => o(t, i) * Math.exp(-t * 22))(tone(() => f, sq)));
  return {
    swing: swish(0.13, 900, 3000, 1),
    swing2: swish(0.24, 420, 2000, 2),
    hit: mixB([thump(150, 0.12), 0.8], [make(0.08, 0.8, ((n) => (t: number, i: number) => n(t, i) * Math.exp(-t * 50))(band(3, () => 1700, 0.7))), 0.7], [clang(), 0.25]),
    hit2: mixB([thump(95, 0.26), 1], [make(0.16, 0.9, ((n) => (t: number, i: number) => n(t, i) * Math.exp(-t * 26))(band(8, () => 1100, 0.7))), 0.8], [clang(), 0.3]),
    jump: swish(0.14, 500, 1300, 4),
    land: thump(80, 0.09),
    thud: mixB([thump(62, 0.22), 1], [rumble(0.2, 7, 300), 0.5]),
    grab: swish(0.12, 700, 500, 7),
    throw: swish(0.3, 380, 1500, 8),
    die: cry(0.5, 210, 95, 720, 1150, 2),
    scream: cry(0.95, 330, 110, 800, 1250, 6),
    herodie: cry(0.75, 260, 105, 650, 1500, 9),
    roar: mixB([cry(1.3, 92, 58, 480, 900, 3), 1], [rumble(1.2, 2, 240), 0.5]),
    growl: cry(0.45, 100, 70, 420, 800, 5),
    squeak: make(0.2, 0.5, ((o) => (t: number, i: number) => o(t, i) * Math.exp(-t * 9))(tone((t) => 900 + 700 * Math.sin(t * 30), saw))),
    pot: seq(0.055, pluck(587), pluck(784), pluck(1175)),
    eat: seq(0.07, pluck(440), pluck(523), pluck(659), pluck(880)),
    mount: mixB([cry(0.35, 120, 170, 520, 950, 8), 0.8], [thump(90, 0.12), 0.6]),
    fire,
    splash: make(0.7, 0.8, ((n) => (t: number, i: number) => n(t, i) * Math.exp(-t * 6))(band(12, (t) => 1500 - t * 1300, 0.7))),
    slam: mixB([thump(46, 0.6), 1], [rumble(0.7, 11, 260), 0.9]),
    boom: mixB([thump(52, 0.45), 0.9], [rumble(0.6, 14, 320), 0.8]),
    cast: seq(0.05, pluck(294), pluck(311), pluck(392), pluck(440), pluck(466), pluck(587), pluck(622), pluck(784)),
    'spell-water': water,
    'spell-fire': fire,
    'spell-thunder': thunder,
    bossin: seq(0.22, voice('taiko', 0, 0.4), voice('taiko', 0, 0.4), voice('taiko', 52, 0.6)),
    bossdie: mixB([cry(1.9, 150, 48, 520, 980, 4), 1], [rumble(1.9, 15, 200), 0.5]),
    go: seq(0.09, voice('clap', 0, 0.1), voice('clap', 0, 0.1), voice('clap', 0, 0.1)),
    arrow: mixB([swish(0.2, 2600, 900, 21), 0.8], [thump(210, 0.07), 0.6]),
    star: seq(0.05, swish(0.1, 3000, 4200, 22), swish(0.1, 2800, 4000, 23)),
    clink: clang(),
    ice: make(0.5, 0.5, (t) => [2093, 2637, 3322, 4186].reduce((s, f, k) => s + Math.sin(TAU * f * t) * Math.exp(-t * (9 + k * 4)) * (t > k * 0.03 ? 1 : 0), 0)),
    skull: cry(0.8, 240, 420, 700, 1400, 12),
    gold: mixB([swish(0.32, 700, 3600, 24), 1], [make(0.4, 0.5, (t) => Math.sin(TAU * 880 * t) * Math.exp(-t * 9) + Math.sin(TAU * 1318 * t) * Math.exp(-t * 11)), 0.4]),
    blink: mixB([swish(0.28, 3200, 300, 25), 1], [thump(120, 0.1), 0.5]),
    rattle: seq(0.045, blip(190, 0.03), blip(260, 0.03), blip(170, 0.03), blip(310, 0.03), blip(220, 0.03), blip(280, 0.03)),
    gong: make(2.2, 0.8, (t) => [98, 147, 211, 278, 366].reduce((s, f, k) => s + Math.sin(TAU * f * t + Math.sin(t * 5) * 0.4) * Math.exp(-t * (1.4 + k * 0.7)), 0) * Math.min(1, t * 70)),
    move: blip(620, 0.05),
    ok: seq(0.06, voice('clap', 0, 0.1), pluck(587)),
    pause: seq(0.08, blip(700, 0.06), blip(520, 0.08)),
  };
}
