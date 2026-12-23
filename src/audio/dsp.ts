// Instruments rendered sample by sample in plain JS, so songs can be built in a
// worker in the browser and checked headlessly in Node.
import { rng } from '../gfx/surface.ts';

export const SR = 32000;
export type Buf = Float32Array;
const TAU = Math.PI * 2;
const sec = (s: number) => Math.max(1, Math.floor(s * SR));

const SEMI: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** 'eb4' -> Hz */
export function hz(n: string): number {
  const m = /^([a-g])([#b]?)(\d)$/.exec(n);
  if (!m) throw new Error(`bad note "${n}"`);
  const semi = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * 2 ** ((semi - 69) / 12);
}

/** Karplus-Strong string with a pick-position comb. */
function string(f: number, len: number, o: { damp: number; decay: number; pick: number; bright: number; bend?: number; seed: number }): Buf {
  const out = new Float32Array(sec(len));
  const r = rng(o.seed);
  const N = SR / f - o.damp / (1 - o.damp); // the loop filter itself delays a little
  const size = Math.ceil(N * 1.1) + 4;
  const d = new Float32Array(size);
  const raw = Array.from({ length: Math.floor(N) }, () => r() * 2 - 1);
  let lp = 0;
  const comb = Math.max(1, Math.floor(N * o.pick));
  for (let i = 0; i < raw.length; i++) {
    lp += (raw[i] - lp) * o.bright;
    raw[i] = lp;
  }
  for (let i = 0; i < raw.length; i++) d[i] = raw[i] - raw[(i + comb) % raw.length];
  let w = raw.length;
  let last = 0;
  for (let i = 0; i < out.length; i++) {
    // an optional push on the string behind the bridge: the pitch leans up, then settles
    const t = i / SR;
    const n = N * (o.bend ? 1 + o.bend * Math.exp(-t * 16) : 1);
    let p = w - n;
    while (p < 0) p += size;
    const k = Math.floor(p);
    const fr = p - k;
    const v = d[k % size] * (1 - fr) + d[(k + 1) % size] * fr;
    last = v * (1 - o.damp) + last * o.damp;
    d[w % size] = last * o.decay;
    out[i] = v;
    w = (w + 1) % size;
  }
  const rel = Math.min(out.length, 500);
  for (let i = 0; i < rel; i++) out[out.length - 1 - i] *= i / rel;
  return norm(out, 0.9);
}

export function norm(b: Buf, peak: number): Buf {
  let m = 0;
  for (const v of b) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < b.length; i++) b[i] *= peak / m;
  return b;
}

const env = (t: number, len: number, a: number, r: number) => Math.min(1, t / a) * Math.min(1, Math.max(0, (len - t) / r));

export type Ins = 'koto' | 'kotoB' | 'shami' | 'shaku' | 'bass' | 'brass' | 'pad' | 'taiko' | 'shime' | 'kane' | 'hat' | 'clap' | 'snare';

export function voice(ins: Ins, f: number, len: number, seed = 1): Buf {
  switch (ins) {
    case 'koto':
      return string(f, Math.max(len, 0.5) + 1.1, { damp: 0.28, decay: 0.9965, pick: 0.13, bright: 0.75, seed });
    case 'kotoB': // bent koto note
      return string(f, Math.max(len, 0.5) + 1.1, { damp: 0.28, decay: 0.9965, pick: 0.13, bright: 0.75, bend: 0.058, seed });
    case 'shami': {
      const b = string(f, Math.min(len, 0.35) + 0.25, { damp: 0.16, decay: 0.982, pick: 0.07, bright: 0.95, seed });
      const r = rng(seed + 5);
      // the plectrum also strikes the skin
      for (let i = 0; i < b.length; i++) {
        b[i] = Math.tanh(b[i] * 1.8) * 0.8;
        if (i < 700) b[i] += (r() - 0.5) * 0.8 * (1 - i / 700) ** 3;
      }
      return b;
    }
    case 'shaku': {
      const b = new Float32Array(sec(len));
      const r = rng(seed);
      let ph = 0;
      let n1 = 0;
      let n2 = 0;
      for (let i = 0; i < b.length; i++) {
        const t = i / SR;
        const vib = Math.sin(TAU * 5.2 * t) * 0.011 * Math.min(1, Math.max(0, t - 0.25) * 2.4);
        const ff = f * (1 - 0.05 * Math.exp(-t * 13) + vib);
        ph += (TAU * ff) / SR;
        const w = 0.07 + 0.35 * Math.exp(-t * 18);
        n1 += (r() * 2 - 1 - n1) * 0.35;
        n2 += (n1 - n2) * 0.06;
        b[i] = (Math.sin(ph) + 0.28 * Math.sin(ph * 2) + 0.12 * Math.sin(ph * 3) + (n1 - n2) * w * 1.6) * env(t, len, 0.05, 0.09) * 0.62;
      }
      return b;
    }
    case 'bass': {
      const b = new Float32Array(sec(len + 0.03));
      let ph = 0;
      for (let i = 0; i < b.length; i++) {
        const t = i / SR;
        ph += (TAU * f) / SR;
        const idx = 0.6 + 2.6 * Math.exp(-t * 14);
        b[i] = (Math.sin(ph + idx * Math.sin(ph)) * 0.75 + Math.sin(ph * 0.5) * 0.12) * env(t, len + 0.03, 0.003, 0.03) * (0.55 + 0.45 * Math.exp(-t * 5));
      }
      return b;
    }
    case 'brass': {
      const b = new Float32Array(sec(len));
      let p1 = 0;
      let p2 = 0;
      for (let i = 0; i < b.length; i++) {
        const t = i / SR;
        const v = 1 + Math.sin(TAU * 5.6 * t) * 0.006 * Math.min(1, t * 3);
        p1 += (TAU * f * v) / SR;
        p2 += (TAU * f * 1.004 * v) / SR;
        const idx = 2.1 * Math.min(1, t / 0.05) * (0.55 + 0.45 * Math.exp(-t * 4));
        b[i] = (Math.sin(p1 + idx * Math.sin(p1)) + Math.sin(p2 + idx * Math.sin(p2 * 1.0))) * 0.42 * env(t, len, 0.018, 0.05);
      }
      return b;
    }
    case 'pad': {
      const b = new Float32Array(sec(len + 0.2));
      const ph = [0, 0.3, 0.6];
      const de = [0.996, 1, 1.005];
      let lp = 0;
      for (let i = 0; i < b.length; i++) {
        const t = i / SR;
        let v = 0;
        for (let k = 0; k < 3; k++) {
          ph[k] = (ph[k] + (f * de[k]) / SR) % 1;
          v += ph[k] * 2 - 1;
        }
        lp += (v / 3 - lp) * 0.09;
        b[i] = lp * env(t, len + 0.2, 0.12, 0.25);
      }
      return b;
    }
    case 'taiko':
      return drum(f || 62, 0.62, 2.1, 6.5, 0.5, seed);
    case 'shime':
      return drum(f || 235, 0.16, 1.5, 26, 0.6, seed);
    case 'snare': {
      const b = drum(180, 0.2, 1.4, 22, 0.3, seed);
      const r = rng(seed);
      for (let i = 0; i < b.length; i++) b[i] = b[i] * 0.5 + (r() * 2 - 1) * 0.6 * Math.exp((-i / SR) * 20);
      return b;
    }
    case 'kane': {
      const b = new Float32Array(sec(0.7));
      const fs = [1, 1.483, 2.17, 2.94].map((k) => (f || 1240) * k);
      for (let i = 0; i < b.length; i++) {
        const t = i / SR;
        b[i] = fs.reduce((s, q, k) => s + Math.sin(TAU * q * t) * Math.exp(-t * (6 + k * 5)), 0) * 0.24;
      }
      return b;
    }
    case 'hat': {
      const b = new Float32Array(sec(0.05));
      const r = rng(seed);
      let p = 0;
      for (let i = 0; i < b.length; i++) {
        const n = r() * 2 - 1;
        b[i] = (n - p) * 0.5 * Math.exp((-i / SR) * 90);
        p = n;
      }
      return b;
    }
    case 'clap': {
      // hyoshigi: the wooden clappers of the theatre
      const b = new Float32Array(sec(0.14));
      for (let i = 0; i < b.length; i++) {
        const t = i / SR;
        b[i] = (Math.sin(TAU * 1480 * t) + 0.7 * Math.sin(TAU * 2310 * t)) * 0.5 * Math.exp(-t * 46);
      }
      return b;
    }
  }
}

function drum(f: number, len: number, sweep: number, decay: number, noise: number, seed: number): Buf {
  const b = new Float32Array(sec(len));
  const r = rng(seed);
  let ph = 0;
  let lp = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    ph += (TAU * f * (1 + sweep * Math.exp(-t * 34))) / SR;
    lp += (r() * 2 - 1 - lp) * 0.3;
    b[i] = Math.tanh((Math.sin(ph) + 0.3 * Math.sin(ph * 1.59)) * 1.3) * Math.exp(-t * decay) + lp * noise * Math.exp(-t * 55);
  }
  return norm(b, 0.95);
}

// ---------- sequencing ----------
export interface Track {
  ins: Ins;
  vol: number;
  pan?: number; // -1..1
  send?: number; // reverb amount
  /** bars separated by |, tokens note:len in 16ths, '-' is a rest, 'x' an unpitched hit, '!' accents */
  notes: string;
}
export interface Song {
  bpm: number;
  loop: boolean;
  tracks: Track[];
}

export interface Rendered {
  l: Buf;
  r: Buf;
  loop: boolean;
}

/** Sum of every token length in a track, in 16ths. */
export function trackLen(n: string): number {
  return tokens(n).reduce((s, t) => s + t.len, 0);
}
function tokens(n: string): { note: string; len: number; acc: boolean }[] {
  return n.split(/[\s|]+/).filter(Boolean).map((t) => {
    const [a, b] = t.split(':');
    return { note: a.replace('!', ''), len: Number(b ?? 1), acc: a.includes('!') };
  });
}

export function render(song: Song): Rendered {
  const step = 15 / song.bpm;
  const steps = Math.max(...song.tracks.map((t) => trackLen(t.notes)));
  const n = sec(steps * step + (song.loop ? 0 : 2.2));
  const l = new Float32Array(n);
  const r = new Float32Array(n);
  const wet = new Float32Array(n);
  const cache = new Map<string, Buf>();
  for (const tr of song.tracks) {
    let at = 0;
    const gl = Math.cos(((tr.pan ?? 0) + 1) * Math.PI * 0.25) * tr.vol;
    const gr = Math.sin(((tr.pan ?? 0) + 1) * Math.PI * 0.25) * tr.vol;
    const send = (tr.send ?? 0.15) * tr.vol;
    for (const t of tokens(tr.notes)) {
      if (t.note !== '-') {
        const len = t.len * step * 0.96;
        const key = `${tr.ins}/${t.note}/${t.len}`;
        let b = cache.get(key);
        if (!b) cache.set(key, (b = voice(tr.ins, t.note === 'x' ? 0 : hz(t.note), len, key.length * 31 + t.note.charCodeAt(0))));
        const g = t.acc ? 1.35 : 1;
        const o = Math.floor(at * step * SR);
        for (let i = 0; i < b.length; i++) {
          let k = o + i;
          if (k >= n) {
            if (!song.loop) break;
            k %= n; // tails wrap so that the loop is seamless
          }
          const v = b[i] * g;
          l[k] += v * gl;
          r[k] += v * gr;
          wet[k] += v * send;
        }
      }
      at += t.len;
    }
  }
  reverb(wet, l, r, song.loop);
  // gentle bus saturation keeps peaks below full scale
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  const g = 1.25 / (peak || 1);
  for (let i = 0; i < n; i++) {
    l[i] = Math.tanh(l[i] * g) * 0.92;
    r[i] = Math.tanh(r[i] * g) * 0.92;
  }
  return { l, r, loop: song.loop };
}

function reverb(x: Buf, l: Buf, r: Buf, loop: boolean): void {
  const n = x.length;
  for (const [out, spread] of [[l, 0], [r, 37]] as const)
    for (const [d, g] of [[1187, 0.77], [1319, 0.76], [1511, 0.74], [1693, 0.72]]) {
      const D = d + spread;
      const b = new Float32Array(D);
      let w = 0;
      let lp = 0;
      // two passes over a loop lets the tail settle before it is recorded
      for (let pass = loop ? 0 : 1; pass < 2; pass++)
        for (let i = pass ? 0 : Math.max(0, n - SR * 2); i < n; i++) {
          const y = b[w];
          lp += (y - lp) * 0.55;
          b[w] = x[i] + lp * g;
          w = (w + 1) % D;
          if (pass) out[i] += y * 0.3;
        }
    }
}
