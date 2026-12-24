import { TouchPad } from './touch.ts';

export interface Ctl {
  x: number;
  y: number;
  atk: boolean; // pressed this tick
  jmp: boolean;
  mag: boolean;
  start: boolean;
  /** start running at once; keyboards and gamepads tap a direction twice */
  run?: boolean;
}
/** What a tap on a menu stands for. */
export type Tap = 'atk' | 'jmp' | 'start';
/** Whether the player last used the touch screen; menus and hints follow it. */
export const ui = { touch: false };
export const noCtl = (): Ctl => ({ x: 0, y: 0, atk: false, jmp: false, mag: false, start: false });

type Bind = Record<'l' | 'r' | 'u' | 'd' | 'atk' | 'jmp' | 'mag', string[]>;
// physical key codes, so the layout is the same on any keyboard language
const LEFT: Bind = { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], atk: ['KeyF'], jmp: ['KeyG'], mag: ['KeyH'] };
const RIGHT: Bind = { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], atk: ['KeyJ', 'Numpad1'], jmp: ['KeyK', 'Numpad2'], mag: ['KeyL', 'Numpad3'] };
const SOLO: Bind = {
  l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], u: ['KeyW', 'ArrowUp'], d: ['KeyS', 'ArrowDown'],
  atk: ['KeyZ', 'KeyY', 'KeyJ', 'KeyF', 'Numpad1'], jmp: ['KeyX', 'KeyK', 'KeyG', 'Numpad2'], mag: ['KeyC', 'KeyL', 'KeyH', 'Numpad3'],
};
const USED = new Set([...Object.values(SOLO).flat(), 'Enter', 'Space', 'Escape']);

export class Input {
  private down = new Set<string>();
  private pressed = new Set<string>();
  private padPrev: boolean[][] = [];
  private taps = new Set<Tap>();
  readonly pad = new TouchPad();
  onFirst: () => void = () => {};
  onKey: (code: string) => void = () => {};

  attach(w: Window): void {
    w.addEventListener('keydown', (e) => {
      this.onFirst();
      if (e.metaKey || e.ctrlKey) return;
      if (USED.has(e.code)) e.preventDefault();
      ui.touch = false;
      if (!e.repeat) {
        this.press(e.code);
        this.onKey(e.code);
      }
    });
    w.addEventListener('keyup', (e) => this.down.delete(e.code));
    w.addEventListener('blur', () => this.down.clear());
  }

  tap(k: Tap): void {
    this.taps.add(k);
  }

  press(code: string): void {
    this.down.add(code);
    this.pressed.add(code);
  }

  /** Read the controls for this tick. In solo play every device drives player 1. */
  read(two: boolean): [Ctl, Ctl] {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].filter((p): p is Gamepad => !!p?.connected) : [];
    const kb = (b: Bind): Ctl => {
      const h = (k: keyof Bind) => b[k].some((c) => this.down.has(c));
      const p = (k: keyof Bind) => b[k].some((c) => this.pressed.has(c));
      return {
        x: (h('r') || p('r') ? 1 : 0) - (h('l') || p('l') ? 1 : 0),
        y: (h('d') || p('d') ? 1 : 0) - (h('u') || p('u') ? 1 : 0),
        atk: p('atk'), jmp: p('jmp'), mag: p('mag'),
        start: this.pressed.has('Enter') || this.pressed.has('Escape'),
      };
    };
    const pad = (g: Gamepad, i: number, c: Ctl): void => {
      const prev = this.padPrev[i] ?? [];
      const now = g.buttons.map((b) => b.pressed);
      const edge = (k: number) => !!now[k] && !prev[k];
      if (now.some((v, k) => v && !prev[k])) ui.touch = false;
      const ax = g.axes[0] ?? 0;
      const ay = g.axes[1] ?? 0;
      const x = (now[15] || ax > 0.4 ? 1 : 0) - (now[14] || ax < -0.4 ? 1 : 0);
      const y = (now[13] || ay > 0.4 ? 1 : 0) - (now[12] || ay < -0.4 ? 1 : 0);
      if (x) c.x = x;
      if (y) c.y = y;
      const both = edge(5) || edge(7); // shoulder: back attack
      c.atk ||= edge(2) || both;
      c.jmp ||= edge(0) || both;
      c.mag ||= edge(1) || edge(3);
      c.start ||= edge(9);
      this.padPrev[i] = now;
    };
    const a = kb(two ? LEFT : SOLO);
    const b = two ? kb(RIGHT) : noCtl();
    if (two) {
      if (pads.length === 1) pad(pads[0], 0, b);
      else pads.slice(0, 2).forEach((g, i) => pad(g, i, i ? b : a));
    } else pads.forEach((g, i) => pad(g, i, a));
    if (ui.touch) {
      const t = this.pad.read();
      if (t.x || t.y) Object.assign(a, { x: t.x, y: t.y });
      a.run = t.run;
      a.atk ||= t.atk;
      a.jmp ||= t.jmp;
      a.mag ||= t.mag;
    }
    for (const k of this.taps) a[k] = true;
    this.taps.clear();
    this.pressed.clear();
    return [a, b];
  }
}
