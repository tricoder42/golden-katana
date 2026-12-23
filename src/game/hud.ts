import { HEADS } from '../art/costumes.ts';
import { ITEMS } from '../art/creatures.ts';
import { VH, VW } from '../art/scenery.ts';
import { text } from '../gfx/font.ts';
import { P } from '../gfx/palette.ts';
import type { Surface } from '../gfx/surface.ts';
import type { HeroId } from './defs.ts';
import type { Fighter, World } from './world.ts';

const shown = new WeakMap<Fighter, number>();

export function bar(s: Surface, x: number, y: number, w: number, v: number, lag: number, c: number, c2: number, right = false): void {
  s.rect(x - 1, y - 1, w + 2, 7, P.ink);
  s.rect(x, y, w, 5, P.gray0);
  const a = Math.round(w * lag);
  const b = Math.ceil(w * v);
  const at = (n: number) => (right ? x + w - n : x);
  s.rect(at(a), y, a, 5, P.white);
  s.rect(at(b), y, b, 5, c);
  s.rect(at(b), y, b, 2, c2);
}

function panel(s: Surface, w: World, h: Fighter, right: boolean): void {
  const hero = h.hero!;
  const X = (x: number, ww = 0) => (right ? VW - x - ww : x);
  // portrait
  s.rect(X(4, 22), 4, 22, 22, P.ink);
  s.rect(X(5, 20), 5, 20, 20, right ? P.red0 : P.blue0);
  const head = HEADS[hero.id as HeroId].s;
  s.blit(head, X(7, head.w), 7, { flip: right });
  s.frame(X(4, 22), 4, 22, 22, P.gold1);
  text(s, hero.name, X(30), 4, P.white, { align: right ? 'r' : 'l' });
  // lives
  for (let i = 0; i < Math.max(0, h.lives); i++) {
    s.rect(X(76 + i * 7, 5), 4, 5, 6, P.ink);
    s.rect(X(77 + i * 7, 3), 5, 3, 4, P.red2);
  }
  let lag = shown.get(h) ?? 1;
  const v = h.hp / h.maxHp;
  lag = lag > v ? Math.max(v, lag - 0.008) : v;
  shown.set(h, lag);
  const low = v < 0.3 && (w.tick >> 3) & 1;
  bar(s, X(30, 90), 14, 90, v, lag, low ? P.red2 : P.gold1, low ? P.red3 : P.gold2, right);
  // magic: one slot per pot, brighter where a new spell tier is reached
  const max = hero.tiers[hero.tiers.length - 1];
  const pot = ITEMS.pot.s;
  for (let i = 0; i < max; i++) {
    const x = X(29 + i * 12, 11);
    if (i < h.pots) s.blit(pot, x, 21);
    else s.rect(x + 4, 27, 3, 3, P.ink);
    if (hero.tiers.includes(i + 1)) s.rect(x + 2, 34, 7, 2, i < h.pots ? P.gold2 : P.ink2);
  }
}

export function drawHud(s: Surface, w: World): void {
  w.heroes.forEach((h, i) => panel(s, w, h, i === 1));
  if (w.heroes.length > 1 && w.tick < 260 && w.tick & 16) w.heroes.forEach((h, i) => text(s, `${i + 1}P`, h.x - w.cam, h.z - h.y - 82, i ? P.red3 : P.blue3, { align: 'c' }));
  for (const b of w.beasts)
    if (!b.rider && !b.flee && w.heroes.some((h) => h.st === 'free' && Math.abs(h.x - b.x) < 46 && Math.abs(h.z - b.z) < 20) && w.tick & 16) text(s, 'RIDE!', b.x - w.cam, b.z - 62, P.gold2, { align: 'c' });
  const lords = w.bosses.filter((b) => b.hp > 0 || (shown.get(b) ?? 0) > 0.01);
  if (lords.length && w.bossT > 30 && w.clearT < 60) {
    const y = VH - 14;
    const two = w.bosses.length > 1;
    lords.forEach((b) => {
      const i = w.bosses.indexOf(b);
      const bw = two ? 150 : 220;
      const x = two ? 28 + i * 178 : 82;
      text(s, b.def.name, x + bw / 2, y - 11, P.white, { align: 'c' });
      let lag = shown.get(b) ?? 1;
      const v = b.hp / b.maxHp;
      lag = lag > v ? Math.max(v, lag - 0.004) : v;
      shown.set(b, lag);
      bar(s, x, y, bw, v, lag, P.red1, P.red2);
    });
  }
  if (w.goT > 0 && (w.goT >> 4) & 1) {
    text(s, 'GO', VW - 44, 70, P.gold2, { k: 3, align: 'c', c2: P.red2 });
    s.poly([[VW - 24, 72], [VW - 8, 81], [VW - 24, 90]], P.ink);
    s.poly([[VW - 22, 75], [VW - 11, 81], [VW - 22, 87]], P.gold2);
  }
  if (w.spell && w.spell.t < 80) {
    s.rect(0, 40, VW, 16, P.ink);
    s.rect(0, 40, VW, 1, P.gold1);
    s.rect(0, 55, VW, 1, P.gold1);
    text(s, w.spell.name, VW / 2, 44, P.gold3, { align: 'c' });
  }
}
