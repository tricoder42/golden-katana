// Puts the touch controls on the page.
import { padFace, padIcon } from '../art/pad.ts';
import type { Icon } from '../art/pad.ts';
import { P } from '../gfx/palette.ts';
import { Surface } from '../gfx/surface.ts';
import { RUN_AT } from './touch.ts';
import type { Layout, PadKey, TouchPad } from './touch.ts';

/** 'play' shows stick, buttons and pause; 'camp' no pause; 'menu' sound and full screen. */
export type PadMode = 'play' | 'camp' | 'menu';

function picture(size: number, draw: (s: Surface) => void): HTMLCanvasElement {
  const s = new Surface(size, size);
  draw(s);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(s.data.buffer as ArrayBuffer), size, size), 0, 0);
  return c;
}

export class TouchView {
  private root = document.createElement('div');
  private bar = document.createElement('div');
  private base: HTMLElement;
  private knob: HTMLElement;
  private keys = new Map<PadKey, { up: HTMLElement; down: HTMLElement }>();
  private l: Layout | null = null;
  private mode: PadMode | null = null;
  private hint = document.createElement('p');
  private pauseBtn: HTMLButtonElement;
  private menuBtns: HTMLButtonElement[] = [];

  constructor(on: { pause(): void; mute(): boolean; muted(): boolean }) {
    this.root.id = 'pad';
    this.bar.id = 'padbar';
    this.hint.id = 'padhint';
    this.hint.textContent = 'Turn your phone sideways for a bigger picture';
    const add = (size: number, draw: (s: Surface) => void) => this.root.appendChild(picture(size, draw));
    this.base = add(64, (s) => {
      s.ring(32, 32, 31, P.gold1);
      s.ellipse(32, 32, 24, 24, P.ink);
      for (const d of [-1, 1]) {
        s.poly([[32 + d * 20, 32], [32 + d * 15, 28], [32 + d * 15, 36]], P.gold1);
        s.poly([[32, 32 + d * 20], [28, 32 + d * 15], [36, 32 + d * 15]], P.gold1);
      }
    });
    this.knob = add(28, (s) => {
      s.ellipse(14, 14, 14, 14, P.ink);
      s.ellipse(14, 14, 12.5, 12.5, P.gold1);
      s.ellipse(14, 13, 10, 9.5, P.gold2);
    });
    for (const k of ['atk', 'jmp', 'mag', 'back'] as const) {
      const r = k === 'atk' ? 17 : 14;
      const face = (lit: boolean) => add(r * 2, (s) => { padFace(s, r, lit); padIcon(s, k, r, r); });
      this.keys.set(k, { up: face(false), down: face(true) });
    }
    const button = (label: string, icon: () => Icon, act: () => void) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', label);
      const show = () => b.replaceChildren(picture(22, (s) => padIcon(s, icon(), 11, 11)));
      show();
      b.addEventListener('click', () => { act(); show(); });
      this.bar.appendChild(b);
      return b;
    };
    this.pauseBtn = button('Pause', () => 'pause', on.pause);
    this.menuBtns.push(button('Sound on or off', () => (on.muted() ? 'mute' : 'sound'), () => void on.mute()));
    // iPhones have no full screen for pages; there the game can be added to the home screen
    if (document.fullscreenEnabled) this.menuBtns.push(button('Full screen', () => 'full', () => void fullscreen()));
    document.body.append(this.root, this.bar, this.hint);
  }

  /** Called whenever the screen, the input device or the scene kind changes. */
  arrange(l: Layout, touch: boolean, mode: PadMode): void {
    this.l = l;
    this.mode = mode;
    this.root.hidden = !touch || mode === 'menu';
    this.bar.hidden = !touch;
    this.pauseBtn.hidden = mode !== 'play';
    for (const b of this.menuBtns) b.hidden = mode !== 'menu';
    this.hint.hidden = !touch || mode !== 'menu' || !l.portrait;
    this.hint.style.top = `${l.game.y + l.game.h + 28}px`;
    for (const b of l.buttons) for (const e of Object.values(this.keys.get(b.k)!)) put(e, b.x, b.y, b.r);
  }

  /** Follow the thumbs. */
  draw(pad: TouchPad): void {
    if (!this.l || this.mode === 'menu') return;
    const { stick, u } = this.l;
    const s = pad.stick;
    const ox = s?.ox ?? stick.x;
    const oy = s?.oy ?? stick.y;
    put(this.base, ox, oy, RUN_AT * u);
    put(this.knob, s?.x ?? ox, s?.y ?? oy, 25 * u);
    this.root.classList.toggle('steer', !!s);
    for (const [k, e] of this.keys) {
      const on = pad.held(k);
      e.up.style.visibility = on ? 'hidden' : 'visible';
      e.down.style.visibility = on ? 'visible' : 'hidden';
    }
  }
}

function put(e: HTMLElement, x: number, y: number, r: number): void {
  e.style.width = e.style.height = `${r * 2}px`;
  e.style.transform = `translate(${x - r}px, ${y - r}px)`;
}

async function fullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) return await document.exitFullscreen();
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await (screen.orientation as ScreenOrientation & { lock?(o: string): Promise<void> }).lock?.('landscape');
  } catch {
    // refused or unsupported: the game works in the page as well
  }
}
