import { P } from '../gfx/palette.ts';
import { CANVAS_H, CANVAS_W, Painter, bitmap } from '../gfx/rig.ts';
import type { Mat } from '../gfx/rig.ts';
import { Surface, crop } from '../gfx/surface.ts';
import type { Pt, Sprite } from '../gfx/surface.ts';

const s = new Surface(CANVAS_W, CANVAS_H);
const p = new Painter(s);
const OX = 110;
const OY = 160;
const q = (x: number, y: number): Pt => [OX + x, OY - y];
const cache = new Map<string, Sprite>();
const cached = (key: string, draw: () => void): Sprite => {
  let r = cache.get(key);
  if (!r) {
    s.clear();
    draw();
    cache.set(key, (r = crop(s, OX, OY)));
  }
  return r;
};

// ---------- komainu: the guardian lion-dog, ridden like the beasts of old ----------
const HEAD_L = [
  '......KKK...KKK.........',
  '....KKCcCKKKCcCKK.......',
  '...KCcccCKCcccCKCKK.....',
  '..KCccKcCCccKcCCccCK....',
  '..KCcCKCCcCCCCCcCKcK....',
  '.KKCCCCKKKKKKCCCCCCKK...',
  'KCcCKKKfffffffKKCCKffK..',
  'KcCcCKffKKKfffffKKKfffK.',
  'KCCcCKffKWKKfffffffffKKK',
  'KKCCKKffKWWKfffffffffKKK',
  'KCcCCKfffKKffffffffffffK',
  'KcCcCKFfffffffffKKKffffK',
  'KCCcCKFffffffKKKRRRKKKK.',
  '.KCCKKFFfffKKWRWRWKWK...',
  '.KCcCCKFffKRRRRRRRRK....',
  '..KcCcKFFfKRRWRWRWK.....',
  '..KCCcCKFFKKKKKKKKK.....',
  '...KKCCKKFFffffffK......',
  '....KCcCCKKKKKKKK.......',
  '.....KKKKK..............',
];
const HEAD_C = [
  ...HEAD_L.slice(0, 12),
  'KCCcCKFfffffffffffKKKKK.',
  '.KCCKKFFffKKKKKKKKWKWK..',
  '.KCcCCKFffffWfffffffK...',
  '..KcCcKFFFffffffffffK...',
  '..KCCcCKFFFFfffffffK....',
  '...KKCCKKFFFFFKKKKK.....',
  '....KCcCCKKKKK..........',
  '.....KKKKK..............',
];
export type BeastTone = 'jade' | 'red';
const TONES: Record<BeastTone, { f: Mat; m: Mat; swap: Record<string, number> }> = {
  jade: { f: { c: P.blue3, s: P.blue2, l: P.blue4 }, m: { c: P.pine1, s: P.pine0, l: P.pine2 }, swap: { f: P.blue3, F: P.blue2, C: P.pine1, c: P.pine2 } },
  red: { f: { c: P.red2, s: P.red1, l: P.red3 }, m: { c: P.gold1, s: P.gold0, l: P.gold2 }, swap: { f: P.red2, F: P.red1, C: P.gold1, c: P.gold2 } },
};

/** Height of the saddle above the ground; the rider sprite is lifted by this. */
export const SADDLE = 9;

export function beastSprite(tone: BeastTone, anim: 'idle' | 'walk' | 'run' | 'atk' | 'hurt', f: number): Sprite {
  return cached(`beast/${tone}/${anim}/${f}`, () => {
    const T = TONES[tone];
    const ph = (f / 6) * Math.PI * 2;
    const walk = anim === 'walk' || anim === 'run';
    const amp = anim === 'run' ? 15 : 8;
    const lift = anim === 'run' ? 9 : 4;
    const bob = anim === 'run' ? Math.sin(ph) * 3 : walk ? Math.abs(Math.sin(ph)) * 1.5 : f % 2;
    const ft = (x: number, o: number): Pt => (walk ? [x + Math.cos(ph + o) * amp, Math.max(0, Math.sin(ph + o)) * lift] : [x + (anim === 'hurt' ? -3 : 0), 0]);
    const run = anim === 'run';
    const fl = ft(19, 0);
    const fr = ft(14, run ? 0.8 : Math.PI);
    const bl = ft(-17, run ? Math.PI : Math.PI);
    const br = ft(-22, run ? Math.PI + 0.8 : 0);
    const tilt = anim === 'atk' ? 2 : anim === 'hurt' ? -3 : run ? Math.cos(ph) * 3 : 0;
    const ch: Pt = [15, 25 - bob + tilt];
    const hn: Pt = [-17, 24 - bob - tilt];
    const dk: Mat = { c: T.f.s, s: T.f.s };
    const limb = (root: Pt, foot: Pt, m: Mat, hind: boolean) => {
      const k: Pt = hind ? [(root[0] + foot[0]) / 2 - 4, (root[1] + foot[1]) / 2 - 1] : [(root[0] + foot[0]) / 2 + 3, (root[1] + foot[1]) / 2 + 1];
      p.cap(q(foot[0], foot[1] + 3), 3.4, q(foot[0] + 4, foot[1] + 2.6), 3).fill(m);
      p.cap(q(k[0], k[1]), 4, q(foot[0], foot[1] + 4), 3.2).fill(m);
      p.cap(q(root[0], root[1]), hind ? 8 : 7, q(k[0], k[1]), 4.6).fill(m);
      s.px(...q(foot[0] + 4, foot[1] + 1.5), P.ink);
      s.px(...q(foot[0] + 1, foot[1] + 1.5), P.ink);
    };
    // tail: three flame curls
    for (const [a, r] of [[0, 5], [1, 4.4], [2, 3.4]]) p.disc(q(hn[0] - 9 - a * 3.4, hn[1] + 9 + a * 5 + Math.sin(ph + a)), r).fill(T.m, { sh: 1 });
    limb([ch[0] + 1, ch[1] - 2], fr, dk, false);
    limb([hn[0] - 2, hn[1] - 1], br, dk, true);
    p.cap(q(...hn), 10.5, q(0, 25 - bob), 10).cap(q(0, 25 - bob), 10, q(...ch), 12);
    p.fill(T.f, { sh: 3 });
    // carved swirls on the flank
    const sw = (x: number, y: number) => {
      s.ring(q(x, y)[0], q(x, y)[1], 3, T.f.l!);
      s.px(...q(x, y), T.f.l!);
    };
    sw(-14, 24 - bob);
    limb([ch[0] - 4, ch[1] - 3], fl, T.f, false);
    limb([hn[0] + 1, hn[1] - 2], bl, T.f, true);
    // saddle cloth
    p.poly(q(-9, 35 - bob), q(6, 36 - bob), q(8, 22 - bob), q(-10, 21 - bob)).fill({ c: P.red1, s: P.red0 }, { sh: 1 });
    s.path([q(-9, 23 - bob), q(7, 24 - bob)], P.gold2);
    s.path([q(-9, 25 - bob), q(7, 26 - bob)], P.gold2);
    p.cap(q(-8, 35.5 - bob), 2.2, q(5, 36.5 - bob), 2.2).fill({ c: P.brown2, s: P.brown1 }, { sh: 1 });
    // mane ruff behind the head
    for (let i = 0; i < 6; i++) p.disc(q(ch[0] + 1 + Math.sin(i * 0.7) * 3.5, ch[1] + 14 - i * 5), 5).fill(T.m, { sh: 1 });
    const hd = bitmap(anim === 'atk' || anim === 'hurt' ? HEAD_L : HEAD_C, 4, 14, T.swap);
    p.stamp(hd, q(ch[0] + 6, ch[1] + 4 + (anim === 'atk' ? 2 : 0)), 0);
  });
}

// ---------- tanuki: the thief ----------
const TAN = bitmap([
  '..KKK......KKK...',
  '.KoooK....KoooK..',
  '.KoYoKKKKKKoYoK..',
  '..KoooooooooooK..',
  '.KooYYYooooYYYoK.',
  '.KoYNNNNooNNNNYK.',
  'KooNNWKNNYNWKNNKK',
  'KooNNKKNYYNKKNYYK',
  'KoooNNNYYYYNNYKKK',
  '.KoooYYYYYYYYYYYK',
  '..KooYYYYKKKKYYK.',
  '...KKoYYYYYYYKK..',
  '.....KKKKKKKK....',
], 7, 11, { n: P.brown1, o: P.brown2, Y: P.paper });

export function tanukiSprite(anim: 'run' | 'hurt', f: number, green: boolean): Sprite {
  return cached(`tanuki/${anim}/${f}/${green}`, () => {
    const ph = (f / 4) * Math.PI * 2;
    const fur: Mat = { c: P.brown2, s: P.brown1 };
    const hop = anim === 'run' ? Math.abs(Math.sin(ph)) * 2 : 0;
    const leg = (o: number, m: Mat) => {
      const x = anim === 'run' ? Math.cos(ph + o) * 6 : o ? 5 : -4;
      const y = anim === 'run' ? Math.max(0, Math.sin(ph + o)) * 4 : o ? 5 : 3;
      p.cap(q(0, 9 + hop), 2.6, q(x, y + 2), 2).cap(q(x, y + 1.6), 1.7, q(x + 3, y + 1.4), 1.5).fill(m, { sh: 1 });
    };
    p.cap(q(-6, 9 + hop), 3, q(-13, 13 + hop + Math.sin(ph)), 4).fill({ c: P.brown1, s: P.brown0 });
    leg(Math.PI, { c: P.brown1, s: P.brown0 });
    // loot sack
    const sack: Mat = green ? { c: P.pine2, s: P.pine1, l: P.moss } : { c: P.blue2, s: P.blue1, l: P.blue3 };
    p.disc(q(-7, 23 + hop), 8).cap(q(-7, 23 + hop), 7, q(0, 20 + hop), 3).fill(sack, { sh: 3 });
    s.path([q(-11, 26 + hop), q(-8, 23 + hop), q(-4, 24 + hop)], P.white);
    p.cap(q(0, 9 + hop), 6.4, q(1, 16 + hop), 5.4).fill(fur);
    s.ellipse(...q(2.4, 11 + hop), 4, 5, P.paper);
    leg(0, fur);
    p.stamp(TAN, q(2, 18 + hop), anim === 'hurt' ? -20 : 0);
    p.cap(q(-1, 16 + hop), 2, q(5, 15 + hop + (anim === 'hurt' ? 5 : 0)), 1.8).fill(fur, { sh: 1 });
  });
}

// ---------- pickups ----------
const item = (rows: string[]): Sprite => {
  const b = bitmap(rows, 0, 0);
  return { s: b.s, ox: b.s.w >> 1, oy: b.s.h - 1 };
};
export const ITEMS = {
  pot: item([
    '...KKKKK...',
    '..KbccbBK..',
    '...KKKKK...',
    '..KRRRRRK..',
    '.KbbbbbBBK.',
    'KbcbWWWBBBK',
    'KbcWbBbWBBK',
    'KbbWbWbWBBK',
    'KbbWbBbWBBK',
    'KBbbWWWBBBK',
    '.KBbbBBBBK.',
    '..KKKKKKK..',
  ]),
  onigiri: item([
    '.....KKK.....',
    '....KWWWK....',
    '...KWWWWTK...',
    '...KWWWWWK...',
    '..KWWWWWWTK..',
    '.KWWWWWWWWTK.',
    '.KWWKKKKKWTK.',
    'KWWWKmmmKWWTK',
    'KWWWKmmmKWWTK',
    '.KTTKmmmKTTK.',
    '..KKKKKKKKK..',
  ]),
  fish: item([
    '...........KK....',
    '.KK.....KKKRRK...',
    'KRrK..KKrrrrRRKK.',
    'KRrrKKrrrrrrrrWKK',
    '.KRrrrrrqqqrrrrrK',
    'KRrrKKqqqqqqrrKK.',
    'KRrK..KKqqqqKK...',
    '.KK.KKKKKKKKKKK..',
    '.KbbWWWWWWWWWbbK.',
    '..KKbbbbbbbbbKK..',
    '....KKKKKKKKK....',
  ]),
};
export type ItemKind = keyof typeof ITEMS;
