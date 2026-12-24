// Touch controls without any page code, so that layout and gestures can be tested.
import { VH, VW } from '../art/scenery.ts';

export type PadKey = 'atk' | 'jmp' | 'mag' | 'back';
export interface Button {
  k: PadKey;
  x: number;
  y: number;
  r: number;
}
export interface Inset {
  t: number;
  r: number;
  b: number;
  l: number;
}
export interface Layout {
  portrait: boolean;
  game: { x: number; y: number; w: number; h: number };
  buttons: Button[];
  /** where the stick rests until a thumb lands */
  stick: { x: number; y: number };
  /** size of the controls: 1 on a typical phone */
  u: number;
}
/** Room kept above the picture in portrait for the pause button. */
export const TOP_BAR = 52;

// distance from the lower right corner, radius
const CLUSTER: [PadKey, number, number, number][] = [['atk', 54, 64, 35], ['jmp', 126, 48, 28], ['mag', 46, 138, 28], ['back', 116, 114, 26]];
const CLUSTER_H = 176;

/** Place the picture and the controls; all numbers are CSS pixels. */
export function layout(w: number, h: number, dpr: number, i: Inset, touch: boolean): Layout {
  const portrait = touch && h > w;
  const u = Math.max(0.85, Math.min(1.4, Math.min(w, h) / 390));
  const room = portrait ? h - i.t - i.b - TOP_BAR - CLUSTER_H * u : h;
  const k = Math.min((w * dpr) / VW, (Math.max(room, 100) * dpr) / VH);
  // Whole-number device pixels keep every game pixel the same size. On a phone
  // that can waste a third of the screen, and its pixels are too fine to notice.
  const f = Math.floor(k);
  const z = (k >= 2 && (!touch || f / k >= 0.9) ? f : k) / dpr;
  const gw = VW * z;
  const gh = VH * z;
  const game = { x: (w - gw) / 2, y: portrait ? i.t + TOP_BAR : (h - gh) / 2, w: gw, h: gh };
  // in portrait the controls sit in the free space below, towards the thumbs
  const lift = portrait ? Math.max(0, h - i.b - game.y - gh - CLUSTER_H * u) * 0.45 : 0;
  const right = w - i.r * 0.6;
  const bottom = h - i.b * 0.6 - lift;
  return {
    portrait, game, u,
    buttons: CLUSTER.map(([k2, x, y, r]) => ({ k: k2, x: right - x * u, y: bottom - y * u, r: r * u })),
    stick: { x: i.l * 0.6 + 84 * u, y: bottom - 80 * u },
  };
}

const DEAD = 9;
export const RUN_AT = 58;

/** One thumb steers, the other presses. Works with any number of fingers. */
export class TouchPad {
  /** finger on the stick: where it landed and where it is now */
  stick: { id: number; ox: number; oy: number; x: number; y: number } | null = null;
  private fingers = new Map<number, PadKey>();
  private pressed = new Set<PadKey>();
  private run = 0;
  private armed = true;
  private l: Layout = layout(844, 390, 3, { t: 0, r: 0, b: 0, l: 0 }, true);
  private mid = 422;

  place(l: Layout, width: number): void {
    this.l = l;
    this.mid = width / 2;
  }
  private at(x: number, y: number, reach: number): PadKey | null {
    let best: PadKey | null = null;
    let d = reach;
    for (const b of this.l.buttons) {
      const q = Math.hypot(x - b.x, y - b.y) / b.r;
      if (q < d) {
        d = q;
        best = b.k;
      }
    }
    return best;
  }
  down(id: number, x: number, y: number): void {
    const k = this.at(x, y, 1.5);
    if (k) {
      this.fingers.set(id, k);
      this.pressed.add(k);
    } else if (x < this.mid && !this.stick) {
      this.stick = { id, ox: x, oy: y, x, y };
      this.armed = true;
    }
  }
  move(id: number, x: number, y: number): void {
    const s = this.stick;
    if (s?.id === id) {
      s.x = x;
      s.y = y;
      const d = Math.hypot(x - s.ox, y - s.oy);
      const max = (RUN_AT + 8) * this.l.u;
      // pushing the stick all the way out starts a run, once per push
      if (d > RUN_AT * this.l.u && this.armed && this.dir().x) {
        this.run = 6;
        this.armed = false;
      } else if (d < RUN_AT * 0.7 * this.l.u) this.armed = true;
      // the base trails the thumb, so turning round is always a short move
      if (d > max) {
        s.ox = x - ((x - s.ox) / d) * max;
        s.oy = y - ((y - s.oy) / d) * max;
      }
      return;
    }
    // a thumb may roll from one button to the next
    const old = this.fingers.get(id);
    const k = old && this.at(x, y, 1);
    if (k && k !== old) {
      this.fingers.set(id, k);
      this.pressed.add(k);
    }
  }
  up(id: number): void {
    if (this.stick?.id === id) this.stick = null;
    this.fingers.delete(id);
  }
  clear(): void {
    this.stick = null;
    this.fingers.clear();
    this.pressed.clear();
    this.run = 0;
  }
  held(k: PadKey): boolean {
    for (const v of this.fingers.values()) if (v === k) return true;
    return false;
  }
  /** Eight-way direction of the stick. */
  dir(): { x: number; y: number } {
    const s = this.stick;
    if (!s) return { x: 0, y: 0 };
    const dx = s.x - s.ox;
    const dy = s.y - s.oy;
    const d = Math.hypot(dx, dy);
    if (d < DEAD * this.l.u) return { x: 0, y: 0 };
    const part = (v: number) => (Math.abs(v / d) > 0.38 ? Math.sign(v) : 0);
    return { x: part(dx), y: part(dy) };
  }
  read(): { x: number; y: number; run: boolean; atk: boolean; jmp: boolean; mag: boolean } {
    const p = this.pressed;
    const back = p.has('back');
    const c = { ...this.dir(), run: this.run > 0, atk: back || p.has('atk'), jmp: back || p.has('jmp'), mag: p.has('mag') };
    if (this.run > 0) this.run--;
    p.clear();
    return c;
  }
}
