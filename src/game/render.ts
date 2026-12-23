import { ITEMS, SADDLE, beastSprite, tanukiSprite } from '../art/creatures.ts';
import { flame } from '../art/scenery.ts';
import { fighterSprite } from '../art/sprites.ts';
import type { StageArt } from '../art/stage1.ts';
import { P } from '../gfx/palette.ts';
import { along } from '../gfx/rig.ts';
import type { BlitOpts, Pt, Surface } from '../gfx/surface.ts';
import { spellBack, spellFront } from './spells.ts';
import { STRIKE_DELAY, STRIKE_LIFE } from './world.ts';
import type { Fighter, Fx, Shot, Strike, World } from './world.ts';

function shadow(s: Surface, x: number, z: number, r: number): void {
  x = Math.round(x);
  z = Math.round(z);
  s.ellipse(x, z, r, r * 0.28, (a, b) => ((a + b) & 1 ? P.brown0 : 0));
}

function drawFighter(s: Surface, w: World, f: Fighter, cam: number): void {
  if (f.st === 'out' || f.hidden) return;
  if (f.st === 'down' && f.done && f.t > 24 && f.t & 2) return; // the fallen flicker away
  if (f.hero && f.inv > 0 && f.st !== 'getup' && f.st !== 'win' && (w.tick >> 1) & 1) return;
  const o: BlitOpts = { flip: f.dir === -1 };
  if (f.flash > 2) o.sil = P.white;
  else if (f.foe?.ai === 'boss' && f.hp < f.maxHp * 0.3 && (w.tick >> 3) & 1) {
    o.tint = P.red1;
    o.tintAmt = 0.35;
  }
  const lift = f.beast ? SADDLE + (f.beast.anim === 'run' ? Math.sin((f.beast.fi / 6) * Math.PI * 2) * 2 : 0) : f.y;
  const rise = f.st === 'down' && f.hp <= 0 && !f.done && f.t > 56 ? (w.tick & 2 ? 1 : -1) : 0;
  const shudder = rise || (f.st === 'hurt' && w.freeze > 0 ? (w.tick & 1 ? 1 : -1) : 0);
  s.sprite(fighterSprite(f.def.id, f.anim, f.fi), f.x - cam - (f.beast ? 2 * f.dir : 0) + shudder, f.z - lift, o);
}

function drawFx(s: Surface, f: Fx, cam: number): void {
  const x = f.x - cam;
  const y = f.z - f.y;
  const u = f.t / f.life;
  switch (f.k) {
    case 'hit':
    case 'heavy': {
      // brush-stroke star burst
      const n = f.k === 'heavy' ? 9 : 6;
      const R = (f.k === 'heavy' ? 24 : 15) * (0.5 + u * 0.8);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 360 + f.t * 2 + f.x;
        const r0 = R * u * 0.9;
        const w = (1 - u) * (f.k === 'heavy' ? 3.4 : 2.4);
        s.poly([along([x, y], a, r0, w), along([x, y], a, R * (i % 2 ? 1 : 0.65), 0), along([x, y], a, r0, -w)], i % 2 ? P.gold2 : P.red2);
      }
      if (u < 0.5) s.ellipse(x, y, R * 0.42 * (1 - u), R * 0.42 * (1 - u), P.white);
      break;
    }
    case 'dust':
    case 'poof':
      for (let i = 0; i < 6; i++) {
        const a = (i / 5) * Math.PI;
        const r = (1 - u) * (f.k === 'poof' ? 7 : 4);
        s.ellipse(x + Math.cos(a) * (6 + u * 16), y - 1 - Math.sin(a) * (2 + u * 7), r, r * 0.8, i % 2 ? P.paper : P.paper3);
      }
      break;
    case 'clink':
      for (let i = 0; i < 4; i++) {
        const a = 45 + i * 90;
        s.line(...along([x, y], a, 3 + u * 5, 0), ...along([x, y], a, 6 + u * 8, 0), i & 1 ? P.white : P.gold3);
      }
      break;
    case 'lava':
      for (let i = 0; i < 12; i++) {
        const v = (i / 11 - 0.5) * 2;
        const h = Math.sin(Math.min(1, u * 1.1) * Math.PI) * (30 - Math.abs(v) * 14);
        s.ellipse(x + v * (8 + u * 14), y - h, 3.2 * (1 - u * 0.6), 3.2 * (1 - u * 0.6), i % 3 ? P.gold2 : P.red2);
      }
      break;
    case 'splash':
      for (let i = 0; i < 12; i++) {
        const v = (i / 11 - 0.5) * 2;
        const h = Math.sin(Math.min(1, u * 1.1) * Math.PI) * (34 - Math.abs(v) * 18);
        s.ellipse(x + v * (10 + u * 16), y - h, 3.4 * (1 - u * 0.6), 3.4 * (1 - u * 0.6), i % 3 ? P.foam : P.blue3);
      }
      break;
    case 'shock':
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const r = f.t * 3.6;
        const px = x + Math.cos(a) * r;
        const py = y + (Math.sin(a) * r) / 2.4;
        const h = (1 - u) * (9 + (i % 3) * 5);
        s.poly([[px - 3, py + 1], [px + 3, py + 1], [px + (i % 2 ? 2 : -2), py - h]], i % 2 ? P.paper : P.brown2);
      }
      break;
    case 'breath': {
      const n = 7;
      const grow = Math.min(1, f.t / 12);
      const fade = f.t > f.life - 10 ? (f.life - f.t) / 10 : 1;
      for (let i = 0; i < n; i++) {
        const k = (i + 1) / n;
        if (k > grow) break;
        const px = x + f.dir * (42 + k * 58);
        const py = y + 2 - k * 2 + Math.sin(f.t * 0.5 + i) * 2;
        flame(s, px, py + (7 + k * 9), (16 + k * 24) * fade, f.t * 2, (5 + k * 7) * fade, i);
      }
      break;
    }
    case 'heal':
      for (let i = 0; i < 7; i++) {
        const px = x + Math.sin(i * 2.1) * 14;
        const py = y + 16 - u * 34 - (i % 3) * 6;
        s.rect(px - 1, py - 2, 2, 5, P.moss2);
        s.rect(px - 2, py - 1, 4, 3, P.moss2);
      }
      break;
  }
}

function drawShot(s: Surface, q: Shot, cam: number): void {
  const x = q.x - cam;
  const y = q.z - q.y;
  const d = q.vx >= 0 ? 1 : -1;
  switch (q.k) {
    case 'arrow':
      s.rect(x - 9, y - 4, 18, 3, P.ink);
      s.rect(x - 8, y - 3, 16, 1, P.paper);
      s.poly([[x + 7 * d, y - 6], [x + 13 * d, y - 2.5], [x + 7 * d, y + 1]], P.steel);
      s.rect(x - 9 * d - 1, y - 5, 4, 5, P.red2);
      break;
    case 'star': {
      const a = q.t * 34;
      for (let i = 0; i < 4; i++) s.poly([along([x, y - 3], a + i * 90, 7, 0), along([x, y - 3], a + i * 90 + 55, 3, 0), along([x, y - 3], a + i * 90 - 35, 3, 0)], P.ink);
      for (let i = 0; i < 4; i++) s.poly([along([x, y - 3], a + i * 90, 5.5, 0), along([x, y - 3], a + i * 90 + 55, 2.2, 0), along([x, y - 3], a + i * 90 - 35, 2.2, 0)], i & 1 ? P.steel : P.steel0);
      break;
    }
    case 'feather':
      s.poly([[x - 9 * d, y - 5], [x + 9 * d, y - 3], [x - 9 * d, y + 1], [x - 5 * d, y - 2]], P.ink);
      s.line(x - 7 * d, y - 3, x + 7 * d, y - 3, P.blue2);
      s.px(x + 9 * d, y - 3, P.white);
      break;
    case 'ice':
      s.poly([[x - 11 * d, y - 8], [x + 4 * d, y - 13], [x + 13 * d, y - 7], [x + 4 * d, y - 1]], P.blue1);
      s.poly([[x - 9 * d, y - 8], [x + 4 * d, y - 11], [x + 11 * d, y - 7], [x + 4 * d, y - 3]], P.blue4);
      s.poly([[x - 2 * d, y - 9], [x + 4 * d, y - 11], [x + 11 * d, y - 7]], P.white);
      if (q.t & 2) s.px(x - 13 * d, y - 6 + (q.t % 5), P.foam);
      break;
    case 'fire':
      flame(s, x, y + 3, 26 + (q.t % 6), q.t * 2, 8, q.t % 3);
      flame(s, x - 9 * d, y + 3, 15, q.t * 2, 5, 2);
      break;
    case 'water':
      s.poly([[x - 16 * d, y + 3], [x - 6 * d, y - 18], [x + 7 * d, y - 26], [x + 14 * d, y - 17], [x + 6 * d, y - 13], [x + 9 * d, y + 3]], P.blue0);
      s.poly([[x - 13 * d, y + 2], [x - 5 * d, y - 16], [x + 6 * d, y - 23], [x + 4 * d, y - 12], [x + 6 * d, y + 2]], P.blue2);
      for (let i = 0; i < 5; i++) s.ellipse(x + (i * 4 - 4) * d, y - 25 + Math.abs(i - 2) * 3 + (q.t & 1), 3.4, 3, P.foam);
      break;
    case 'skull': {
      const b = y - 8 + Math.sin(q.t * 0.12) * 3;
      flame(s, x - d * 3, b + 9, 24, q.t * 1.5, 9, 3);
      s.ellipse(x, b, 7, 6.4, P.ink);
      s.ellipse(x, b, 5.8, 5.2, P.foam);
      s.rect(x - 3 + d, b + 4, 6, 3, P.foam);
      s.rect(x - 2 + d * 2 - 1, b - 1, 2, 3, P.ink);
      s.rect(x + 2 + d * 2 - 1, b - 1, 2, 3, P.ink);
      break;
    }
    case 'gold': {
      const f = Math.min(1, q.t / 5);
      const arc = (r: number, w: number, c: number) => {
        const o: Pt[] = [];
        const n: Pt[] = [];
        for (let i = 0; i <= 8; i++) {
          const a = (i / 8 - 0.5) * Math.PI * 0.95;
          o.push([x + d * (Math.cos(a) * r * 0.7 - 8), y - 17 + Math.sin(a) * r]);
          n.push([x + d * (Math.cos(a) * r * 0.7 - 8 - w * Math.cos(a)), y - 17 + Math.sin(a) * r * 0.97]);
        }
        s.poly([...o, ...n.reverse()], c);
      };
      arc(24 * f, 13, P.gold1);
      arc(23 * f, 9, P.gold2);
      arc(22 * f, 4, P.white);
      break;
    }
  }
}

function drawStrike(s: Surface, q: Strike, cam: number): void {
  const x = q.x - cam;
  const u = q.t / STRIKE_DELAY;
  if (u < 1) {
    // the warning: a closing ring on the ground
    const c = q.k === 'ice' ? P.blue3 : q.k === 'bolt' ? P.gold3 : P.red2;
    s.ellipse(x, q.z, 18 * u, 6 * u, (a, b) => ((a + b) & 1 ? P.ink : 0));
    if (q.t & 4 || u > 0.7) {
      s.ring(x, q.z, 18, c, 1, 0.36);
      s.ring(x, q.z, 18 + (1 - u) * 14, c, 1, 0.36);
    }
    const left = STRIKE_DELAY - q.t;
    if (left > 16 || q.k === 'bolt') return;
    const y = q.z - left * 14;
    if (q.k === 'rock') {
      s.poly([[x - 11, y - 6], [x - 5, y - 18], [x + 7, y - 17], [x + 12, y - 7], [x + 4, y], [x - 7, y]], P.ink);
      s.poly([[x - 9, y - 6], [x - 4, y - 16], [x + 6, y - 15], [x + 10, y - 7], [x + 3, y - 2], [x - 6, y - 2]], P.gray0);
      s.poly([[x - 1, y - 13], [x + 6, y - 15], [x + 10, y - 7], [x + 4, y - 7]], P.gray1);
      flame(s, x, y - 12, 22, q.t * 3, 7);
    } else if (q.k === 'ice') {
      s.poly([[x - 7, y - 30], [x + 7, y - 30], [x, y + 1]], P.blue1);
      s.poly([[x - 5, y - 29], [x + 5, y - 29], [x, y - 2]], P.blue4);
      s.poly([[x, y - 29], [x + 5, y - 29], [x, y - 4]], P.white);
    } else {
      for (let i = 0; i < 4; i++) s.ellipse(x + i * 2, y - i * 9, 8 - i * 1.7, 9 - i * 1.7, [P.white, P.gold2, P.red2, P.red1][i]);
    }
    return;
  }
  const v = (q.t - STRIKE_DELAY) / (STRIKE_LIFE - STRIKE_DELAY);
  if (q.k === 'bolt') {
    const pts: Pt[] = [];
    for (let i = 0; i <= 9; i++) pts.push([x + (i === 9 ? 0 : Math.sin(i * 7.3 + q.x + (q.t >> 1)) * 13), (q.z * i) / 9]);
    if (v < 0.7) {
      s.path(pts, P.gold2, 5);
      s.path(pts, P.white, 2);
    }
  }
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1)) * Math.PI;
    const r = 8 + v * 24;
    const c = q.k === 'ice' ? [P.white, P.blue4] : q.k === 'rock' ? [P.gray1, P.gold2] : [P.gold2, P.red2];
    s.ellipse(x + Math.cos(a) * r, q.z - Math.sin(a) * r * 0.9, 3.4 * (1 - v), 3.4 * (1 - v), c[i & 1]);
  }
  if (q.k === 'fire' && v < 0.9) flame(s, x, q.z + 3, 34 * (1 - v * 0.6), q.t * 2, 11);
}

export function drawWorld(s: Surface, w: World, art: StageArt): void {
  const shake = w.shake > 0 ? Math.round(Math.sin(w.tick * 2.2) * Math.min(4, w.shake * 0.5)) : 0;
  const cam = Math.round(w.cam);
  for (const l of art.back) s.blit(l.s, -cam * l.f, l.f === 1 ? shake : 0);
  art.live(s, cam, w.tick);
  if (w.spell) {
    const u = Math.min(1, w.spell.t / 18);
    s.wash(P.night, 0.62 * u);
    spellBack(s, w.spell, cam);
  }

  // shadows first, then everyone from far to near
  const fighters = [...w.heroes, ...w.foes];
  for (const f of fighters) if (f.st !== 'out' && f.st !== 'fall' && !f.beast && !f.hidden && f.x > cam - 60) {
    const [, b] = w.stage.zone(f.x);
    if (f.z <= b + 4) shadow(s, f.x - cam, f.z + shake, Math.max(5, f.def.w * 1.5 - f.y * 0.06));
  }
  for (const b of w.beasts) shadow(s, b.x - cam, b.z + shake, 30);
  for (const t of w.thieves) shadow(s, t.x - cam, t.z + shake, 9);
  for (const i of w.items) shadow(s, i.x - cam, i.z + shake, 6);
  for (const q of w.shots) if (q.y) shadow(s, q.x - cam, q.z + shake, 6);

  const list: { z: number; d: () => void }[] = [];
  const sunk: Fighter[] = [];
  for (const f of fighters) {
    if (f.st === 'fall') sunk.push(f);
    else list.push({ z: f.z + (f.beast ? 0.1 : 0), d: () => drawFighter(s, w, f, cam - 0) });
  }
  for (const b of w.beasts) list.push({ z: b.z, d: () => s.sprite(beastSprite(b.tone, b.anim, b.fi), b.x - cam, b.z, { flip: b.dir === -1 }) });
  for (const t of w.thieves) list.push({ z: t.z, d: () => s.sprite(tanukiSprite(t.hurt > 0 ? 'hurt' : 'run', t.hurt > 0 ? 0 : (t.t >> 2) & 3, t.green), t.x - cam, t.z - t.y, { flip: t.dir === -1 }) });
  for (const i of w.items) if (i.t < 760 || i.t & 4) list.push({ z: i.z - 0.2, d: () => s.sprite(ITEMS[i.kind], i.x - cam, i.z - i.y) });
  for (const q of w.strikes) list.push({ z: q.t < STRIKE_DELAY - 16 ? 0 : q.z + 0.2, d: () => drawStrike(s, q, cam) });
  for (const q of w.shots) list.push({ z: q.z + 0.4, d: () => drawShot(s, q, cam) });
  for (const f of w.fx) list.push({ z: f.z + 0.3, d: () => drawFx(s, f, cam) });
  list.sort((a, b) => a.z - b.z);
  for (const e of list) e.d();

  if (w.spell) {
    const t: [number, number][] = w.foes.filter((f) => f.alive && w.onScreen(f.x)).map((f) => [f.x - cam, f.z]);
    spellFront(s, w.spell, cam, t);
  }
  art.front.forEach((l, i) => {
    s.blit(l.s, -cam * l.f, l.f === 1 ? shake : 0);
    if (i === 0) for (const f of sunk) drawFighter(s, w, f, cam);
  });
  for (const f of w.fx) if (f.k === 'splash' || f.k === 'lava') drawFx(s, f, cam);
  art.over?.(s, cam, w.tick);
}
