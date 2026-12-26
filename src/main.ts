import { VH, VW } from './art/scenery.ts';
import { Sound } from './audio/audio.ts';
import { Surface } from './gfx/surface.ts';
import { Input, ui } from './game/input.ts';
import { Camp, Play, Title, loadArt } from './game/scenes.ts';
import type { Host, Scene } from './game/scenes.ts';
import { layout } from './game/touch.ts';
import type { Layout } from './game/touch.ts';
import { TouchView } from './game/touchview.ts';
import type { PadMode } from './game/touchview.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
canvas.width = VW;
canvas.height = VH;
const ctx = canvas.getContext('2d', { alpha: false })!;
const screen = new Surface(VW, VH);
const image = new ImageData(new Uint8ClampedArray(screen.data.buffer as ArrayBuffer), VW, VH);

const sound = new Sound();
const input = new Input();
input.attach(window);
input.onFirst = () => sound.unlock();
input.onKey = (k) => {
  if (k === 'KeyM') sound.toggleMute();
};
// a touch only counts as permission for sound once the finger lifts
for (const e of ['pointerdown', 'pointerup', 'touchend']) addEventListener(e, () => sound.unlock());
ui.touch = matchMedia('(hover: none) and (pointer: coarse)').matches;

const host: Host = {
  song: (id) => (id ? sound.play(id) : sound.stop()),
  cue: (n) => sound.cue(n),
  duck: (on) => sound.duck(on),
  prep: (ids) => sound.preload(ids),
  track: () => sound.track(),
  muted: () => sound.muted,
};

function start(): void {
  loadArt();
  sound.prepare(['title', 'select', 'stage', 'boss', 'over']);
  document.querySelector('#loading')?.remove();
  canvas.hidden = false;
  let scene: Scene = new Title(host);
  const pause = () => {
    input.pad.clear();
    if (scene instanceof Play) scene.pause();
  };
  addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    sound.sleep(document.hidden);
  });

  // ---- picture size and touch controls
  const view = new TouchView({ pause, mute: () => sound.toggleMute(), muted: () => sound.muted });
  const mode = (): PadMode => (scene instanceof Play && scene.live ? 'play' : scene instanceof Camp ? 'camp' : 'menu');
  let place!: Layout;
  let shown = '';
  const fit = () => {
    const css = getComputedStyle(document.documentElement);
    const inset = (side: string) => parseFloat(css.getPropertyValue(`padding-${side}`)) || 0;
    place = layout(innerWidth, innerHeight, devicePixelRatio || 1, { t: inset('top'), r: inset('right'), b: inset('bottom'), l: inset('left') }, ui.touch);
    const { x, y, w, h } = place.game;
    Object.assign(canvas.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    input.pad.place(place, innerWidth);
    view.arrange(place, ui.touch, mode());
  };
  addEventListener('resize', fit);
  /** Rearrange when a menu opens or the player changes to another device. */
  const follow = () => {
    const now = mode() + ui.touch;
    if (now !== shown) {
      if (mode() === 'menu' || !ui.touch) input.pad.clear();
      shown = now;
      fit();
    }
    if (ui.touch) view.draw(input.pad);
  };

  // ---- fingers
  const taps = new Map<number, [number, number]>();
  const onBar = (e: Event) => e.target instanceof Element && !!e.target.closest('#padbar');
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || onBar(e)) return;
    // the first touch after using a keyboard only brings the controls up
    const fresh = !ui.touch;
    ui.touch = true;
    if (fresh) return;
    if (mode() === 'menu') taps.set(e.pointerId, [e.clientX, e.clientY]);
    else input.pad.down(e.pointerId, e.clientX, e.clientY);
  });
  addEventListener('pointermove', (e) => input.pad.move(e.pointerId, e.clientX, e.clientY));
  addEventListener('pointerup', (e) => {
    input.pad.up(e.pointerId);
    const from = taps.get(e.pointerId);
    taps.delete(e.pointerId);
    if (!from || mode() !== 'menu' || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 24) return;
    const { x, y, w, h } = place.game;
    const k = scene.tap(((e.clientX - x) / w) * VW, ((e.clientY - y) / h) * VH);
    if (k) input.tap(k);
  });
  addEventListener('pointercancel', (e) => {
    input.pad.up(e.pointerId);
    taps.delete(e.pointerId);
  });
  addEventListener('contextmenu', (e) => ui.touch && e.preventDefault());
  const STEP = 1000 / 60;
  const tick = () => {
    scene = scene.update(input.read(scene.two));
  };
  const paint = () => {
    scene.draw(screen);
    ctx.putImageData(image, 0, 0);
  };
  let last = performance.now();
  let acc = 0;
  const frame = (now: number) => {
    acc += Math.min(100, now - last);
    last = now;
    // snap to the display when it runs at ~60 Hz to avoid judder
    if (Math.abs(acc - STEP) < 2) acc = STEP;
    let moved = false;
    while (acc >= STEP - 0.01) {
      tick();
      acc -= STEP;
      moved = true;
    }
    if (moved) paint();
    follow();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  if (import.meta.env.DEV) Object.assign(window, { gk: { input, tick, paint, sound, get scene() { return scene; }, set scene(v: Scene) { scene = v; } } });
}
// let the loading text paint first
requestAnimationFrame(() => setTimeout(start, 20));
