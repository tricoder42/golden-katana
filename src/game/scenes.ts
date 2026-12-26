import { campArt } from '../art/camp.ts';
import { stageArt } from '../art/stages.ts';
import type { StageArt } from '../art/stages.ts';
import { VH, VW, gradient } from '../art/scenery.ts';
import { fighterSprite, prewarm } from '../art/sprites.ts';
import { padFace, padIcon } from '../art/pad.ts';
import type { Icon } from '../art/pad.ts';
import { ANIMS } from '../art/poses.ts';
import { BARS } from '../audio/audio.ts';
import type { Track } from '../audio/audio.ts';
import type { SongId } from '../audio/songs.ts';
import { text, textWidth } from '../gfx/font.ts';
import { P } from '../gfx/palette.ts';
import { Painter } from '../gfx/rig.ts';
import { Surface, dither } from '../gfx/surface.ts';
import type { Pt } from '../gfx/surface.ts';
import { FOES, HEROES } from './defs.ts';
import type { HeroId } from './defs.ts';
import { drawHud } from './hud.ts';
import { ui } from './input.ts';
import type { Ctl, Tap } from './input.ts';
import { drawWorld } from './render.ts';
import { ARENA, STAGES } from './stages.ts';
import type { StageDef } from './stages.ts';
import { EPILOGUE, TRACKS, TRAVEL } from './story.ts';
import { World } from './world.ts';
import type { Fighter } from './world.ts';

/** What the scenes need from the outside; silent stand-ins are used headlessly. */
export interface Host {
  song(id: SongId | null): void;
  cue(name: string): void;
  duck(on: boolean): void;
  /** render music that will be needed soon */
  prep(ids: SongId[]): void;
  /** the song that is sounding, or null while it is silent or not ready */
  track(): Track | null;
  muted(): boolean;
}

/** One playthrough, carried from stage to stage. */
export interface Run {
  ids: HeroId[];
  arena: boolean;
  /** 1 to 10 */
  stage: number;
  carry: { lives: number; pots: number }[] | null;
  kills: number;
  ticks: number;
  continues: number;
}
export const newRun = (ids: HeroId[], arena = false): Run => ({ ids, arena, stage: 1, carry: null, kills: 0, ticks: 0, continues: 0 });

/** Furthest stage reached and best arena round; storage may be blocked. */
export const save = {
  read(k: 'stage' | 'round'): number {
    try {
      return Math.max(k === 'stage' ? 1 : 0, Math.min(k === 'stage' ? 10 : 24, Math.floor(Number(localStorage.getItem('golden-katana.' + k))) || 0));
    } catch {
      return k === 'stage' ? 1 : 0;
    }
  },
  raise(k: 'stage' | 'round', v: number): void {
    try {
      if (v > save.read(k)) localStorage.setItem('golden-katana.' + k, String(v));
    } catch {
      // playing on without a save is fine
    }
  },
};
export interface Scene {
  /** true when both control sets should be read */
  two: boolean;
  update(c: [Ctl, Ctl]): Scene;
  draw(s: Surface): void;
  /** A finger tapped the picture at (x, y): move the selection there and say what to press. */
  tap(x: number, y: number): Tap | null;
}

/** ask('CONTINUE') or, on a phone, 'TAP: CONTINUE'. */
const ask = (what: string): string => `${ui.touch ? 'TAP' : 'ATTACK'}: ${what}`;
const inBox = (x: number, y: number, b: number[]): boolean => x >= b[0] - 4 && y >= b[1] - 4 && x < b[0] + b[2] + 4 && y < b[1] + b[3] + 4;
/** A finger-sized menu button. */
function tapBox(s: Surface, b: number[], label: string, k = 2, sub = ''): void {
  s.rect(b[0], b[1], b[2], b[3], P.ink);
  s.frame(b[0], b[1], b[2], b[3], P.gold1);
  s.frame(b[0] + 2, b[1] + 2, b[2] - 4, b[3] - 4, P.red1);
  const y = b[1] + b[3] / 2 - (7 * k) / 2 - (sub ? 5 : 0);
  text(s, label, b[0] + b[2] / 2, y, P.gold3, { align: 'c', k, c2: P.gold1 });
  if (sub) text(s, sub, b[0] + b[2] / 2, y + 7 * k + 4, P.white, { align: 'c' });
}
const BACK = [6, 5, 46, 22];

const HERO_IDS: HeroId[] = ['samurai', 'ninja', 'priest'];
let camp: StageArt | null = null;
export function loadArt(): void {
  stageArt(1);
  camp ??= campArt();
  HERO_IDS.forEach(prewarm);
}

/** Edge-triggered direction for menus. */
class Nav {
  private px = 0;
  private py = 0;
  read(c: Ctl): { x: number; y: number; ok: boolean } {
    const r = { x: c.x !== this.px ? c.x : 0, y: c.y !== this.py ? c.y : 0, ok: c.atk || c.start };
    this.px = c.x;
    this.py = c.y;
    return r;
  }
}
const either = (c: [Ctl, Ctl]): Ctl => ({
  x: c[0].x || c[1].x, y: c[0].y || c[1].y, atk: c[0].atk || c[1].atk, jmp: c[0].jmp || c[1].jmp, mag: c[0].mag || c[1].mag, start: c[0].start || c[1].start,
});

// ---------------------------------------------------------------- title
function backdrop(s: Surface, t: number): void {
  s.rect(0, 0, VW, 36, P.blue1);
  stageArt(1).back.slice(0, 3).forEach((l) => s.blit(l.s, -(760 + t * 0.35) * l.f, l.f > 0.2 ? 40 : 34));
  gradient(s, [[196, P.blue1], [VH, P.blue0]]);
}
const seal = (s: Surface, x: number, y: number): void => {
  s.rect(x - 1, y - 1, 24, 42, P.ink);
  s.rect(x, y, 22, 40, P.red1);
  s.frame(x + 1, y + 1, 20, 38, P.red3);
  const st = (...p: Pt[]) => s.path(p.map(([a, b]): Pt => [x + a, y + b]), P.white, 2);
  // 金 (gold)
  st([11, 3], [4, 9]); st([11, 3], [18, 9]); st([7, 10], [16, 10]); st([5, 14], [18, 14]); st([11, 10], [11, 19]); st([7, 16], [8, 18]); st([16, 16], [15, 18]); st([4, 20], [19, 20]);
  // 刀 (blade)
  st([5, 25], [18, 25], [17, 35], [14, 34]); st([11, 25], [9, 31], [4, 36]);
};

/** The game's name with the stolen blade, 119 pixels tall. Also used by tools/share.ts. */
export function logo(s: Surface, cx: number, y: number, t: number): void {
  const p = new Painter(s);
  // the stolen blade
  const x0 = cx - 152;
  const y0 = y + 61;
  const top: Pt[] = [];
  const bot: Pt[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    top.push([x0 + 62 + u * 246, y0 - u * u * 13 - 3.5]);
    bot.push([x0 + 62 + u * 246 - (i === 14 ? 12 : 0), y0 - u * u * 13 + 4]);
  }
  p.poly(...top, ...bot.reverse()).fill({ c: P.gold2, s: P.gold1, l: P.gold3 }, { sh: 1 });
  p.poly([x0, y0 - 1], [x0 + 58, y0 - 4], [x0 + 58, y0 + 4], [x0, y0 + 7]).fill({ c: P.white, s: P.gray2, pat: (u, v) => ((u + v) % 9 < 4 && (u - v + 900) % 9 < 4 ? P.red1 : 0) }, { sh: 1 });
  p.cap([x0 + 60, y0 - 10], 2.4, [x0 + 60, y0 + 10], 2.4).fill({ c: P.gold1, s: P.gold0, l: P.gold2 }, { sh: 1 });
  const gx = x0 + 62 + ((t * 3) % 520);
  if (gx < x0 + 300) for (let i = -5; i <= 5; i++) s.px(gx, y0 - ((gx - x0 - 62) / 246) ** 2 * 13 + i, P.white);
  text(s, 'GOLDEN', cx - 14, y, P.gold3, { k: 7, align: 'c', c2: P.gold1 });
  text(s, 'KATANA', cx + 14, y + 70, P.red3, { k: 7, align: 'c', c2: P.red1 });
  seal(s, cx + 152, y - 8);
}

export class Title implements Scene {
  two = false;
  private h: Host;
  private t = 0;
  private i = 0;
  private help = false;
  private nav = new Nav();
  private static items = ['STORY   1 PLAYER', 'STORY   2 PLAYERS', 'ARENA   1 PLAYER', 'ARENA   2 PLAYERS', 'HOW TO PLAY', 'MUSIC PLAYER'];
  // two players need a keyboard or gamepads, so a touch screen offers four choices
  private static boxes: { at: number[]; label: string; sub: string; item: number }[] = [
    { at: [12, 154, 84, 42], label: 'STORY', sub: 'TEN STAGES', item: 0 },
    { at: [104, 154, 84, 42], label: 'ARENA', sub: '24 ROUNDS', item: 2 },
    { at: [196, 154, 84, 42], label: 'HELP', sub: 'HOW TO PLAY', item: 4 },
    { at: [288, 154, 84, 42], label: 'MUSIC', sub: 'ALL SONGS', item: 5 },
  ];
  constructor(h: Host) {
    this.h = h;
    h.duck(false);
    h.song('title');
  }
  update(c: [Ctl, Ctl]): Scene {
    this.t++;
    const n = this.nav.read(either(c));
    if (this.help) {
      if (n.ok || c[0].jmp) {
        this.help = false;
        this.h.cue('ok');
      }
      return this;
    }
    if (n.y) {
      this.i = (this.i + n.y + 6) % 6;
      this.h.cue('move');
    }
    if (n.ok) {
      this.h.cue('ok');
      if (this.i === 4) this.help = true;
      else if (this.i === 5) return new Music(this.h);
      else return new Select(this.h, (this.i & 1) + 1, this.i > 1);
    }
    return this;
  }
  tap(x: number, y: number): Tap | null {
    if (this.help) return 'atk';
    const b = Title.boxes.find((q) => inBox(x, y, q.at));
    if (!b) return null;
    this.i = b.item;
    return 'atk';
  }
  draw(s: Surface): void {
    backdrop(s, this.t);
    if (this.help) return ui.touch ? drawTouchHelp(s) : drawHelp(s);
    logo(s, VW / 2, 26, this.t);
    const best = save.read('round');
    if (best) text(s, `ARENA BEST: ${best}`, 6, VH - 9, P.blue3);
    if (ui.touch) {
      for (const b of Title.boxes) tapBox(s, b.at, b.label, 2, b.sub);
      return;
    }
    s.rect(VW / 2 - 84, 148, 168, 65, P.ink);
    s.frame(VW / 2 - 84, 148, 168, 65, P.gold1);
    Title.items.forEach((m, i) => {
      const y = 152 + i * 10;
      const on = i === this.i;
      text(s, m, VW / 2, y, on ? (this.t & 16 ? P.gold3 : P.gold2) : P.white, { align: 'c' });
      if (on) s.poly([[VW / 2 - 74, y], [VW / 2 - 66, y + 3.5], [VW / 2 - 74, y + 7]], P.red2);
    });
    text(s, 'M: SOUND', VW - 6, VH - 9, P.blue3, { align: 'r' });
  }
}

function drawTouchHelp(s: Surface): void {
  s.wash(P.ink, 0.72);
  text(s, 'HOW TO PLAY', VW / 2, 8, P.gold2, { align: 'c', k: 2 });
  const keys: [Icon, string][] = [['atk', 'ATTACK'], ['jmp', 'JUMP'], ['mag', 'MAGIC'], ['back', 'BACK ATTACK']];
  keys.forEach(([k, name], i) => {
    const f = new Surface(28, 28);
    padFace(f, 14, false);
    padIcon(f, k, 14, 14);
    s.blit(f, 44 + i * 92 - 14, 30);
    text(s, name, 44 + i * 92, 62, P.white, { align: 'c' });
  });
  const tips: [string, string][] = [
    ['MOVE', 'SLIDE YOUR LEFT THUMB'],
    ['RUN', 'PUSH THE STICK ALL THE WAY OUT'],
    ['CHARGE', 'ATTACK WHILE RUNNING'],
    ['THROW', 'HIT TWICE, THEN HOLD A SIDE + ATTACK'],
    ['DEATH FROM ABOVE', 'RUN, JUMP, ATTACK'],
    ['RIDE A KOMAINU', 'STAND BESIDE IT, ATTACK OR JUMP'],
    ['MAGIC POTS', 'HIT THE THIEF. MORE POTS, BIGGER SPELL'],
    ['TWO PLAYERS', 'CONNECT A KEYBOARD OR GAMEPADS'],
  ];
  tips.forEach(([a, b], i) => {
    text(s, a, 20, 82 + i * 14, P.red3);
    text(s, b, 128, 82 + i * 14, P.white);
  });
  text(s, 'TAP: BACK', VW / 2, 201, P.gold2, { align: 'c' });
}

function drawHelp(s: Surface): void {
  s.wash(P.ink, 0.72);
  text(s, 'HOW TO PLAY', VW / 2, 10, P.gold2, { align: 'c', k: 2 });
  const row = (y: number, a: string, b: string, c: string, d: string, col: number = P.white) => {
    text(s, a, 20, y, P.gold2);
    text(s, b, 108, y, col);
    text(s, c, 208, y, col);
    text(s, d, 300, y, col);
  };
  row(32, '', '1 PLAYER', '2P - LEFT', '2P - RIGHT', P.blue3);
  row(44, 'MOVE', 'ARROWS / WASD', 'WASD', 'ARROWS');
  row(55, 'ATTACK', 'Z  OR  J', 'F', 'J');
  row(66, 'JUMP', 'X  OR  K', 'G', 'K');
  row(77, 'MAGIC', 'C  OR  L', 'H', 'L');
  const tips: [string, string][] = [
    ['RUN', 'TAP LEFT OR RIGHT TWICE'],
    ['CHARGE', 'ATTACK WHILE RUNNING'],
    ['BACK ATTACK', 'ATTACK + JUMP TOGETHER'],
    ['THROW', 'HIT TWICE, THEN HOLD A SIDE + ATTACK'],
    ['DEATH FROM ABOVE', 'RUN, JUMP, ATTACK'],
    ['RIDE A KOMAINU', 'STAND BESIDE IT, ATTACK OR JUMP'],
    ['MAGIC POTS', 'HIT THE THIEF. MORE POTS, BIGGER SPELL'],
  ];
  tips.forEach(([a, b], i) => {
    text(s, a, 20, 98 + i * 12, P.red3);
    text(s, b, 128, 98 + i * 12, P.white);
  });
  text(s, 'GAMEPADS WORK TOO.  ENTER: PAUSE / BACK', VW / 2, 200, P.gray3, { align: 'c' });
}

// ---------------------------------------------------------------- music player
const ROWS = 6;
const COLS = 3;
const cell = (i: number): number[] => [6 + Math.floor(i / ROWS) * 125, 30 + (i % ROWS) * 19, 122, 17];
const clock = (sec: number): string => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

export class Music implements Scene {
  two = false;
  private h: Host;
  private t = 0;
  // the title theme is already playing when the player opens
  private i = 0;
  private on: number | null = 0;
  private nav = new Nav();
  constructor(h: Host) {
    this.h = h;
    h.song(TRACKS[0][0]);
  }
  update(c: [Ctl, Ctl]): Scene {
    this.t++;
    const e = either(c);
    const n = this.nav.read(e);
    if (this.on !== null && this.h.track()?.done) this.set(null);
    if (e.jmp) {
      this.h.cue('ok');
      return new Title(this.h);
    }
    if (n.x || n.y) {
      this.i = (this.i + n.y + n.x * ROWS + TRACKS.length) % TRACKS.length;
      this.h.cue('move');
    }
    if (n.ok && this.t > 10) this.set(this.on === this.i ? null : this.i);
    return this;
  }
  private set(i: number | null): void {
    this.on = i;
    this.h.song(i === null ? null : TRACKS[i][0]);
  }
  tap(x: number, y: number): Tap | null {
    if (inBox(x, y, BACK)) return 'jmp';
    // cells touch each other here, so a finger between two rows still counts
    const row = Math.floor((y - 29) / 19);
    const col = Math.floor((x - 5) / 125);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null;
    this.i = col * ROWS + row;
    return 'atk';
  }
  draw(s: Surface): void {
    backdrop(s, this.t);
    s.wash(P.ink, 0.6);
    if (ui.touch) tapBox(s, BACK, 'BACK', 1);
    text(s, 'MUSIC PLAYER', VW / 2, 9, P.gold2, { align: 'c', k: 2, c2: P.gold1 });
    TRACKS.forEach(([, name], i) => {
      const [x, y, w, h] = cell(i);
      const cur = i === this.i && !ui.touch;
      const on = i === this.on;
      s.rect(x, y, w, h, on ? P.red0 : P.ink);
      s.frame(x, y, w, h, cur ? (this.t & 16 ? P.gold3 : P.gold2) : on ? P.red2 : P.gray0);
      text(s, name, x + 5, y + 5, on ? P.gold3 : cur ? P.gold2 : P.white);
    });

    const k = this.h.track();
    const [, name, from] = TRACKS[this.on ?? this.i];
    s.rect(6, 147, 372, 52, P.ink);
    s.frame(6, 147, 372, 52, P.gold1);
    text(s, name, 14, 153, this.on === null ? P.gray2 : P.gold3, { k: 2, c2: this.on === null ? P.gray1 : P.gold1 });
    text(s, from, 14, 172, P.blue3);
    const state = this.on === null ? 'STOPPED' : this.h.muted() ? 'SOUND IS OFF' : k ? '' : 'TUNING UP...';
    if (state) text(s, state, 262, 172, P.red3, { align: 'r' });
    const live = this.on === null ? null : k;
    s.rect(14, 187, 190, 4, P.gray0);
    if (live) {
      s.rect(14, 187, Math.round((190 * live.at) / live.len), 4, P.gold2);
      text(s, `${clock(live.at)} / ${clock(live.len)}`, 262, 185, P.white, { align: 'r' });
    }
    // sixteen columns of lamps
    for (let b = 0; b < BARS; b++) {
      const lit = Math.round((live?.bars[b] ?? 0) * 10);
      for (let q = 0; q < 10; q++) s.rect(276 + b * 6, 190 - q * 4, 5, 3, q >= lit ? P.night : q > 7 ? P.red2 : q > 5 ? P.gold2 : P.moss);
    }
    text(s, ui.touch ? 'TAP A SONG TO PLAY IT, TAP AGAIN TO STOP' : 'ARROWS: CHOOSE    ATTACK: PLAY / STOP    JUMP: BACK    M: SOUND', VW / 2, 204, P.gray3, { align: 'c' });
  }
}

// ---------------------------------------------------------------- character select
export class Select implements Scene {
  two: boolean;
  private h: Host;
  private n: number;
  private t = 0;
  private cur: number[];
  private done: boolean[];
  private go = 0;
  private nav = [new Nav(), new Nav()];
  private arena: boolean;
  constructor(h: Host, n: number, arena = false) {
    this.h = h;
    this.n = n;
    this.arena = arena;
    this.two = n === 2;
    this.cur = n === 2 ? [0, 1] : [0];
    this.done = this.cur.map(() => false);
    h.song('select');
  }
  update(c: [Ctl, Ctl]): Scene {
    this.t++;
    if (this.go > 0) {
      if (--this.go > 0) return this;
      const run = newRun(this.cur.map((i) => HERO_IDS[i]), this.arena);
      if (this.arena) return new Travel(this.h, run);
      run.stage = save.read('stage');
      return run.stage > 1 ? new Travel(this.h, run, true) : new Prologue(this.h, run);
    }
    for (let i = 0; i < this.n; i++) {
      const v = this.nav[i].read(c[i]);
      if (this.done[i]) continue;
      if (v.x) {
        do this.cur[i] = (this.cur[i] + v.x + 3) % 3;
        while (this.n === 2 && this.done[1 - i] && this.cur[1 - i] === this.cur[i]);
        this.h.cue('move');
      }
      if (c[i].jmp) return new Title(this.h);
      if (v.ok && this.t > 10 && !(this.n === 2 && this.done[1 - i] && this.cur[1 - i] === this.cur[i])) {
        this.done[i] = true;
        this.h.cue('ok');
        if (this.n === 2 && !this.done[1 - i] && this.cur[1 - i] === this.cur[i]) this.cur[1 - i] = (this.cur[i] + 1) % 3;
        if (this.done.every(Boolean)) this.go = 70;
      }
    }
    return this;
  }
  tap(x: number, y: number): Tap | null {
    if (inBox(x, y, BACK)) return 'jmp';
    const i = Math.floor((x - 6) / 124);
    if (y < 32 || i < 0 || i > 2 || this.done[0]) return null;
    if (this.cur[0] === i) return 'atk';
    if (this.n === 2 && this.done[1] && this.cur[1] === i) return null;
    this.cur[0] = i;
    this.h.cue('move');
    return null;
  }
  draw(s: Surface): void {
    gradient(s, [[0, P.ink], [110, P.red0], [VH, P.ink]]);
    if (ui.touch) tapBox(s, BACK, 'BACK', 1);
    text(s, 'CHOOSE YOUR WARRIOR', VW / 2, 9, P.gold2, { align: 'c', k: 2, c2: P.gold1 });
    HERO_IDS.forEach((id, i) => {
      const d = HEROES[id];
      const x = 10 + i * 124;
      const who = this.cur.flatMap((c, k) => (c === i ? [k] : []));
      const on = who.length > 0;
      const picked = who.some((k) => this.done[k]);
      s.rect(x, 32, 116, 162, P.ink);
      gradientBox(s, x + 2, 34, 112, 92, on ? P.blue1 : P.gray0, on ? P.gold1 : P.ink2);
      s.rect(x + 2, 126, 112, 66, on ? P.blue0 : P.ink2);
      const a = picked ? 'win' : on ? 'idle' : 'idle';
      const fr = ANIMS[id][a];
      s.ellipse(x + 56, 118, 24, 5, P.ink);
      s.sprite(fighterSprite(id, a, on ? Math.floor(this.t / 14) % fr.f.length : 0), x + 54, 118, on ? undefined : { tint: P.ink, tintAmt: 0.5 });
      text(s, d.name, x + 58, 131, on ? P.white : P.gray2, { align: 'c' });
      text(s, d.title, x + 58, 142, on ? P.gold2 : P.gray1, { align: 'c' });
      ['FIGHT', 'MAGIC'].forEach((l, k) => {
        text(s, l, x + 14, 156 + k * 12, on ? P.blue3 : P.gray1);
        for (let q = 0; q < 3; q++) star(s, x + 66 + q * 14, 159 + k * 12, q < d.stars[k] ? (on ? P.gold2 : P.gray2) : P.gray0);
      });
      text(s, ['WATER', 'FIRE', 'THUNDER'][i], x + 58, 181, [P.blue3, P.red3, P.gold3][i], { align: 'c' });
      s.frame(x, 32, 116, 162, on ? (picked || this.t & 8 ? P.gold2 : P.gold1) : P.gray0);
      who.forEach((k) => text(s, this.n === 2 ? `${k + 1}P` : picked ? 'READY' : '1P', x + (who.length > 1 ? 34 + k * 46 : 58), 38, k ? P.red3 : P.gold3, { align: 'c' }));
    });
    text(s, ui.touch ? 'TAP A WARRIOR, THEN TAP AGAIN TO ACCEPT' : this.two ? '1P: A / D, THEN F      2P: ARROWS, THEN J      BACK: G / K' : 'LEFT / RIGHT: CHOOSE    ATTACK: ACCEPT    JUMP: BACK', VW / 2, 202, P.gray3, { align: 'c' });
  }
}
function gradientBox(s: Surface, x: number, y: number, w: number, h: number, a: number, b: number): void {
  const t = new Surface(w, h);
  gradient(t, [[0, a], [h, b]]);
  s.blit(t, x, y);
}
function star(s: Surface, x: number, y: number, c: number): void {
  const p: Pt[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 2.2 : 5.4;
    p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  s.poly(p, c);
}

// ---------------------------------------------------------------- prologue
const STORY = [
  'THE GOLDEN KATANA KEPT THE PEACE',
  'OF THE EASTERN PROVINCES',
  'FOR TWO HUNDRED YEARS.',
  '',
  'NOW LORD KUROGANE HAS STOLEN IT,',
  'AND HIS ARMY OF MEN AND ONI',
  'BURNS THE TOKAIDO ROAD.',
  '',
  'THREE HAVE SWORN TO TAKE IT BACK.',
];
export class Prologue implements Scene {
  two: boolean;
  private h: Host;
  private run: Run;
  private t = 0;
  constructor(h: Host, run: Run) {
    this.h = h;
    this.run = run;
    this.two = run.ids.length === 2;
  }
  update(c: [Ctl, Ctl]): Scene {
    this.t++;
    const e = either(c);
    if ((this.t > 12 && (e.atk || e.start)) || this.t > 640) return new Travel(this.h, this.run);
    return this;
  }
  tap(): Tap {
    return 'atk';
  }
  draw(s: Surface): void {
    s.clear(P.ink);
    let n = Math.floor(this.t / 1.8);
    STORY.forEach((l, i) => {
      if (n > 0) text(s, l.slice(0, n), VW / 2 - textWidth(l) / 2, 38 + i * 14, i > 7 ? P.gold2 : P.white, { edge: 0 });
      n -= l.length;
    });
    if (this.t > 60 && this.t & 32) text(s, ask('CONTINUE'), VW / 2, 198, P.gray2, { align: 'c', edge: 0 });
  }
}

// ---------------------------------------------------------------- the road between stages
const ROAD: Pt[] = [[36, 150], [74, 128], [104, 156], [140, 122], [172, 92], [206, 128], [240, 152], [276, 126], [306, 96], [342, 72]];
let map: Surface | null = null;
function roadMap(): Surface {
  if (map) return map;
  const s = (map = new Surface(VW, VH));
  gradient(s, [[0, P.paper3], [30, P.paper], [170, P.paper], [VH, P.paper3]]);
  const p = new Painter(s);
  // sea in the south, hills in the north
  s.poly([[0, 176], [40, 170], [80, 176], [96, 166], [118, 170], [150, 178], [230, 174], [300, 182], [VW, 168], [VW, 186], [0, 186]], P.blue3);
  for (let i = 0; i < 40; i++) s.rect((i * 97) % VW, 176 + ((i * 5) % 9), 8, 1, P.foam);
  const hill = (x: number, y: number, h: number, c: number, sh: number, cap: number | null) => {
    p.poly([x - h, y], [x - h * 0.2, y - h], [x + h * 0.2, y - h], [x + h, y]).fill({ c, s: sh }, { sh: 2 });
    if (cap) p.poly([x - h * 0.42, y - h * 0.72], [x - h * 0.2, y - h], [x + h * 0.2, y - h], [x + h * 0.42, y - h * 0.72], [x + h * 0.14, y - h * 0.62], [x - h * 0.1, y - h * 0.74]).fill({ c: cap, s: P.blue4 }, { sh: 1 });
  };
  hill(196, 92, 44, P.blue2, P.blue1, P.white);
  hill(140, 98, 24, P.red2, P.red1, null);
  hill(166, 80, 22, P.blue3, P.blue2, P.white);
  hill(276, 112, 26, P.gray0, P.ink2, P.red2);
  for (let i = 0; i < 9; i++) p.cap([58 + (i % 5) * 8, 116 - (i >> 2) * 5], 1, [58 + (i % 5) * 8, 96 - (i >> 2) * 5], 1).fill({ c: P.moss, s: P.pine2 }, { sh: 0 });
  for (let i = 0; i < 5; i++) p.poly([190 + i * 9, 124], [190 + i * 9, 116], [194 + i * 9, 111], [198 + i * 9, 116], [198 + i * 9, 124]).fill({ c: P.brown3, s: P.brown2 }, { sh: 0 });
  for (let i = 0; i < 4; i++) p.poly([232 + i * 7, 144], [232 + i * 7, 135], [236 + i * 7, 135], [236 + i * 7, 144]).fill({ c: P.gray2, s: P.gray1 }, { sh: 0 });
  p.poly([92, 176], [118, 176], [113, 184], [97, 184]).fill({ c: P.ink2, s: P.ink }, { sh: 0 });
  p.poly([98, 173], [113, 173], [111, 158], [99, 158]).fill({ c: P.gray0, s: P.ink2 }, { sh: 0 });
  for (let i = 0; i < 3; i++) p.poly([326 + i * 4, 60 - i * 12], [358 - i * 4, 60 - i * 12], [353 - i * 4, 50 - i * 12], [331 + i * 4, 50 - i * 12]).fill({ c: P.gold1, s: P.gold0, l: P.gold2 }, { sh: 0 });
  s.frame(3, 3, VW - 6, VH - 6, P.red1);
  s.frame(5, 5, VW - 10, VH - 10, P.gold1);
  return map;
}

export class Travel implements Scene {
  two: boolean;
  private h: Host;
  private run: Run;
  private choose: boolean;
  private t = 0;
  private nav = new Nav();
  private ready = false;
  private warm: (() => void)[] = [];
  constructor(h: Host, run: Run, choose = false) {
    this.h = h;
    this.run = run;
    this.choose = choose;
    this.two = run.ids.length === 2;
    h.song(null);
    if (choose) h.song('select');
  }
  get def(): StageDef {
    return this.run.arena ? ARENA : STAGES[this.run.stage - 1];
  }
  /** Paint the stage and its cast behind the map, a little per tick. */
  private load(): void {
    const d = this.def;
    this.h.prep([d.song, d.no === 10 ? 'king' : 'boss']);
    stageArt(d.no);
    const foes = new Set(d.waves.slice(0, d.arena ? 4 : 99).flatMap((w) => w.groups.flat().map((q) => q.foe)));
    this.warm = [...foes].map((f) => () => prewarm(f));
    this.ready = true;
  }
  update(c: [Ctl, Ctl]): Scene {
    this.t++;
    const e = either(c);
    if (this.choose) {
      const n = this.nav.read(e);
      const max = save.read('stage');
      const to = Math.max(1, Math.min(max, this.run.stage + n.x + n.y * 5));
      if (to !== this.run.stage) {
        this.run.stage = to;
        this.h.cue('move');
      }
      if (e.jmp) return new Title(this.h);
      if (n.ok && this.t > 10) {
        this.h.cue('ok');
        this.choose = false;
        this.t = 1;
      }
      return this;
    }
    if (this.t === 3) this.load();
    else if (this.warm.length) this.warm.pop()!();
    if (this.ready && ((this.t > 30 && (e.atk || e.start)) || this.t > 330)) return new Play(this.h, this.run);
    return this;
  }
  tap(x: number, y: number): Tap | null {
    if (!this.choose) return 'atk';
    if (inBox(x, y, [6, 14, 58, 26])) return 'jmp';
    if (y > 180) return 'atk';
    const far = ROAD.map(([a, b]) => Math.hypot(a - x, b - y));
    const i = far.indexOf(Math.min(...far)) + 1;
    if (far[i - 1] > 26 || i > save.read('stage')) return null;
    if (i === this.run.stage) return 'atk';
    this.run.stage = i;
    this.h.cue('move');
    return null;
  }
  draw(s: Surface): void {
    const d = this.def;
    if (this.run.arena) {
      gradient(s, [[0, P.ink], [110, P.red0], [VH, P.ink]]);
      text(s, 'THE ARENA', VW / 2, 50, P.gold3, { align: 'c', k: 4, c2: P.gold1 });
      text(s, 'TWENTY-FOUR ROUNDS. NO ROAD OUT BUT THROUGH.', VW / 2, 104, P.white, { align: 'c' });
      text(s, 'THE CROWD FEEDS THOSE WHO KEEP STANDING.', VW / 2, 118, P.white, { align: 'c' });
    } else {
      s.blit(roadMap(), 0, 0);
      const cur = this.run.stage - 1;
      for (let i = 1; i < 10; i++) {
        const [a, b] = [ROAD[i - 1], ROAD[i]];
        for (let k = 0.18; k < 0.86; k += 0.16) s.rect(a[0] + (b[0] - a[0]) * k - 1, a[1] + (b[1] - a[1]) * k - 1, 3, 2, i <= cur ? P.red1 : P.brown3);
      }
      ROAD.forEach(([x, y], i) => {
        s.ellipse(x, y, 7, 6, P.ink);
        s.ellipse(x, y, 5.6, 4.6, i < cur ? P.red1 : i === cur ? P.gold2 : P.paper2);
        if (i === cur) s.ring(x, y, 9 + ((this.t >> 3) % 4), P.red2, 1);
        text(s, String(i + 1), x + (i === 9 ? 0 : 0.5), y - 3, i < cur ? P.white : P.ink, { align: 'c', edge: 0 });
      });
      s.rect(0, 10, VW, 34, P.ink);
      text(s, d.name, VW / 2, 15, P.gold3, { align: 'c', k: 2, c2: P.gold1, edge: 0 });
      text(s, d.sub, VW / 2, 33, P.gray3, { align: 'c', edge: 0 });
      s.rect(0, 186, VW, 26, P.ink);
      if (this.choose && ui.touch) tapBox(s, [6, 14, 58, 26], 'BACK', 1);
      if (this.choose) text(s, ui.touch ? 'TAP A STAGE, THEN TAP HERE TO GO' : 'LEFT / RIGHT: STAGE    ATTACK: GO    JUMP: BACK', VW / 2, 195, P.gold2, { align: 'c', edge: 0 });
      else {
        let n = Math.floor(this.t / 1.4);
        TRAVEL[cur].forEach((l, i) => {
          if (n > 0) text(s, l.slice(0, n), VW / 2 - textWidth(l) / 2, 190 + i * 11, P.white, { edge: 0 });
          n -= l.length;
        });
      }
      return;
    }
    if (this.t > 40 && this.t & 32) text(s, ask('ENTER'), VW / 2, 196, P.gray2, { align: 'c' });
  }
}

// ---------------------------------------------------------------- the stage
export class Play implements Scene {
  two: boolean;
  w: World;
  private h: Host;
  run: Run;
  private art: StageArt;
  private paused = false;
  private pi = 0;
  private nav = new Nav();
  private cont = 0; // continue countdown, ticks
  private credits: number;
  continues = 0;
  constructor(h: Host, run: Run) {
    this.h = h;
    this.run = run;
    this.two = run.ids.length === 2;
    const def = run.arena ? ARENA : STAGES[run.stage - 1];
    this.credits = run.arena ? 5 : 3;
    this.art = stageArt(def.no);
    this.w = new World(def, run.ids, (Date.now() & 0xffff) + 1);
    this.w.heroes.forEach((f, i) => {
      const o = run.carry?.[i];
      if (!o) return;
      f.lives = Math.max(2, o.lives);
      f.pots = Math.max(1, o.pots);
    });
    h.song(def.song);
  }
  private get bossSong(): SongId {
    return this.w.stage.waves[Math.min(this.w.wi, this.w.stage.waves.length - 1)].song ?? 'boss';
  }
  pause(): void {
    if (!this.paused && !this.cont) {
      this.paused = true;
      this.h.cue('pause');
      this.h.duck(true);
    }
  }
  /** true while the fight is on and the touch controls are needed */
  get live(): boolean {
    return !this.paused && !this.cont;
  }
  private static choices = [[76, 104, 108, 38], [200, 104, 108, 38]];
  tap(x: number, y: number): Tap | null {
    if (this.cont) return this.credits ? 'atk' : 'start';
    if (!this.paused) return null;
    const i = Play.choices.findIndex((b) => inBox(x, y, b));
    if (i < 0) return null;
    this.pi = i;
    return 'atk';
  }
  update(c: [Ctl, Ctl]): Scene {
    const e = either(c);
    if (this.paused) {
      const n = this.nav.read(e);
      if (n.y) {
        this.pi = 1 - this.pi;
        this.h.cue('move');
      }
      if (n.ok) {
        this.h.duck(false);
        this.paused = false;
        this.h.cue('ok');
        if (this.pi) return new Title(this.h);
      }
      return this;
    }
    if (this.cont > 0) {
      this.cont--;
      if (e.start || (e.atk && this.cont < 560)) {
        if (this.credits > 0) {
          this.credits--;
          this.continues++;
          this.cont = 0;
          this.w.revive();
          this.h.song(this.w.bosses.length ? this.bossSong : this.w.stage.song);
          return this;
        }
        if (this.cont < 480) this.cont = 0; // no credits left: do not keep them waiting
      } else if (e.jmp) this.cont = Math.max(1, this.cont - 60);
      if (this.cont === 0) return this.run.arena ? new Results(this.h, this, this.w.heroes) : new Title(this.h);
      return this;
    }
    if (e.start) {
      this.pause();
      return this;
    }
    this.w.step(c.slice(0, this.run.ids.length));
    for (const q of this.w.cues) {
      this.h.cue(q);
      if (q === 'bossin') this.h.song(this.bossSong);
      if (q === 'bossdie' && this.w.bosses.every((b) => b.hp <= 0)) this.h.song(null);
      if (q === 'bossout') this.h.song(this.w.stage.song);
    }
    this.w.cues.length = 0;
    if (this.run.arena) save.raise('round', this.w.wi + (this.w.cleared ? 1 : 0));
    if (this.w.clearT === 1) {
      this.finish();
      this.h.prep(this.run.stage % 2 && !this.run.arena ? ['clear', 'camp'] : ['clear', 'select']);
    }
    if (this.w.clearT === 100) this.h.song('clear');
    if (this.w.clearT > 420) return !this.run.arena && this.run.stage % 2 ? new Camp(this.h, this) : new Results(this.h, this, this.w.heroes);
    if (this.w.over) {
      this.cont = 600;
      this.h.song('over');
    }
    return this;
  }
  private finish(): void {
    if (!this.run.arena) save.raise('stage', Math.min(10, this.run.stage + 1));
    this.run.kills += this.w.heroes.reduce((n, h) => n + h.stats.kills, 0);
    this.run.ticks += this.w.tick;
    this.run.continues += this.continues;
  }
  get heroIds(): HeroId[] {
    return this.run.ids;
  }
  private drawRound(s: Surface): void {
    const w = this.w;
    const n = Math.min(w.wi + 1, w.stage.waves.length);
    if (w.cleared) return;
    text(s, `ROUND ${n}`, VW / 2, this.two ? 6 : 5, P.gold2, { align: 'c' });
    const rest = w.waveT < 0 && !w.waveOn;
    if (!rest || w.waveT < -160) return;
    const last = n === w.stage.waves.length;
    const lord = w.stage.waves[n - 1].groups.flat().filter((q) => FOES[q.foe].ai === 'boss');
    s.rect(0, 74, VW, 44, P.ink);
    s.rect(0, 75, VW, 1, P.gold1);
    s.rect(0, 116, VW, 1, P.gold1);
    text(s, last ? 'FINAL ROUND' : `ROUND ${n}`, VW / 2, lord.length ? 80 : 86, last ? P.red3 : P.gold3, { align: 'c', k: 3, c2: last ? P.red1 : P.gold1, edge: 0 });
    if (lord.length) text(s, lord.map((q) => FOES[q.foe].name).join('  +  '), VW / 2, 105, P.white, { align: 'c', edge: 0 });
  }
  draw(s: Surface): void {
    drawWorld(s, this.w, this.art);
    drawHud(s, this.w);
    const t = this.w.tick;
    const d = this.w.stage;
    if (d.arena) this.drawRound(s);
    else if (t < 150) {
      const k = Math.min(1, t / 14) * Math.min(1, (150 - t) / 14);
      const hh = Math.round(24 * k);
      s.rect(0, 96 - hh, VW, hh * 2, P.ink);
      if (k === 1) {
        s.rect(0, 73, VW, 1, P.gold1);
        s.rect(0, 118, VW, 1, P.gold1);
        text(s, `STAGE ${d.no}`, VW / 2, 78, P.red3, { align: 'c', edge: 0 });
        text(s, d.name, VW / 2, 90, P.gold3, { align: 'c', k: 2, c2: P.gold1, edge: 0 });
        text(s, d.sub, VW / 2, 108, P.gray3, { align: 'c', edge: 0 });
      }
    }
    if (this.w.clearT > 110) text(s, this.run.arena ? 'CHAMPION OF THE ARENA' : 'STAGE CLEAR', VW / 2, 70, P.gold3, { align: 'c', k: this.run.arena ? 3 : 4, c2: P.gold1 });
    if (this.cont > 0) {
      s.wash(P.ink, 0.6);
      text(s, this.credits ? 'CONTINUE?' : 'GAME OVER', VW / 2, 60, P.red3, { align: 'c', k: 3, c2: P.red1 });
      if (this.credits) {
        text(s, String(Math.floor(this.cont / 60)), VW / 2, 96, P.gold2, { align: 'c', k: 5, c2: P.gold1 });
        text(s, `CREDITS ${this.credits}   -   ${ask('CONTINUE')}`, VW / 2, 146, P.white, { align: 'c' });
      }
    }
    if (this.paused) {
      s.wash(P.ink, 0.55);
      text(s, 'PAUSED', VW / 2, 70, P.gold3, { align: 'c', k: 3, c2: P.gold1 });
      if (ui.touch) ['RESUME', 'QUIT'].forEach((m, i) => tapBox(s, Play.choices[i], m));
      else ['RESUME', 'QUIT TO TITLE'].forEach((m, i) => text(s, m, VW / 2, 110 + i * 14, i === this.pi ? P.gold2 : P.gray2, { align: 'c' }));
    }
  }
}

// ---------------------------------------------------------------- bonus camp
const CAMP: StageDef = { no: 0, name: 'NIGHT CAMP', sub: '', len: VW, waves: [], thieves: [], zone: () => [142, 206], water: () => false, song: 'camp' };
const CAMP_TIME = 60 * 22;

export class Camp implements Scene {
  two: boolean;
  w: World;
  private h: Host;
  private from: Play;
  private t = 0;
  private sent = 0;
  constructor(h: Host, from: Play) {
    this.h = h;
    this.from = from;
    this.two = from.two;
    this.w = new World(CAMP, from.heroIds, 7);
    this.w.camp = true;
    this.w.heroes.forEach((n, i) => {
      const o = from.w.heroes[i];
      n.hp = Math.max(o.hp, 1);
      n.lives = o.lives;
      n.pots = o.pots;
      n.stats = o.stats;
      n.x = 120 + i * 60;
      if (o.st === 'out') {
        n.hp = n.maxHp;
        n.lives = 1;
      }
    });
    h.song('camp');
  }
  update(c: [Ctl, Ctl]): Scene {
    this.t++;
    if (this.t % 190 === 20 && this.t < CAMP_TIME - 240) this.w.addThief(this.sent++ % 3 === 1, this.sent % 2 ? 1 : -1, 330);
    // spells are saved for the road
    this.w.step(c.slice(0, this.w.heroes.length).map((k) => ({ ...k, mag: false })));
    this.w.cues.forEach((q) => this.h.cue(q));
    this.w.cues.length = 0;
    if (this.t > CAMP_TIME || (this.t > 60 && either(c).start)) return new Results(this.h, this.from, this.w.heroes);
    return this;
  }
  tap(): null {
    return null;
  }
  draw(s: Surface): void {
    drawWorld(s, this.w, camp!);
    drawHud(s, this.w);
    text(s, String(Math.ceil((CAMP_TIME - this.t) / 60)), VW / 2, 6, P.gold2, { align: 'c', k: 2 });
    if (this.t < 200) text(s, 'THIEVES IN THE CAMP!', VW / 2, 62, P.gold3, { align: 'c', k: 2, c2: P.gold1 });
  }
}

// ---------------------------------------------------------------- results
export function rank(h: Fighter, continues: number): { score: number; letter: string } {
  const st = h.stats;
  const score = Math.max(0, Math.min(100, Math.round(100 - st.deaths * 14 - continues * 20 - st.taken / 14 + st.kills * 0.6 + st.thrown)));
  return { score, letter: score >= 92 ? 'S' : score >= 78 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : 'D' };
}
export class Results implements Scene {
  two = false;
  private h: Host;
  private from: Play;
  private hs: Fighter[];
  private t = 0;
  constructor(h: Host, from: Play, hs: Fighter[]) {
    this.h = h;
    this.from = from;
    this.hs = hs;
    from.run.carry = hs.map((f) => ({ lives: f.lives, pots: f.pots }));
    h.song('select');
  }
  update(c: [Ctl, Ctl]): Scene {
    this.t++;
    const e = either(c);
    if (this.t <= 90 || !(e.atk || e.start)) return this;
    const run = this.from.run;
    if (run.arena) return new Title(this.h);
    if (run.stage === 10) return new Ending(this.h, run);
    run.stage++;
    return new Travel(this.h, run);
  }
  tap(): Tap {
    return 'atk';
  }
  draw(s: Surface): void {
    gradient(s, [[0, P.ink], [120, P.blue0], [VH, P.ink]]);
    text(s, 'YOUR STRENGTH', VW / 2, 12, P.gold2, { align: 'c', k: 2, c2: P.gold1 });
    this.hs.forEach((h, i) => {
      const cx = this.hs.length === 1 ? VW / 2 : 100 + i * 184;
      const st = h.stats;
      const secs = Math.floor(this.from.w.tick / 60);
      s.sprite(fighterSprite(h.def.id, 'win', (this.t >> 4) & 1), cx - 58, 116);
      const rows: [string, string][] = [
        ['FOES', String(st.kills)], ['THROWN', String(st.thrown)], ['DAMAGE', String(st.taken)], ['SPELLS', String(st.spells)], ['FALLS', String(st.deaths)],
        ['TIME', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
      ];
      rows.forEach(([a, b], k) => {
        if (this.t < 14 + k * 10) return;
        text(s, a, cx - 22, 44 + k * 13, P.blue3);
        text(s, b, cx + 66, 44 + k * 13, P.white, { align: 'r' });
      });
      if (this.t > 84) {
        const r = rank(h, this.from.continues);
        text(s, h.hero!.name, cx - 56, 136, P.white, { align: 'c' });
        text(s, r.letter, cx + 24, 128, P.gold3, { align: 'c', k: 5, c2: P.gold1 });
      }
    });
    if (this.t > 90) {
      const run = this.from.run;
      const w = this.from.w;
      const line = run.arena
        ? w.cleared ? 'ALL TWENTY-FOUR ROUNDS. EVEN THE DEAD APPLAUD.' : `YOU FELL IN ROUND ${w.wi + 1} OF ${w.stage.waves.length}. BEST: ${Math.max(save.read('round'), w.wi)} WON.`
        : run.stage === 10 ? 'THE GOLDEN KATANA IS YOURS.' : `NEXT: ${STAGES[run.stage].name}`;
      text(s, line, VW / 2, 182, P.red3, { align: 'c' });
      if (this.t & 32) text(s, ask(run.arena ? 'TITLE' : 'CONTINUE'), VW / 2, 199, P.gray3, { align: 'c' });
    }
  }
}

// ---------------------------------------------------------------- the end
export class Ending implements Scene {
  two = false;
  private h: Host;
  private run: Run;
  private t = 0;
  constructor(h: Host, run: Run) {
    this.h = h;
    this.run = run;
    h.song('ending');
  }
  update(c: [Ctl, Ctl]): Scene {
    this.t++;
    const e = either(c);
    return this.t > 240 && (e.atk || e.start) ? new Title(this.h) : this;
  }
  tap(): Tap {
    return 'atk';
  }
  draw(s: Surface): void {
    const t = this.t;
    // the coast road at dawn, walked home
    gradient(s, [[0, P.blue1], [60, P.red3], [100, P.gold3], [VH, P.gold2]]);
    const a = stageArt(1);
    const cam = Math.min(700, t * 0.4);
    for (const l of a.back) s.blit(l.s, -cam * l.f, 0);
    a.live(s, cam, t);
    this.run.ids.forEach((id, i) => {
      const n = ANIMS[id].walk.f.length;
      const x = Math.min(200, -30 + t * 0.55) - i * 44;
      s.ellipse(x, 176 + i * 8, 13, 3, P.ink);
      const still = cam >= 700;
      s.sprite(fighterSprite(id, still ? 'win' : 'walk', still ? (t >> 4) & 1 : Math.floor(t / 9) % n), x, 176 + i * 8);
    });
    for (const l of a.front) s.blit(l.s, -cam * l.f, 0);
    s.rect(0, 0, VW, 24, P.ink);
    s.rect(0, VH - 14, VW, 14, P.ink);
    s.poly([[0, 24], [VW, 24], [VW, 112], [0, 112]], (x, y) => (dither(x, y, 0.72) ? P.night : 0));
    if (t < 1100) {
      // one line after another over the sky
      EPILOGUE.forEach((l, i) => {
        const y = 150 - (t - 60) * 0.32 + i * 13;
        if (y > 28 && y < 102) text(s, l, VW / 2, y, P.white, { align: 'c' });
      });
    } else {
      text(s, 'THE END', VW / 2, 46, P.gold3, { align: 'c', k: 5, c2: P.gold1 });
      const sec = Math.floor(this.run.ticks / 60);
      text(s, `FOES ${this.run.kills}    TIME ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}    CONTINUES ${this.run.continues}`, VW / 2, 92, P.white, { align: 'c' });
      if (t & 32) text(s, ask('TITLE'), VW / 2, VH - 10, P.gray3, { align: 'c', edge: 0 });
    }
  }
}
