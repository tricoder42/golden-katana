import { VH, VW } from './art/scenery.ts';
import { Sound } from './audio/audio.ts';
import { Surface } from './gfx/surface.ts';
import { Input } from './game/input.ts';
import { Play, Title, loadArt } from './game/scenes.ts';
import type { Host, Scene } from './game/scenes.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
canvas.width = VW;
canvas.height = VH;
const ctx = canvas.getContext('2d', { alpha: false })!;
const screen = new Surface(VW, VH);
const image = new ImageData(new Uint8ClampedArray(screen.data.buffer as ArrayBuffer), VW, VH);

function fit(): void {
  // whole-number device pixels keep every game pixel the same size
  const dpr = devicePixelRatio || 1;
  const k = Math.min((innerWidth * dpr) / VW, (innerHeight * dpr) / VH);
  const z = (k >= 2 ? Math.floor(k) : k) / dpr;
  canvas.style.width = `${VW * z}px`;
  canvas.style.height = `${VH * z}px`;
}
addEventListener('resize', fit);
fit();

const sound = new Sound();
const input = new Input();
input.attach(window);
input.onFirst = () => sound.unlock();
input.onKey = (k) => {
  if (k === 'KeyM') sound.toggleMute();
};
addEventListener('pointerdown', () => sound.unlock());

const host: Host = {
  song: (id) => (id ? sound.play(id) : sound.stop()),
  cue: (n) => sound.cue(n),
  duck: (on) => sound.duck(on),
  prep: (ids) => sound.preload(ids),
};

function start(): void {
  loadArt();
  sound.prepare(['title', 'select', 'stage', 'boss', 'over']);
  document.querySelector('#loading')?.remove();
  let scene: Scene = new Title(host);
  addEventListener('blur', () => {
    if (scene instanceof Play) scene.pause();
  });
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
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  if (import.meta.env.DEV) Object.assign(window, { gk: { input, tick, paint, sound, get scene() { return scene; }, set scene(v: Scene) { scene = v; } } });
}
// let the loading text paint first
requestAnimationFrame(() => setTimeout(start, 20));
