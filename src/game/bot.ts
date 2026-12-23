import type { Ctl } from './input.ts';
import { STRIKE_DELAY } from './world.ts';
import type { Fighter, World } from './world.ts';

/** A simple player used by previews and automated playtests. */
export function botCtl(w: World, h: Fighter, magic = true): Ctl {
  const c: Ctl = { x: 0, y: 0, atk: false, jmp: false, mag: false, start: false };
  if (!h.alive) return c;
  // walk out of the marked spot when something is about to fall
  const s = w.strikes.find((q) => q.t > 14 && q.t < STRIKE_DELAY && Math.abs(q.x - h.x) < 32 && Math.abs(q.z - h.z) < 17);
  if (s && h.st === 'free') {
    c.x = h.x >= s.x ? 1 : -1;
    c.y = h.z >= s.z ? 1 : -1;
    return c;
  }
  const foes = w.foes.filter((f) => f.alive && w.onScreen(f.x));
  if (magic && h.pots >= 2 && (h.pots >= h.hero!.tiers.at(-1)! || foes.length >= 2 || w.boss) && h.st === 'free' && foes.length > 0) {
    c.mag = true;
    return c;
  }
  const loot = w.items[0] ?? w.thieves[0];
  const near: Fighter | undefined = foes.sort((a, b) => Math.abs(a.x - h.x) + Math.abs(a.z - h.z) * 2 - Math.abs(b.x - h.x) - Math.abs(b.z - h.z) * 2)[0];
  // grab nearby loot first, the way a player would
  const close = loot && Math.abs(loot.x - h.x) < 90 && !h.beast;
  const t: { x: number; z: number } | undefined = close ? loot : near ?? loot;
  if (!t) {
    if (w.livingHeroes.every((o) => o.x > h.x - 90)) c.x = 1;
    return c;
  }
  const dx = t.x - h.x;
  const dz = t.z - h.z;
  const reach = h.beast ? 80 : (h.def.moves.atk1.x1 - 8);
  if (Math.abs(dz) > 4) c.y = Math.sign(dz);
  if (Math.abs(dx) > reach) c.x = Math.sign(dx);
  else if (Math.abs(dx) < 14 && t === near) c.x = -Math.sign(dx || 1);
  else if (Math.sign(dx) !== h.dir) c.x = Math.sign(dx);
  if (t === loot && !('hits' in t)) {
    c.x = Math.abs(dx) > 3 ? Math.sign(dx) : 0;
    return c;
  }
  if (Math.abs(dx) <= reach && Math.abs(dz) <= 7 && (w.tick + h.pi * 5) % 11 === 0) c.atk = true;
  return c;
}
