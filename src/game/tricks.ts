// Special techniques of foes and bosses. Each one is an animation with timed
// events; the world runs the clock and the events do the damage.
import { VW } from '../art/scenery.ts';
import type { Dir, Fighter, ShotKind, StrikeKind, World } from './world.ts';

export type TrickId =
  | 'arrow' | 'star' | 'fan' | 'dive' | 'leap' | 'blink' | 'feathers' | 'ice' | 'icerain' | 'firerow' | 'firerain'
  | 'skulls' | 'bolts' | 'crescent' | 'crescents' | 'rockfall' | 'anchorwave';
export interface Trick {
  anim: string;
  /** ticks at which `go` fires */
  at: number[];
  dur: number;
  /** ticks between "I can" and doing it again, scaled per foe */
  ok(dist: number, dz: number): boolean;
  go(w: World, f: Fighter, i: number): void;
}

const shoot = (w: World, f: Fighter, k: ShotKind, vx: number, vz = 0, dx = 20) => w.addShot(k, f.x + f.dir * dx, f.z, f.dir * vx, vz, f);
const heroOf = (w: World, f: Fighter): Fighter | null => (f.target?.alive ? f.target : (w.livingHeroes[0] ?? null));
const face = (f: Fighter, t: Fighter) => (f.dir = t.x >= f.x ? 1 : -1);

function jumpTo(w: World, f: Fighter, x: number, z: number, vy: number): void {
  const T = (2 * vy) / 0.26;
  x = Math.max(w.cam + 24, Math.min(w.cam + VW - 24, x));
  const trick = f.trick;
  f.set('air');
  f.trick = trick;
  f.play('jump', true);
  f.fi = 1;
  f.vy = vy;
  f.vx = Math.max(-5, Math.min(5, (x - f.x) / T));
  f.vz = Math.max(-1.4, Math.min(1.4, (z - f.z) / T));
  w.cue('jump');
}
const rain = (k: StrikeKind, n: number) => (w: World, f: Fighter, i: number) => {
  const hs = w.livingHeroes;
  for (let q = 0; q < n; q++) {
    const h = hs[(i + q) % Math.max(1, hs.length)];
    // the first strike of a volley seeks a hero, the others fence them in
    w.addStrike(k, h && q === 0 ? h.x : w.cam + 30 + w.rand() * (VW - 60), h && q === 0 ? h.z : null, f);
  }
};

export const TRICKS: Record<TrickId, Trick> = {
  arrow: { anim: 'shoot', at: [36], dur: 54, ok: (d, z) => d > 60 && d < 290 && z < 7, go: (w, f) => { shoot(w, f, 'arrow', 5.2); w.cue('arrow'); } },
  star: { anim: 'atk1', at: [9], dur: 26, ok: (d, z) => d > 80 && d < 240 && z < 7, go: (w, f) => { shoot(w, f, 'star', 3.9); w.cue('star'); } },
  fan: {
    anim: 'cast', at: [22, 34], dur: 52, ok: (d) => d > 70,
    go: (w, f, i) => { for (const v of i ? [-0.45, 0.45] : [-0.9, 0, 0.9]) shoot(w, f, 'star', 3.7, v); w.cue('star'); },
  },
  dive: {
    anim: 'idle', at: [12], dur: 14, ok: (d) => d > 70 && d < 220,
    go(w, f) {
      const t = heroOf(w, f);
      if (!t) return;
      face(f, t);
      jumpTo(w, f, t.x - f.dir * 14, t.z, 4.9);
      f.move = f.def.moves.jatk;
      f.hitSet.clear();
      f.play('jatk', true);
    },
  },
  leap: {
    anim: 'roar', at: [16], dur: 20, ok: (d) => d > 60 && d < 330,
    go(w, f) {
      const t = heroOf(w, f);
      if (!t) return;
      face(f, t);
      jumpTo(w, f, t.x, t.z, 6.3);
    },
  },
  blink: {
    anim: 'cast', at: [16, 48, 64], dur: 70, ok: (d) => d > 50,
    go(w, f, i) {
      if (i === 0) {
        f.hidden = true;
        f.inv = 34;
        w.addFx('poof', f.x, f.z + 1, 24);
        w.cue('blink');
      } else if (i === 1) {
        const t = heroOf(w, f);
        if (t) {
          const side = (-t.dir) as Dir;
          let x = t.x + side * 42;
          if (x < w.cam + 16 || x > w.cam + VW - 16) x = t.x - side * 42;
          f.x = x;
          const [a, b] = w.stage.zone(x);
          f.z = Math.max(a, Math.min(b, t.z));
          face(f, t);
        }
        f.hidden = false;
        f.play('idle', true);
        w.addFx('poof', f.x, f.z + 1, 24);
        w.cue('blink');
      } else w.startMove(f, w.rand() < 0.5 ? 'atk1' : 'atk2');
    },
  },
  feathers: {
    anim: 'cast', at: [20, 30, 40], dur: 58, ok: (d) => d > 60,
    go: (w, f, i) => { for (const v of [[-0.7, 0.7], [0], [-1.1, 1.1]][i]) shoot(w, f, 'feather', 4.1, v); w.cue('star'); },
  },
  ice: { anim: 'cast', at: [24, 38], dur: 58, ok: (d) => d > 50, go: (w, f, i) => { for (const v of i ? [0] : [-0.6, 0.6]) shoot(w, f, 'ice', 3.2, v); w.cue('ice'); } },
  icerain: { anim: 'cast', at: [20, 38, 56], dur: 84, ok: () => true, go: rain('ice', 3) },
  firerow: { anim: 'atk2', at: [26], dur: 58, ok: (d) => d > 50, go: (w, f) => { for (const v of [-0.55, 0, 0.55]) shoot(w, f, 'fire', 2.7, v, 40); w.cue('fire'); w.shake = 8; } },
  firerain: { anim: 'roar', at: [18, 34, 50, 66], dur: 88, ok: () => true, go: rain('fire', 3) },
  skulls: { anim: 'cast', at: [22, 40], dur: 62, ok: () => true, go: (w, f, i) => { for (const z of [-14, 14]) w.addShot('skull', f.x + f.dir * 14, f.z + z, f.dir * (1.5 + i * 0.3), 0, f); w.cue('skull'); } },
  bolts: { anim: 'cast', at: [20, 36, 52, 68], dur: 90, ok: () => true, go: rain('bolt', 2) },
  crescent: { anim: 'atk1', at: [15], dur: 36, ok: (d, z) => d > 60 && z < 12, go: (w, f) => { shoot(w, f, 'gold', 4.4, 0, 30); w.cue('gold'); } },
  crescents: { anim: 'atk2', at: [14, 24, 34], dur: 58, ok: (d) => d > 60, go: (w, f, i) => { shoot(w, f, 'gold', 4, [0, -0.7, 0.7][i], 30); w.cue('gold'); } },
  rockfall: { anim: 'roar', at: [18, 36, 54], dur: 80, ok: () => true, go: rain('rock', 3) },
  anchorwave: { anim: 'atk2', at: [24], dur: 54, ok: (d) => d > 60, go: (w, f) => { for (const v of [-0.4, 0.4]) shoot(w, f, 'water', 3, v, 40); w.cue('splash'); w.shake = 8; } },
};
