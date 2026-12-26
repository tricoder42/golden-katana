import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Play, Title, loadArt } from '../src/game/scenes.ts';
import type { Host, Scene } from '../src/game/scenes.ts';
import { noCtl, ui } from '../src/game/input.ts';
import type { Ctl, Tap } from '../src/game/input.ts';
import { STAGE1 } from '../src/game/stages.ts';
import { TOP_BAR, TouchPad, layout } from '../src/game/touch.ts';
import { World } from '../src/game/world.ts';

const none = { t: 0, r: 0, b: 0, l: 0 };
const PHONES: [string, number, number, number, typeof none][] = [
  ['small phone', 320, 568, 2, none],
  ['small phone, sideways', 568, 320, 2, none],
  ['iPhone in Safari', 390, 664, 3, none],
  ['iPhone in Safari, sideways', 844, 340, 3, { t: 0, r: 47, b: 21, l: 47 }],
  ['iPhone from the home screen', 390, 844, 3, { t: 47, r: 0, b: 34, l: 0 }],
  ['Android', 412, 780, 2.625, none],
  ['Android, sideways', 915, 412, 2.625, none],
  ['tablet', 768, 1024, 2, none],
  ['tablet, sideways', 1024, 768, 2, none],
];
for (const [name, w, h, dpr, inset] of PHONES)
  test(`controls fit a ${name}`, () => {
    const l = layout(w, h, dpr, inset, true);
    const g = l.game;
    assert.ok(g.x >= -0.5 && g.y >= -0.5 && g.x + g.w <= w + 0.5 && g.y + g.h <= h + 0.5, 'picture on screen');
    assert.ok(Math.max(g.w / w, g.h / h) > 0.85 || l.portrait, 'picture uses the screen');
    if (l.portrait) assert.ok(g.w / w > 0.85 && g.y >= inset.t + TOP_BAR, 'full width, below the pause button');
    for (const b of l.buttons) {
      assert.ok(b.r * 2 >= 44, `${b.k} is big enough`);
      assert.ok(b.x - b.r >= w / 2 - 1 && b.x + b.r <= w && b.y + b.r <= h && b.y - b.r >= 0, `${b.k} within the right half`);
      if (l.portrait) assert.ok(b.y - b.r >= g.y + g.h, `${b.k} below the picture`);
      for (const c of l.buttons) if (c !== b) assert.ok(Math.hypot(b.x - c.x, b.y - c.y) >= b.r + c.r, `${b.k} clear of ${c.k}`);
    }
  });

test('desktop keeps whole-number pixels in the middle of the window', () => {
  const g = layout(1400, 900, 2, none, false).game;
  assert.equal((g.w * 2) % 384, 0);
  assert.equal(g.x, (1400 - g.w) / 2);
  assert.equal(g.y, (900 - g.h) / 2);
});

const pad = () => {
  const l = layout(844, 390, 3, none, true);
  const p = new TouchPad();
  p.place(l, 844);
  const at = (k: string) => l.buttons.find((b) => b.k === k)!;
  return { p, at };
};

test('steering and pressing at the same time', () => {
  const { p, at } = pad();
  p.down(1, 100, 250);
  p.move(1, 135, 252);
  p.down(2, at('atk').x, at('atk').y);
  const c = p.read();
  assert.deepEqual(c, { x: 1, y: 0, run: false, atk: true, jmp: false, mag: false });
  assert.equal(p.read().atk, false, 'one press, one attack');
  p.move(1, 78, 228);
  assert.deepEqual([p.read().x, p.read().y], [-1, -1], 'diagonals');
  p.up(1);
  assert.equal(p.read().x, 0);
});

test('a thumb can roll from attack to jump; one button strikes behind', () => {
  const { p, at } = pad();
  p.down(1, at('atk').x, at('atk').y);
  p.read();
  p.move(1, at('jmp').x, at('jmp').y);
  assert.equal(p.read().jmp, true);
  p.up(1);
  p.down(2, at('back').x, at('back').y);
  const c = p.read();
  assert.ok(c.atk && c.jmp);
});

test('pushing the stick out runs, and a charge does not repeat until it is pushed again', () => {
  const { p } = pad();
  const w = new World({ ...STAGE1, waves: [], thieves: [] }, ['samurai'], 3);
  const h = w.heroes[0];
  h.x = 60;
  const step = (n: number, o: Partial<Ctl> = {}) => {
    for (let i = 0; i < n; i++) {
      const t = p.read();
      w.step([{ ...noCtl(), ...t, ...(i ? {} : o) }]);
    }
  };
  p.down(1, 100, 250);
  p.move(1, 130, 250);
  step(20);
  assert.equal(h.running, false, 'a small push walks');
  p.move(1, 185, 250);
  step(20);
  assert.equal(h.running, true);
  step(1, { atk: true });
  assert.equal(h.move?.anim, 'dash');
  step(90);
  assert.equal(h.running, false, 'back to walking, so that combos and throws work');
});

test('the menus work by tapping, from the title into a fight, pause and back', () => {
  loadArt();
  ui.touch = true;
  try {
    const host: Host = { song() {}, cue() {}, duck() {}, prep() {}, track: () => null, muted: () => false };
    let sc: Scene = new Title(host);
    const run = (n: number, k: Tap | null = null) => {
      for (let i = 0; i < n; i++) sc = sc.update([{ ...noCtl(), ...(k && !i ? { [k]: true } : {}) }, noCtl()]);
    };
    const tap = (x: number, y: number) => run(1, sc.tap(x, y));
    const is = (n: string) => assert.equal(sc.constructor.name, n);
    run(20);
    tap(200, 60);
    is('Title');
    tap(238, 175); // help and back
    is('Title');
    tap(10, 10);
    tap(330, 175); // music
    is('Music');
    run(20);
    tap(20, 12); // back
    is('Title');
    run(5);
    tap(54, 175); // story
    is('Select');
    run(20);
    tap(20, 12); // back
    is('Title');
    run(5);
    tap(146, 175); // arena
    is('Select');
    run(20);
    tap(316, 100); // the priest
    run(5);
    tap(316, 100);
    run(90);
    is('Travel');
    run(60);
    tap(5, 5);
    is('Play');
    const play = sc as Play;
    assert.deepEqual(play.w.heroes.map((h) => h.def.id), ['priest']);
    assert.ok(play.live);
    play.pause();
    assert.ok(!play.live);
    tap(130, 120);
    assert.ok(play.live, 'resumed');
    play.pause();
    tap(192, 40);
    assert.ok(!play.live, 'only the buttons count');
    tap(254, 120);
    is('Title');
  } finally {
    ui.touch = false;
  }
});
