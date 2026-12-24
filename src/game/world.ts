import { SADDLE, beastSprite } from '../art/creatures.ts';
import type { BeastTone, ItemKind } from '../art/creatures.ts';
import { ANIMS } from '../art/poses.ts';
import { VW } from '../art/scenery.ts';
import { rng } from '../gfx/surface.ts';
import { think } from './ai.ts';
import { FOES, HEROES } from './defs.ts';
import type { Def, FoeDef, FoeId, HeroDef, HeroId, HitKind, Move } from './defs.ts';
import type { Ctl } from './input.ts';
import { SPELLS } from './spells.ts';
import type { Spell } from './spells.ts';
import type { Spawn, StageDef } from './stages.ts';
import { TRICKS } from './tricks.ts';
import type { TrickId } from './tricks.ts';

export type Dir = 1 | -1;
export type State = 'free' | 'attack' | 'air' | 'land' | 'hurt' | 'knock' | 'down' | 'getup' | 'grab' | 'held' | 'cast' | 'ride' | 'fall' | 'win' | 'out';

const GRAV = 0.26;
const JUMP = 4.7;
const SCREEN_PAD = 14;

export class Fighter {
  def: Def;
  hero: HeroDef | null = null;
  foe: FoeDef | null = null;
  pi = -1;
  x = 0;
  z = 0;
  y = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  dir: Dir = 1;
  hp: number;
  maxHp: number;
  st: State = 'free';
  t = 0;
  anim = 'idle';
  fi = 0;
  ft = 0;
  ended = false;
  move: Move | null = null;
  hitSet = new Set<unknown>();
  landed = false;
  combo = 0;
  comboT = 0;
  buf = 0;
  running = false;
  tapDir = 0;
  tapT = 0;
  prevX = 0;
  inv = 0;
  flash = 0;
  stun = 0;
  hurtN = 0;
  hurtT = 0;
  poise = 0;
  thrown: Fighter | null = null; // thrower, while flying as a projectile
  bounced = false;
  mate: Fighter | null = null; // grab partner
  beast: Beast | null = null;
  // heroes
  pots = 0;
  lives = 3;
  stats = { kills: 0, deaths: 0, taken: 0, spells: 0, thrown: 0 };
  // foes
  cool = 40;
  engaged = false;
  retreat = 0;
  charge = 0;
  side: Dir = 1;
  slot = 0;
  target: Fighter | null = null;
  calls = 0;
  trick: TrickId | null = null;
  trickCool = 0;
  hidden = false;
  /** has already used up its one return from the dead */
  risen = false;

  constructor(def: Def) {
    this.def = def;
    this.hp = this.maxHp = def.hp;
  }

  get alive(): boolean {
    return this.hp > 0 && this.st !== 'out' && this.st !== 'fall';
  }

  set(st: State): void {
    this.st = st;
    this.t = 0;
    if (st !== 'attack') this.move = null;
    this.trick = null;
    this.hidden = false;
  }

  /** Beaten for good, as opposed to a skeleton about to gather itself up. */
  get done(): boolean {
    return this.hp <= 0 && !(this.foe?.revive && !this.risen);
  }

  play(anim: string, restart = false): void {
    if (this.anim === anim && !restart) return;
    this.anim = anim;
    this.fi = 0;
    this.ft = 0;
    this.ended = false;
  }

  animate(rate = 1): void {
    const a = ANIMS[this.def.id][this.anim];
    this.ft += rate;
    if (this.ft >= a.t[this.fi]) {
      if (this.fi + 1 < a.f.length) {
        this.fi++;
        this.ft = 0;
      } else if (a.loop) {
        this.fi = 0;
        this.ft = 0;
      } else this.ended = true;
    }
  }
}

export interface Beast {
  x: number;
  z: number;
  dir: Dir;
  tone: BeastTone;
  rider: Fighter | null;
  anim: 'idle' | 'walk' | 'run' | 'atk' | 'hurt';
  fi: number;
  ft: number;
  atk: number;
  falls: number;
  flee: boolean;
  gone: boolean;
}

export interface Thief {
  x: number;
  z: number;
  y: number;
  vy: number;
  dir: Dir;
  green: boolean;
  t: number;
  hits: number;
  hurt: number;
  tx: number;
  tz: number;
  leave: boolean;
  life: number;
  gone: boolean;
}

export interface Item {
  kind: ItemKind;
  x: number;
  z: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  gone: boolean;
}

export type ShotKind = 'arrow' | 'star' | 'feather' | 'ice' | 'fire' | 'water' | 'skull' | 'gold';
export interface Shot {
  k: ShotKind;
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  t: number;
  own: Fighter;
  hit: Set<unknown>;
  gone: boolean;
}
/** y: height above ground, h: body height, z: depth reach; `cut` ones can be struck down */
export const SHOTS: Record<ShotKind, { y: number; h: number; r: number; z: number; dmg: number; kind: HitKind; life: number; cut: boolean }> = {
  arrow: { y: 34, h: 6, r: 10, z: 7, dmg: 8, kind: 'light', life: 100, cut: true },
  star: { y: 32, h: 6, r: 5, z: 7, dmg: 5, kind: 'light', life: 110, cut: true },
  feather: { y: 34, h: 6, r: 7, z: 7, dmg: 6, kind: 'light', life: 110, cut: true },
  ice: { y: 22, h: 14, r: 8, z: 8, dmg: 9, kind: 'heavy', life: 130, cut: true },
  fire: { y: 0, h: 24, r: 9, z: 8, dmg: 11, kind: 'heavy', life: 120, cut: false },
  water: { y: 0, h: 26, r: 12, z: 9, dmg: 11, kind: 'heavy', life: 110, cut: false },
  skull: { y: 22, h: 16, r: 8, z: 9, dmg: 8, kind: 'heavy', life: 230, cut: true },
  gold: { y: 0, h: 34, r: 9, z: 10, dmg: 13, kind: 'heavy', life: 100, cut: false },
};
/** Something about to come down on a marked spot. */
export type StrikeKind = 'rock' | 'ice' | 'fire' | 'bolt';
export interface Strike {
  k: StrikeKind;
  x: number;
  z: number;
  t: number;
  own: Fighter | null;
}
export const STRIKE_DELAY = 54;
export const STRIKE_LIFE = 72;
const STRIKE_DMG: Record<StrikeKind, number> = { rock: 11, ice: 9, fire: 10, bolt: 11 };

export type FxKind = 'hit' | 'heavy' | 'dust' | 'splash' | 'shock' | 'breath' | 'heal' | 'poof' | 'clink' | 'lava';
export interface Fx {
  k: FxKind;
  x: number;
  z: number;
  y: number;
  t: number;
  life: number;
  dir: Dir;
  own?: Fighter;
  hit?: Set<unknown>;
  dmg?: number;
}

const FX_LIFE: Record<FxKind, number> = { hit: 12, heavy: 18, dust: 18, splash: 34, shock: 26, breath: 34, heal: 26, poof: 26, clink: 10, lava: 34 };

export class World {
  stage: StageDef;
  rand: () => number;
  heroes: Fighter[] = [];
  foes: Fighter[] = [];
  beasts: Beast[] = [];
  thieves: Thief[] = [];
  items: Item[] = [];
  fx: Fx[] = [];
  shots: Shot[] = [];
  strikes: Strike[] = [];
  spell: Spell | null = null;
  cam = 0;
  tick = 0;
  freeze = 0;
  shake = 0;
  slow = 0;
  wi = 0;
  gi = 0;
  waveOn = false;
  pending: { s: Spawn; at: number }[] = [];
  groupT = 0;
  goT = 0;
  thiefI = 0;
  /** first living boss of the current fight */
  get boss(): Fighter | null {
    return this.bosses.find((b) => b.hp > 0) ?? this.bosses[0] ?? null;
  }
  bosses: Fighter[] = [];
  /** ticks since the current wave was called; negative while the arena rests */
  waveT = 0;
  bossT = 0;
  cleared = false;
  clearT = 0;
  camp = false;
  /** sound cues raised this tick, drained by the shell */
  cues: string[] = [];

  constructor(stage: StageDef, heroIds: HeroId[], seed = 1) {
    this.stage = stage;
    this.rand = rng(seed);
    if (stage.arena) this.waveT = -170;
    heroIds.forEach((id, i) => {
      const f = new Fighter(HEROES[id]);
      f.hero = HEROES[id];
      f.pi = i;
      f.x = 70 - i * 26;
      f.z = 165 + i * 22;
      f.pots = 1;
      f.inv = 90;
      this.heroes.push(f);
    });
  }

  get livingHeroes(): Fighter[] {
    return this.heroes.filter((h) => h.alive);
  }
  get over(): boolean {
    return this.heroes.every((h) => h.st === 'out');
  }

  cue(n: string): void {
    this.cues.push(n);
  }

  addFx(k: FxKind, x: number, z: number, y: number, dir: Dir = 1, extra: Partial<Fx> = {}): Fx {
    const f: Fx = { k, x, z, y, dir, t: 0, life: FX_LIFE[k], ...extra };
    this.fx.push(f);
    return f;
  }

  // ------------------------------------------------------------ main loop
  step(ctl: Ctl[]): void {
    this.tick++;
    if (this.shake > 0) this.shake--;
    if (this.spell) {
      this.stepSpell();
      return;
    }
    if (this.freeze > 0) {
      this.freeze--;
      // keep listening so that buffered combo presses are never lost
      this.heroes.forEach((h, i) => {
        if (ctl[i]?.atk && h.st === 'attack') h.buf = 14;
      });
      return;
    }
    if (this.slow > 0) {
      this.slow--;
      if (this.tick % 3) return;
    }
    for (let i = 0; i < this.heroes.length; i++) {
      this.stepHero(this.heroes[i], ctl[i]);
      if (this.spell) return; // one spell at a time, even if both players cast at once
    }
    for (const f of this.foes) if (f.st === 'free' || f.st === 'ride') think(this, f);
    for (const f of [...this.heroes, ...this.foes]) this.stepBody(f);
    this.separate();
    for (const b of this.beasts) this.stepBeast(b);
    for (const t of this.thieves) this.stepThief(t);
    for (const it of this.items) this.stepItem(it);
    for (const f of this.fx) this.stepFx(f);
    for (const q of this.shots) this.stepShot(q);
    for (const q of this.strikes) this.stepStrike(q);
    this.shots = this.shots.filter((q) => !q.gone);
    this.strikes = this.strikes.filter((q) => q.t < STRIKE_LIFE);
    this.fx = this.fx.filter((f) => f.t < f.life);
    this.items = this.items.filter((i) => !i.gone);
    this.beasts = this.beasts.filter((b) => !b.gone);
    this.thieves = this.thieves.filter((t) => !t.gone);
    this.foes = this.foes.filter((f) => f.st !== 'out');
    if (!this.camp) {
      this.stepWaves();
      this.stepCamera();
    }
    if (this.cleared) this.clearT++;
  }

  // ------------------------------------------------------------ heroes
  private stepHero(h: Fighter, c: Ctl | undefined): void {
    if (!c || h.st === 'out') return;
    if (h.comboT > 0 && --h.comboT === 0) h.combo = 0;
    if (h.buf > 0) h.buf--;
    if (this.cleared && (h.st === 'free' || h.st === 'ride')) {
      if (h.st === 'ride') this.dismount(h, false);
      else if (h.y === 0) {
        h.set('win');
        h.play('win');
      }
      return;
    }
    // double tap to run
    if (h.tapT > 0) h.tapT--;
    if (c.x && c.x !== h.prevX) {
      if (h.tapDir === c.x && h.tapT > 0) h.running = true;
      h.tapDir = c.x;
      h.tapT = 16;
      if (h.running && c.x !== h.tapDir) h.running = false;
    }
    if (!c.x || (h.running && c.x !== h.dir && h.st === 'free')) h.running = h.running && !!c.x && c.x === h.tapDir && h.tapT > 0;
    if (c.run && c.x) h.running = true;
    h.prevX = c.x;

    switch (h.st) {
      case 'free': {
        if (c.mag && h.pots > 0) return this.cast(h);
        if (c.atk && c.jmp) return this.startMove(h, 'back');
        if (c.atk || c.jmp) {
          const b = this.beasts.find((q) => !q.rider && !q.flee && Math.abs(q.x - h.x) < 24 && Math.abs(q.z - h.z) < 11);
          if (b) return this.mount(h, b);
        }
        if (c.atk) return this.heroAttack(h, c);
        if (c.jmp) {
          h.set('air');
          h.play('jump', true);
          h.vy = JUMP;
          h.vx = c.x * (h.running ? h.def.run : h.def.speed);
          h.vz = c.y * h.def.speed * 0.6;
          this.cue('jump');
          return;
        }
        const sp = h.running ? h.def.run : h.def.speed;
        if (c.x) h.dir = c.x as Dir;
        this.walk(h, c.x * sp, c.y * h.def.speed * 0.72);
        h.play(h.running && c.x ? 'run' : c.x || c.y ? 'walk' : 'idle');
        break;
      }
      case 'air':
        if (c.jmp && !h.move && h.t < 4) break;
        if (c.atk && !h.move) {
          if (h.t < 4) {
            h.y = 0;
            h.vy = 0;
            this.startMove(h, 'back');
            break;
          }
          const stab = Math.abs(h.vx) > h.def.speed * 1.3;
          h.move = h.def.moves[stab ? 'stab' : 'jatk'];
          h.hitSet.clear();
          h.play(h.move.anim, true);
          this.cue('swing');
        }
        break;
      case 'attack':
        if (h.t < 5 && c.jmp && h.move?.anim !== 'back') this.startMove(h, 'back');
        else if (c.atk) h.buf = 14;
        break;
      case 'ride': {
        const b = h.beast!;
        if (c.jmp) {
          this.dismount(h, true);
          break;
        }
        if (b.atk > 0) break;
        if (c.atk) {
          this.breathe(b);
          break;
        }
        this.rideMove(b, c.x, c.y, h.running);
        break;
      }
    }
  }

  private heroAttack(h: Fighter, c: Ctl): void {
    if (h.running && c.x) return this.startMove(h, 'dash');
    const near = this.foes.find((f) => f.st === 'hurt' && Math.abs(f.z - h.z) < 10 && (f.x - h.x) * h.dir > 0 && Math.abs(f.x - h.x) < 40);
    if (near && h.combo >= 2 && c.x && !near.foe!.big) {
      h.set('grab');
      h.play('grab', true);
      h.mate = near;
      if (c.x !== h.dir) h.combo = -99; // marks a throw over the shoulder
      near.set('held');
      near.mate = h;
      near.play('hurt', true);
      this.cue('grab');
      return;
    }
    if (h.combo < 0) h.combo = 0;
    const seq = ['atk1', 'atk2', near && Math.abs(near.x - h.x) < 32 ? 'kick' : 'atk1', 'fin'];
    this.startMove(h, seq[h.combo % 4]);
  }

  startTrick(f: Fighter, id: TrickId): void {
    f.set('attack');
    f.trick = id;
    f.play(TRICKS[id].anim, true);
    f.vx = f.vz = 0;
    f.charge = 0;
  }

  startMove(f: Fighter, name: string): void {
    f.set('attack');
    f.move = f.def.moves[name];
    f.play(f.move.anim, true);
    f.hitSet.clear();
    f.landed = false;
    f.buf = 0;
    f.running = false;
    f.vx = 0;
    f.vz = 0;
  }

  private cast(h: Fighter): void {
    const hero = h.hero!;
    let tier = 0;
    while (tier < hero.tiers.length && h.pots >= hero.tiers[tier]) tier++;
    if (!tier) return;
    h.pots = 0;
    h.stats.spells++;
    h.set('cast');
    h.play('cast', true);
    this.spell = { kind: hero.spell, tier, by: h, t: 0, name: hero.tierNames[tier - 1], x: h.x, z: h.z, seed: this.tick };
    this.cue('cast');
  }

  private stepSpell(): void {
    const sp = this.spell!;
    const d = SPELLS[sp.kind][sp.tier - 1];
    sp.t++;
    sp.by.animate();
    for (const f of this.foes) if (f.flash > 0) f.flash--;
    if (sp.t === 26) this.cue('spell-' + sp.kind);
    if (d.hits.includes(sp.t)) {
      this.shake = 8;
      this.cue('boom');
      for (const f of this.foes)
        if (this.onScreen(f.x) && f.alive) {
          f.flash = 6;
          if (f.st === 'free' || f.st === 'attack') {
            f.set('hurt');
            f.stun = 30;
            f.play('hurt', true);
          }
        }
    }
    if (sp.t >= d.dur) {
      this.shots = [];
      this.strikes = [];
      this.spell = null;
      sp.by.set('free');
      sp.by.play('idle');
      for (const h of this.heroes) h.inv = Math.max(h.inv, 50);
      for (const f of [...this.foes])
        if (this.onScreen(f.x) && f.alive) {
          f.risen = true; // the restless dead stay down after magic
          this.damage(f, Math.round(d.dmg * (f.foe!.ai === 'boss' ? 0.75 : 1)), 'heavy', f.x - f.dir * -4, sp.by, true);
        }
      for (const t of this.thieves) if (this.onScreen(t.x)) this.hitThief(t);
    }
  }

  onScreen(x: number): boolean {
    return x > this.cam - 10 && x < this.cam + VW + 10;
  }

  // ------------------------------------------------------------ movement
  walk(f: Fighter, dx: number, dz: number): void {
    const [a, b] = this.stage.zone(f.x + dx);
    if (f.z < a - 1.5 || f.z > b + 1.5) {
      // slide along the abutment towards the opening
      f.z += f.z < a ? 1 : -1;
      return;
    }
    f.x += dx;
    f.z = Math.max(a, Math.min(b, f.z + dz));
  }

  private clampHero(h: Fighter): void {
    const lo = this.cam + SCREEN_PAD;
    const hi = this.cam + VW - SCREEN_PAD;
    if (h.x < lo) h.x = lo;
    if (h.x > hi) h.x = hi;
  }

  private stepBody(f: Fighter): void {
    f.t++;
    if (f.inv > 0) f.inv--;
    if (f.flash > 0) f.flash--;
    if (f.hurtT > 0 && --f.hurtT === 0) f.hurtN = 0;
    if (f.poise > 0 && this.tick % 10 === 0) f.poise--;
    switch (f.st) {
      case 'free':
      case 'win':
        f.animate();
        break;
      case 'attack':
        this.stepAttack(f);
        break;
      case 'air': {
        f.animate();
        f.x += f.vx;
        if (f.foe) f.x = Math.max(this.cam + 16, Math.min(this.cam + VW - 16, f.x));
        const [a, b] = this.stage.zone(f.x);
        f.z = Math.max(a, Math.min(b, f.z + f.vz));
        f.y += f.vy;
        f.vy -= GRAV;
        if (f.move && f.fi === f.move.on) this.strike(f, f.move);
        if (f.vy < 0 && f.hero) {
          const m = this.beasts.find((q) => !q.rider && !q.flee && f.y < 30 && f.y > 8 && Math.abs(q.x - f.x) < 18 && Math.abs(q.z - f.z) < 12);
          if (m && !f.move) {
            this.mount(f, m);
            break;
          }
        }
        if (f.y <= 0 && f.vy < 0) {
          f.y = 0;
          if (f.trick === 'leap') {
            this.addFx('shock', f.x, f.z, 0, f.dir, { own: f, hit: new Set(), dmg: 11 });
            this.shake = 12;
            this.cue('slam');
          }
          f.set('land');
          f.play('land', true);
          this.addFx('dust', f.x, f.z, 0);
          this.cue('land');
        }
        break;
      }
      case 'land':
        f.animate();
        if (f.ended) this.toFree(f);
        break;
      case 'hurt':
        f.animate();
        if (f.t > f.stun) this.toFree(f);
        break;
      case 'grab':
        this.stepGrab(f);
        break;
      case 'held':
        if (!f.mate || f.mate.st !== 'grab') {
          f.mate = null;
          this.knock(f, f.dir === 1 ? -1 : 1, 2, 2);
        }
        break;
      case 'knock':
        this.stepKnock(f);
        break;
      case 'fall':
        f.y += f.vy;
        f.vy -= GRAV;
        if (f.t === 24) {
          const pit = this.stage.pit ?? 'water';
          if (pit !== 'void') this.addFx(pit === 'lava' ? 'lava' : 'splash', f.x, f.z, -14);
          if (pit !== 'void') this.cue(pit === 'lava' ? 'fire' : 'splash');
        }
        if (f.t > 50) {
          if (f.foe) f.st = 'out';
          else {
            f.hp -= 30;
            f.stats.taken += 30;
            if (f.hp <= 0) this.loseLife(f);
            else this.dropIn(f);
          }
        }
        break;
      case 'down':
        if (f.hp <= 0 && !f.done) {
          if (f.t > 80) {
            f.risen = true;
            f.hp = Math.round(f.maxHp * 0.5);
            f.set('getup');
            f.play('getup', true);
            f.inv = 20;
            this.cue('rattle');
          }
        } else if (f.hp <= 0) {
          if (f.t > 56) {
            if (f.foe) f.st = 'out';
            else this.loseLife(f);
          }
        } else if (f.t > (f.hero ? 22 : 34)) {
          f.set('getup');
          f.play('getup', true);
          f.inv = f.hero ? 70 : 20;
        }
        break;
      case 'getup':
        f.animate();
        if (f.ended) this.toFree(f);
        break;
      case 'ride':
        f.animate();
        break;
    }
    if (f.hero && f.st !== 'out') this.clampHero(f);
  }

  private toFree(f: Fighter): void {
    f.set('free');
    f.play('idle');
    f.vx = f.vz = 0;
    f.running = false;
  }

  private stepAttack(f: Fighter): void {
    const m = f.move;
    const before = f.fi;
    f.animate();
    if (f.trick) {
      const tr = TRICKS[f.trick];
      const i = tr.at.indexOf(f.t);
      if (i >= 0) tr.go(this, f, i);
      if (f.trick && f.st === 'attack' && f.t >= tr.dur) {
        f.cool = f.foe!.cool * (0.5 + this.rand() * 0.5);
        this.toFree(f);
      }
      return;
    }
    if (!m) {
      // roar: no hit box
      if (f.ended) this.toFree(f);
      return;
    }
    if (f.fi === m.on && before !== m.on) this.cue(m.heavySwing ? 'swing2' : 'swing');
    if (f.fi === m.on) {
      if (m.push && !(f.landed && m.kind === 'light')) this.walk(f, f.dir * m.push, 0);
      this.strike(f, m);
      if (m.shock && f.ft === 5) {
        this.addFx('shock', f.x + f.dir * m.x1 * 0.8, f.z, 0, f.dir, { own: f, hit: new Set(), dmg: 10 });
        this.shake = 10;
        this.cue('slam');
      }
    }
    if (f.hero && f.fi > m.on && f.buf > 0 && f.ft >= 2 && f.landed && m.kind === 'light') {
      this.nextHit(f);
      return;
    }
    if (f.ended) {
      if (f.foe) {
        f.engaged = false;
        f.cool = f.foe.cool * (0.6 + this.rand() * 0.8) * (f.foe.rage && f.hp < f.maxHp * 0.5 ? 0.5 : 1);
        f.retreat = 24 + this.rand() * 40;
      }
      const again = f.hero && f.buf > 0;
      this.toFree(f);
      if (again) this.nextHit(f);
    }
  }

  private nextHit(f: Fighter): void {
    this.heroAttack(f, { x: f.prevX, y: 0, atk: true, jmp: false, mag: false, start: false });
  }

  private stepGrab(f: Fighter): void {
    const v = f.mate!;
    const was = f.fi;
    f.animate();
    if (v.st === 'held') {
      const i = f.fi;
      v.dir = (-f.dir) as Dir;
      if (i === 0) {
        v.x = f.x + f.dir * 18;
        v.y = 4;
      } else {
        if (was === 0 && f.combo === -99) f.dir = (-f.dir) as Dir;
        v.x = f.x + f.dir * 2;
        v.y = 40;
        v.play('knock', true);
        v.fi = 1;
      }
      v.z = f.z - 0.5;
      if (i === 2) {
        v.mate = null;
        v.st = 'free';
        f.stats.thrown++;
        this.damage(v, Math.round(14 * f.hero!.power), 'heavy', f.x, f, true);
        v.vx = f.dir * 4.4;
        v.vy = 2;
        v.y = 34;
        v.thrown = f;
        this.cue('throw');
      }
    }
    if (f.ended) {
      f.combo = 0;
      f.mate = null;
      this.toFree(f);
    }
  }

  private stepKnock(f: Fighter): void {
    f.animate();
    f.x += f.vx;
    f.z += f.vz;
    f.y += f.vy;
    f.vy -= GRAV;
    const [a, b] = this.stage.zone(f.x);
    f.z = Math.max(a, f.z);
    if (!this.stage.water(f.x)) f.z = Math.min(b, f.z);
    if (f.foe?.ai === 'boss') f.z = Math.min(b, f.z);
    if (f.foe && !this.camp) {
      const lo = this.cam - 26;
      const hi = this.cam + VW + 26;
      if (f.x < lo) f.x = lo;
      if (f.x > hi) f.x = hi;
    }
    if (f.thrown) {
      for (const o of this.foes)
        if (o !== f && o.alive && !f.hitSet.has(o) && Math.abs(o.x - f.x) < 20 && Math.abs(o.z - f.z) < 13 && f.y < o.def.h) {
          f.hitSet.add(o);
          this.damage(o, 12, 'heavy', f.x - Math.sign(f.vx) * 10, f.thrown);
        }
    }
    if (f.y <= 0 && f.vy < 0) {
      if (this.stage.water(f.x) && f.z > b + 4) {
        f.set('fall');
        if (f.foe) {
          if (!f.done) this.credit(f, f.thrown);
          f.hp = 0;
        }
        this.cue('scream');
        return;
      }
      f.z = Math.min(b, f.z);
      f.y = 0;
      f.vz = 0;
      this.addFx('dust', f.x, f.z, 0);
      this.cue('thud');
      if (!f.bounced) {
        f.bounced = true;
        f.vy = 1.7;
        f.vx *= 0.45;
      } else {
        f.set('down');
        f.play('down', true);
        f.vx = 0;
        f.thrown = null;
        if (f.hp <= 0 && f.foe) this.cue('die');
      }
    }
  }

  private credit(f: Fighter, by: Fighter | null): void {
    if (f.hp <= 0) return;
    const h = by?.hero ? by : this.livingHeroes[0];
    if (h) h.stats.kills++;
  }

  // ------------------------------------------------------------ damage
  private strike(f: Fighter, m: Move): void {
    const x0 = f.dir === 1 ? f.x + m.x0 : f.x - m.x1;
    const x1 = f.dir === 1 ? f.x + m.x1 : f.x - m.x0;
    const foes = f.hero ? this.foes : this.heroes;
    const power = f.hero?.power ?? 1;
    for (const o of foes) {
      if (f.hitSet.has(o) || Math.abs(o.z - f.z) > 10) continue;
      if (o.x + o.def.w < x0 || o.x - o.def.w > x1) continue;
      if (o.st !== 'ride' && (o.y > f.y + (m.h ?? 62) || o.y + o.def.h < f.y)) continue;
      const behind = m.x1 < 20 ? -f.dir : f.dir;
      if (this.damage(o, Math.round(m.dmg * power), m.kind, o.x - behind, f)) {
        f.hitSet.add(o);
        f.landed = true;
        if (f.hero) {
          if (m.kind === 'light') {
            if (f.hitSet.size === 1) f.combo++;
            f.comboT = 48;
          } else f.combo = 0;
        }
      }
    }
    if (f.hero)
      for (const t of this.thieves)
        if (!f.hitSet.has(t) && t.hurt <= 0 && Math.abs(t.z - f.z) < 12 && t.x + 9 > x0 && t.x - 9 < x1) {
          f.hitSet.add(t);
          this.hitThief(t);
        }
  }

  /** Returns true when the blow connected. */
  damage(f: Fighter, dmg: number, kind: HitKind, fromX: number, by: Fighter | null, force = false): boolean {
    if (f.st === 'out' || f.st === 'fall' || f.st === 'down' || f.st === 'win') return false;
    if (!force && (f.inv > 0 || f.st === 'getup' || f.st === 'held' || (f.st === 'knock' && f.y > 26) || f.st === 'cast' || f.st === 'grab')) return false;
    if (f.hp <= 0 || f.hidden) return false;
    const dir: Dir = f.x >= fromX ? 1 : -1;
    const lethal = dmg >= f.hp;
    if (lethal && f.foe && !(f.foe.revive && !f.risen)) this.credit(f, by);
    f.hp = Math.max(0, f.hp - dmg);
    if (f.hero) f.stats.taken += dmg;
    f.flash = 4;
    const heavy = kind === 'heavy';
    if (!force || !this.spell) this.addFx(heavy ? 'heavy' : 'hit', f.x - dir * 4, f.z + 0.5, f.y + f.def.h * 0.62, dir);
    this.cue(heavy ? 'hit2' : 'hit');
    if (!this.spell) this.freeze = Math.max(this.freeze, lethal ? 8 : heavy ? 6 : 3);
    if (heavy) this.shake = Math.max(this.shake, 4);

    if (f.st === 'ride') {
      this.dismount(f, false);
      this.knock(f, dir, 2.2, 3);
      return true;
    }
    if (lethal) {
      this.knock(f, dir, f.foe?.ai === 'boss' ? 1.2 : 2.6, 3.8);
      if (f.hero) this.cue('herodie');
      if (this.bosses.includes(f)) this.bossDown();
      return true;
    }
    const p = f.foe?.poise ?? 0;
    if (p) {
      f.poise += dmg;
      if (heavy && f.poise >= p * 2) {
        f.poise = 0;
        this.knock(f, dir, 1.6, 2.6);
      } else if (f.y > 0 && f.st !== 'knock') {
        if (f.poise >= p) this.knock(f, dir, 1.4, 2);
      } else if (f.poise >= p && f.st !== 'hurt') {
        this.flinch(f, dir, 26);
      } else if (f.st === 'knock') this.knock(f, dir, 1.6, 2.4);
      return true;
    }
    f.hurtN++;
    f.hurtT = 70;
    if (heavy || f.y > 0 || f.hurtN >= 5) this.knock(f, dir, 2.4, 3.3, by);
    else this.flinch(f, dir, f.hero ? 20 : 27);
    return true;
  }

  private flinch(f: Fighter, dir: Dir, stun: number): void {
    f.set('hurt');
    f.stun = stun;
    f.dir = (-dir) as Dir;
    f.play(f.hurtN % 2 ? 'hurt' : 'hurt2', true);
    f.engaged = false;
    this.walk(f, dir * 3, 0);
  }

  knock(f: Fighter, dir: Dir, vx: number, vy: number, by: Fighter | null = null): void {
    f.set('knock');
    f.play('knock', true);
    f.dir = (-dir) as Dir;
    f.vx = dir * vx;
    f.vy = vy;
    f.vz = by && this.stage.water(f.x) ? (f.z >= by.z - 1 ? 0.95 : -0.4) : 0;
    f.bounced = false;
    f.hurtN = 0;
    f.engaged = false;
    f.hitSet = new Set([f]);
    f.thrown = null;
  }

  private bossDown(): void {
    this.cue('bossdie');
    if (this.bosses.some((b) => b.hp > 0)) return;
    const last = this.wi === this.stage.waves.length - 1;
    this.slow = last ? 130 : 70;
    for (const o of this.foes) {
      o.risen = true;
      if (!this.bosses.includes(o) && o.alive) {
        o.hp = 0;
        if (o.beast) this.dismount(o, false);
        this.knock(o, this.rand() < 0.5 ? 1 : -1, 2, 3.4);
      }
    }
    this.pending = [];
    this.shots = [];
    this.strikes = [];
    this.gi = this.stage.waves[this.wi].groups.length - 1;
    if (last) this.cleared = true;
  }

  private loseLife(h: Fighter): void {
    h.lives--;
    h.stats.deaths++;
    if (h.lives > 0) this.dropIn(h);
    else {
      h.lives = 0;
      h.hp = 0;
      h.st = 'out';
    }
  }

  /** A fresh hero falls from the sky and floors everyone around. */
  dropIn(h: Fighter): void {
    if (h.hp <= 0) h.hp = h.maxHp;
    const mid = this.cam + VW * 0.4 + h.pi * 30;
    h.x = this.stage.water(h.x) || !this.onScreen(h.x) ? mid : h.x;
    const [a, b] = this.stage.zone(h.x);
    h.z = Math.max(a, Math.min(b, this.stage.water(h.x) ? (a + b) / 2 : h.z));
    h.y = 120;
    h.vy = -2;
    h.vx = h.vz = 0;
    h.set('air');
    h.play('jump', true);
    h.fi = 1;
    h.inv = 150;
  }

  // ------------------------------------------------------------ beasts
  mount(f: Fighter, b: Beast): void {
    b.rider = f;
    f.beast = b;
    f.set('ride');
    f.play('ride', true);
    f.y = 0;
    f.running = false;
    f.x = b.x;
    f.z = b.z;
    this.cue('mount');
  }

  dismount(f: Fighter, jump: boolean): void {
    const b = f.beast;
    if (!b) return;
    b.rider = null;
    b.anim = 'idle';
    b.fi = 0;
    b.atk = 0;
    f.beast = null;
    if (!jump) {
      b.falls++;
      if (b.falls >= 4) b.flee = true;
      if (f.st === 'ride') this.toFree(f);
      return;
    }
    f.set('air');
    f.play('jump', true);
    f.y = 12;
    f.vy = 3.4;
    f.vx = f.dir * 1.4;
    f.vz = 0;
  }

  rideMove(b: Beast, dx: number, dz: number, run: boolean): void {
    const f = b.rider!;
    if (dx) b.dir = f.dir = dx > 0 ? 1 : -1;
    const sp = run ? 3.5 : 1.9;
    f.x = b.x;
    f.z = b.z;
    this.walk(f, dx * sp, dz * 1.1);
    if (f.hero) this.clampHero(f);
    b.x = f.x;
    b.z = f.z;
    const a = !dx && !dz ? 'idle' : run ? 'run' : 'walk';
    if (b.anim !== a) {
      b.anim = a;
      b.fi = b.ft = 0;
    }
    if (run && dx)
      for (const o of f.hero ? this.foes : this.heroes)
        if (o.alive && Math.abs(o.z - b.z) < 11 && (o.x - b.x) * b.dir > 0 && Math.abs(o.x - b.x) < 38 && o.y < 24) this.damage(o, 10, 'heavy', b.x, f);
  }

  breathe(b: Beast): void {
    b.atk = 46;
    b.anim = 'atk';
    b.fi = b.ft = 0;
    b.rider!.play('rideatk', true);
    this.cue('growl');
  }

  private stepBeast(b: Beast): void {
    b.ft++;
    const per = b.anim === 'run' ? 4 : b.anim === 'walk' ? 6 : 16;
    if (b.ft >= per) {
      b.ft = 0;
      b.fi = (b.fi + 1) % (b.anim === 'run' || b.anim === 'walk' ? 6 : 2);
    }
    if (b.flee) {
      b.anim = 'run';
      b.dir = b.x - this.cam > VW / 2 ? 1 : -1;
      b.x += b.dir * 3.4;
      if (!this.onScreen(b.x - b.dir * 40)) b.gone = true;
      return;
    }
    if (b.atk > 0) {
      b.atk--;
      if (b.atk === 36 && b.rider) {
        this.addFx('breath', b.x, b.z + 1, 27, b.dir, { own: b.rider, hit: new Set(), dmg: b.rider.hero ? 16 : 11 });
        this.cue('fire');
      }
      if (b.atk === 0) {
        b.anim = 'idle';
        b.rider?.play('ride', true);
        if (b.rider?.foe) {
          b.rider.engaged = false;
          b.rider.cool = 90 + this.rand() * 60;
        }
      }
    }
    if (b.rider) {
      b.rider.x = b.x;
      b.rider.z = b.z;
      b.rider.dir = b.dir;
      b.rider.y = 0;
    } else if (b.x < this.cam - 80) b.gone = true;
  }

  // ------------------------------------------------------------ thieves, items, effects
  addThief(green: boolean, side: Dir, life = 420): void {
    const x = side === 1 ? this.cam + VW + 16 : this.cam - 16;
    this.thieves.push({ x, z: 165, y: 0, vy: 0, dir: (-side) as Dir, green, t: 0, hits: 0, hurt: 0, tx: this.cam + VW / 2, tz: 170, leave: false, life, gone: false });
  }

  hitThief(t: Thief): void {
    if (t.hurt > 0 || t.gone) return;
    t.hits++;
    t.hurt = 26;
    t.vy = 2.6;
    this.addFx('hit', t.x, t.z + 1, 22);
    this.cue('squeak');
    const kind: ItemKind = t.green ? (t.hits === 1 ? 'fish' : 'onigiri') : 'pot';
    this.items.push({ kind, x: t.x, z: t.z, y: 20, vx: (this.rand() - 0.5) * 2.4, vy: 3.2, t: 0, gone: false });
    if (t.hits >= (t.green ? 2 : 3)) t.leave = true;
  }

  private stepThief(t: Thief): void {
    t.t++;
    if (t.y > 0 || t.vy > 0) {
      t.y += t.vy;
      t.vy -= GRAV;
      if (t.y <= 0) t.y = t.vy = 0;
    }
    if (t.hurt > 0) {
      t.hurt--;
      return;
    }
    if (t.t > t.life) t.leave = true;
    const sp = t.leave ? 2.7 : 1.9;
    if (t.leave) t.tx = t.dir === 1 ? this.cam + VW + 60 : this.cam - 60;
    const dx = t.tx - t.x;
    const dz = t.tz - t.z;
    if (Math.abs(dx) < 4 && Math.abs(dz) < 4 && !t.leave) {
      const [a, b] = this.stage.zone(this.cam + VW / 2);
      t.tx = this.cam + 40 + this.rand() * (VW - 80);
      t.tz = a + 4 + this.rand() * (b - a - 8);
    }
    if (Math.abs(dx) >= 3) {
      t.dir = dx > 0 ? 1 : -1;
      t.x += t.dir * sp;
    }
    if (Math.abs(dz) >= 2) t.z += Math.sign(dz) * sp * 0.55;
    if (t.leave && !this.onScreen(t.x)) t.gone = true;
  }

  private stepItem(it: Item): void {
    it.t++;
    if (it.y > 0 || it.vy > 0) {
      it.y += it.vy;
      it.x += it.vx;
      it.vy -= GRAV;
      if (it.y <= 0) {
        it.y = 0;
        it.vy = it.vy < -1.5 ? -it.vy * 0.4 : 0;
      }
    }
    it.x = Math.max(this.cam + 10, Math.min(this.cam + VW - 10, it.x));
    if (it.t > 900) it.gone = true;
    if (it.t < 20) return;
    for (const h of this.heroes) {
      if (!h.alive || h.y > 10 || Math.abs(h.x - it.x) > 15 || Math.abs(h.z - it.z) > 10) continue;
      if (h.st === 'knock' || h.st === 'down') continue;
      it.gone = true;
      if (it.kind === 'pot') {
        const t = h.hero!.tiers;
        h.pots = Math.min(t[t.length - 1], h.pots + 1);
        this.cue('pot');
      } else {
        h.hp = Math.min(h.maxHp, h.hp + (it.kind === 'fish' ? 45 : 22));
        this.addFx('heal', h.x, h.z + 1, 30);
        this.cue('eat');
      }
      break;
    }
  }

  addShot(k: ShotKind, x: number, z: number, vx: number, vz: number, own: Fighter): void {
    this.shots.push({ k, x, z, y: SHOTS[k].y, vx, vz, t: 0, own, hit: new Set(), gone: false });
  }

  private stepShot(q: Shot): void {
    const d = SHOTS[q.k];
    q.t++;
    if (q.k === 'skull' && q.t < 170) {
      // will-o'-wisps drift after the nearest hero
      const h = this.livingHeroes.sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0];
      if (h) {
        q.vz += Math.sign(h.z - q.z) * 0.03;
        q.vz = Math.max(-0.8, Math.min(0.8, q.vz));
        q.vx += Math.sign(h.x - q.x) * 0.025;
        q.vx = Math.max(-1.9, Math.min(1.9, q.vx));
      }
    }
    q.x += q.vx;
    q.z += q.vz;
    if (q.t > d.life || q.x < this.cam - 30 || q.x > this.cam + VW + 30) {
      q.gone = true;
      return;
    }
    // a well timed swing cuts projectiles out of the air
    if (d.cut)
      for (const h of this.heroes) {
        const m = h.st === 'attack' ? h.move : null;
        const dx = (q.x - h.x) * h.dir;
        if (!m || h.fi < m.on || h.fi > m.on + 1 || dx < -4 || dx > m.x1 + 8 || Math.abs(q.z - h.z) > 12) continue;
        q.gone = true;
        this.addFx('clink', q.x, q.z + 1, q.y + 3);
        this.cue('clink');
        return;
      }
    for (const h of this.heroes) {
      if (!h.alive || q.hit.has(h) || Math.abs(h.z - q.z) > d.z || Math.abs(h.x - q.x) > d.r + h.def.w) continue;
      if (h.y > q.y + d.h || h.y + h.def.h < q.y) continue;
      if (this.damage(h, d.dmg, d.kind, q.x - Math.sign(q.vx) * 10, q.own)) {
        q.hit.add(h);
        q.gone = q.k !== 'gold';
      }
    }
  }

  /** z = null picks a random depth. */
  addStrike(k: StrikeKind, x: number, z: number | null, own: Fighter | null): void {
    const [a, b] = this.stage.zone(x);
    this.strikes.push({ k, x, z: z ?? a + 4 + this.rand() * (b - a - 8), t: 0, own });
  }

  private stepStrike(q: Strike): void {
    q.t++;
    if (q.t !== STRIKE_DELAY) return;
    this.cue(q.k === 'ice' ? 'ice' : q.k === 'bolt' ? 'spell-thunder' : 'boom');
    this.shake = Math.max(this.shake, 6);
    // falling rocks do not take sides; a caster's magic does
    for (const f of q.own ? this.heroes : [...this.heroes, ...this.foes])
      if (f.alive && f.foe?.ai !== 'boss' && Math.abs(f.x - q.x) < 17 + f.def.w * 0.5 && Math.abs(f.z - q.z) < 11 && f.y < 50) this.damage(f, STRIKE_DMG[q.k], 'heavy', q.x + (f.x === q.x ? 1 : 0), q.own);
  }

  private stepFx(f: Fx): void {
    f.t++;
    if (f.k === 'breath') {
      const own = f.own!;
      if (!own.beast) {
        f.t = Math.max(f.t, f.life - 8);
        return;
      }
      f.x = own.beast.x;
      f.z = own.beast.z + 1;
      const r = 34 + Math.min(1, f.t / 12) * 62;
      if (f.t > 3 && f.t < 28)
        for (const o of own.hero ? this.foes : this.heroes) {
          const d = (o.x - f.x) * f.dir;
          if (!f.hit!.has(o) && d > 14 && d < r + o.def.w && Math.abs(o.z - f.z) < 12 && (o.y < 42 || o.st === 'ride') && this.damage(o, f.dmg!, 'heavy', f.x, own)) f.hit!.add(o);
        }
      if (own.hero && f.t === 10) for (const t of this.thieves) if ((t.x - f.x) * f.dir > 0 && Math.abs(t.x - f.x) < r && Math.abs(t.z - f.z) < 12) this.hitThief(t);
    } else if (f.k === 'shock') {
      const r = f.t * 3.6;
      for (const o of f.own?.hero ? this.foes : this.heroes)
        if (!f.hit!.has(o) && o.y < 7 && Math.abs(Math.hypot(o.x - f.x, (o.z - f.z) * 2.4) - r) < 9 && this.damage(o, f.dmg!, 'heavy', f.x, f.own ?? null)) f.hit!.add(o);
    }
  }

  // ------------------------------------------------------------ crowd, waves, camera
  private separate(): void {
    const g = this.foes.filter((f) => f.st === 'free' || f.st === 'ride');
    for (let i = 0; i < g.length; i++)
      for (let j = i + 1; j < g.length; j++) {
        const a = g[i];
        const b = g[j];
        if (Math.abs(a.x - b.x) < 20 && Math.abs(a.z - b.z) < 9) {
          const s = a.z < b.z || (a.z === b.z && i & 1) ? -0.5 : 0.5;
          if (!a.beast) this.walk(a, a.x < b.x ? -0.4 : 0.4, s);
          if (!b.beast) this.walk(b, a.x < b.x ? 0.4 : -0.4, -s);
        }
      }
  }

  spawn(s: Spawn): Fighter {
    const d = FOES[s.foe];
    const f = new Fighter(d);
    f.foe = d;
    const k = this.heroes.length > 1 ? 1.15 : 1;
    f.maxHp = f.hp = Math.round(d.hp * (d.ai === 'boss' ? k * k * k : k * (this.stage.tough ?? 1)));
    // two lords at once are each a little frailer
    if (d.ai === 'boss' && this.stage.waves[this.wi]?.groups.flat().filter((q) => FOES[q.foe].ai === 'boss').length > 1) f.maxHp = f.hp = Math.round(f.hp * 0.72);
    f.trickCool = 60 + this.rand() * 120;
    f.x = s.side === 'R' ? this.cam + VW + 24 : this.cam - 24;
    const [a, b] = this.stage.zone(f.x);
    f.z = Math.max(a, Math.min(b, s.z));
    f.dir = s.side === 'R' ? -1 : 1;
    f.side = (-f.dir) as Dir;
    f.cool = 30 + this.rand() * 50;
    f.slot = this.foes.length;
    this.foes.push(f);
    if (s.ride) {
      const beast: Beast = { x: f.x, z: f.z, dir: f.dir, tone: s.ride, rider: null, anim: 'walk', fi: 0, ft: 0, atk: 0, falls: 0, flee: false, gone: false };
      this.beasts.push(beast);
      this.mount(f, beast);
    }
    if (d.ai === 'boss') {
      if (!this.bosses.length) {
        this.bossT = 0;
        this.cue('bossin');
      }
      this.bosses.push(f);
    }
    return f;
  }

  private stepWaves(): void {
    if (this.goT > 0) this.goT--;
    if (this.boss && !this.cleared) {
      this.bossT++;
      // thieves keep crossing the boss arena so that magic stays in play: pots, pots, food
      if (this.bossT % 1080 === 420) this.addThief(Math.floor(this.bossT / 1080) % 3 === 2, this.rand() < 0.5 ? 1 : -1);
    }
    const th = this.stage.thieves[this.thiefI];
    if (th !== undefined && this.cam >= th) {
      this.addThief(this.thiefI % 2 === 1, this.thiefI % 2 ? -1 : 1);
      this.thiefI++;
    }
    const w = this.stage.waves[this.wi];
    if (!w || this.cleared) return;
    if (!this.waveOn) {
      if (this.cam < w.cam - 0.5) return;
      if (this.stage.arena && ++this.waveT < 0) return; // a breather between rounds
      this.waveOn = true;
      this.waveT = 0;
      this.gi = 0;
      if (this.stage.arena) this.cue('gong');
      if (w.thief) this.addThief(w.thief === 'food', this.rand() < 0.5 ? 1 : -1, 560);
      this.startGroup();
    }
    this.waveT++;
    this.groupT++;
    const hz = this.stage.hazard;
    if (hz && this.tick % hz.every === 0 && !this.bosses.length) {
      const h = this.livingHeroes[Math.floor(this.rand() * this.livingHeroes.length)];
      if (h && h.x > hz.x0 && h.x < hz.x1) {
        this.addStrike(hz.k, h.x + h.vx * 20, h.z, null);
        this.addStrike(hz.k, h.x + (this.rand() < 0.5 ? -1 : 1) * (50 + this.rand() * 70), null, null);
      }
    }
    this.pending = this.pending.filter((p) => {
      if (this.groupT < p.at) return true;
      this.spawn(p.s);
      return false;
    });
    const left = this.foes.filter((f) => !f.done).length;
    const last = this.gi === w.groups.length - 1;
    if (this.pending.length || left > (last ? 0 : 1)) return;
    if (!last) {
      this.gi++;
      this.startGroup();
    } else {
      this.waveOn = false;
      this.wi++;
      if (this.stage.arena) for (const b of this.beasts) if (!b.rider) b.flee = true;
      if (this.stage.arena)
        // the crowd throws rice balls: some health after a round, all of it after a boss
        for (const h of this.livingHeroes) {
          if (h.hp < h.maxHp) this.addFx('heal', h.x, h.z + 1, 40);
          h.hp = this.bosses.length ? h.maxHp : Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.25));
        }
      if (this.bosses.length) this.cue('bossout');
      this.bosses = [];
      if (this.stage.arena) this.waveT = -110;
      else {
        this.goT = 210;
        this.cue('go');
      }
    }
  }

  private startGroup(): void {
    this.groupT = 0;
    const co = this.heroes.length > 1;
    this.pending = this.stage.waves[this.wi].groups[this.gi].filter((s) => co || !s.coop).map((s) => ({ s, at: s.delay ?? 0 }));
  }

  private stepCamera(): void {
    const hs = this.livingHeroes;
    if (!hs.length) return;
    const w = this.stage.waves[this.wi];
    const max = Math.min(this.stage.len - VW, w ? w.cam : Infinity);
    const lead = Math.max(...hs.map((h) => h.x));
    const tail = Math.min(...hs.map((h) => h.x));
    const want = Math.min(max, lead - VW * 0.46, tail - SCREEN_PAD - 2);
    if (want > this.cam) this.cam = Math.min(want, this.cam + 3.6);
  }

  /** Bring everybody back after a continue. */
  revive(): void {
    for (const h of this.heroes) {
      h.lives = 3;
      h.hp = h.maxHp;
      h.pots = Math.max(h.pots, 2);
      this.dropIn(h);
    }
    this.shots = [];
    this.strikes = [];
  }
}

export { SADDLE, beastSprite };
export type { HeroId, FoeId };
