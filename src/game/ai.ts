import { VW } from '../art/scenery.ts';
import { TRICKS } from './tricks.ts';
import type { Dir, Fighter, World } from './world.ts';

const reachOf = (f: Fighter): number => f.def.moves.atk1.x1;

function pickTarget(w: World, f: Fighter): Fighter | null {
  let best: Fighter | null = null;
  let bd = Infinity;
  for (const h of w.heroes) {
    if (!h.alive) continue;
    const d = Math.abs(h.x - f.x) + Math.abs(h.z - f.z) * 1.6 + (h === f.target ? -30 : 0);
    if (d < bd) {
      bd = d;
      best = h;
    }
  }
  return best;
}

function go(w: World, f: Fighter, x: number, z: number, sp: number, face: Fighter | null): boolean {
  const dx = x - f.x;
  const dz = z - f.z;
  const mx = Math.abs(dx) > sp ? Math.sign(dx) * sp : 0;
  const mz = Math.abs(dz) > 1 ? Math.sign(dz) * sp * 0.7 : 0;
  if (mx || mz) w.walk(f, mx, mz);
  if (face) f.dir = face.x >= f.x ? 1 : -1;
  f.play(mx || mz ? 'walk' : 'idle');
  return !mx && !mz;
}

/** A place to stand `gap` px from the target, switching sides rather than leaving the screen. */
function standAt(w: World, t: Fighter, side: Dir, gap: number): number {
  const lo = w.cam + 14;
  const hi = w.cam + VW - 14;
  const x = t.x + side * gap;
  if (x >= lo && x <= hi) return x;
  const y = t.x - side * gap;
  return Math.max(lo, Math.min(hi, Math.abs((x < lo ? lo : hi) - t.x) > gap * 0.6 ? x : y));
}

/** Decide what an idle foe does this tick. Only a couple may press the attack at once. */
export function think(w: World, f: Fighter): void {
  const d = f.foe!;
  if (f.t % 40 === 0 || !f.target?.alive) f.target = pickTarget(w, f);
  const t = f.target;
  if (f.cool > 0) f.cool--;
  if (!t) {
    f.engaged = false;
    f.running = false;
    f.charge = 0;
    if (f.beast) w.rideMove(f.beast, 0, 0, false);
    else f.play('idle');
    return;
  }
  const dx = t.x - f.x;
  const dz = t.z - f.z;
  const dist = Math.abs(dx);
  const seen = f.x > w.cam + 6 && f.x < w.cam + VW - 6;

  if (f.beast) {
    const b = f.beast;
    if (b.atk > 0) return;
    if (f.cool <= 0 && seen && Math.abs(dz) < 7 && dist < 88 && dist > 24) {
      b.dir = f.dir = dx > 0 ? 1 : -1;
      return w.breathe(b);
    }
    const side: Dir = dx > 0 ? -1 : 1;
    const wx = standAt(w, t, side, f.cool > 30 ? 120 : 70) - f.x;
    w.rideMove(b, Math.abs(wx) > 6 ? Math.sign(wx) * 0.8 : 0, Math.abs(dz) > 3 ? Math.sign(dz) : 0, false);
    if (Math.abs(wx) <= 6) b.dir = f.dir = dx > 0 ? 1 : -1;
    return;
  }

  // the boss calls for help when wounded
  if (d.adds && f.calls < 2 && w.bosses.length < 2 && f.hp < f.maxHp * (f.calls ? 0.3 : 0.65)) {
    f.calls++;
    f.set('attack');
    f.play('roar', true);
    f.inv = 60;
    w.cue('roar');
    w.shake = 24;
    d.adds[f.calls - 1].forEach((foe, i) => w.pending.push({ s: { foe, side: i % 2 ? 'R' : 'L', z: 155 + i * 25 }, at: w.groupT + 30 + i * 30 }));
    return;
  }

  // special techniques
  if (f.trickCool > 0) f.trickCool--;
  else if (d.tricks && seen && f.charge === 0) {
    const can = d.tricks.filter((k) => TRICKS[k].ok(dist, Math.abs(dz)));
    // a crowd never throws everything at once
    if (can.length && (d.ai === 'boss' || w.shots.length + w.foes.filter((o) => o.trick).length < 3)) {
      f.dir = dx > 0 ? 1 : -1;
      w.startTrick(f, can[Math.floor(w.rand() * can.length)]);
      f.trickCool = (d.trickCool ?? 240) * (0.7 + w.rand() * 0.6) * (d.rage && f.hp < f.maxHp * 0.5 ? 0.6 : 1);
      return;
    }
  }

  // running charge
  if (f.charge > 0) {
    f.charge--;
    f.play('run');
    w.walk(f, f.dir * d.run, Math.abs(dz) > 1 ? Math.sign(dz) * 0.5 : 0);
    if ((dx * f.dir > 0 && dist < reachOf(f) + 6) || f.charge === 0 || dx * f.dir < -20) {
      f.charge = 0;
      w.startMove(f, 'dash');
    }
    return;
  }

  if (f.retreat > 0) {
    f.retreat--;
    go(w, f, Math.max(w.cam + 14, Math.min(w.cam + VW - 14, f.x - Math.sign(dx || 1) * 20)), f.z + (f.slot % 2 ? 6 : -6), d.speed * 0.7, t);
    return;
  }

  if (d.ai === 'archer') {
    if (dist < 34 && Math.abs(dz) < 7 && f.cool <= 0) {
      f.dir = dx > 0 ? 1 : -1;
      return w.startMove(f, 'atk1');
    }
    // keep out of reach, line up in depth when the bow is ready
    const line = f.trickCool < 70 ? t.z : t.z + (f.slot % 2 ? 26 : -26);
    const [a, b] = w.stage.zone(f.x);
    go(w, f, standAt(w, t, dx > 0 ? -1 : 1, 150 + (f.slot % 3) * 24), Math.max(a, Math.min(b, line)), d.speed, t);
    return;
  }

  const limit = w.livingHeroes.length > 1 ? 3 : 2;
  if (!f.engaged && f.cool <= 0 && seen) {
    const busy = w.foes.filter((o) => o.engaged && o.alive).length;
    if (busy < limit || d.ai === 'boss') f.engaged = true;
  }
  f.side = dx > 0 ? -1 : 1;

  if (!f.engaged) {
    // circle at a respectful distance, trying to surround the hero
    if (f.t % 90 === 0) f.slot = Math.floor(w.rand() * 6);
    const same = w.foes.filter((o) => o.alive && o !== f && o.side === f.side).length;
    const other = w.foes.filter((o) => o.alive && o.side !== f.side).length;
    let side: Dir = f.side;
    if (same > other + 1 && f.slot > 3) side = (-side) as Dir;
    const gap = reachOf(f) + 34 + (f.slot % 3) * 14;
    const tz = t.z + ((f.slot % 5) - 2) * 15;
    const [a, b] = w.stage.zone(f.x);
    go(w, f, standAt(w, t, side, gap), Math.max(a, Math.min(b, tz)), d.speed * 0.85, t);
    return;
  }

  const reach = reachOf(f) * 0.86;
  const open = t.st !== 'down' && t.st !== 'knock' && t.st !== 'getup' && t.inv < 20;
  if (open && seen && dist < reach && dist > 10 && Math.abs(dz) < 6) {
    f.dir = dx > 0 ? 1 : -1;
    const r = w.rand();
    if (d.ai === 'boss' || d.ai === 'brute') w.startMove(f, r < 0.55 ? 'atk1' : 'atk2');
    else if (d.ai === 'sword') w.startMove(f, r < 0.45 ? 'atk1' : r < 0.75 ? 'atk2' : 'fin');
    else w.startMove(f, r < 0.7 ? 'atk1' : 'atk2');
    return;
  }
  if (open && seen && dist > 105 && dist < 210 && Math.abs(dz) < 9 && w.rand() < (d.ai === 'boss' ? 0.03 : 0.018)) {
    f.dir = dx > 0 ? 1 : -1;
    f.charge = 80;
    if (d.big) w.cue('growl');
    return;
  }
  go(w, f, standAt(w, t, f.side, reach * 0.8), t.z, d.speed, t);
}
