// node tools/share.ts : the 1200x630 picture shown when the game's link is shared,
// and the icons for a phone's home screen
import { clouds, flame, fuji, gradient, grass, hills, pine } from '../src/art/scenery.ts';
import { embers } from '../src/art/scenery2.ts';
import { fighterSprite } from '../src/art/sprites.ts';
import type { CostumeId } from '../src/art/costumes.ts';
import { logo } from '../src/game/scenes.ts';
import { P } from '../src/gfx/palette.ts';
import { Painter } from '../src/gfx/rig.ts';
import { Surface, rng } from '../src/gfx/surface.ts';
import { savePng } from './png.ts';

const W = 400;
const H = 210;
const s = new Surface(W, H);
const p = new Painter(s);
const r = rng(7);

// dusk over Mount Fuji
gradient(s, [[0, P.night], [70, P.blue0], [122, P.blue1], [142, P.red2], [160, P.gold2]]);
for (let i = 0; i < 60; i++) s.px(r() * W, r() * 60, r() < 0.4 ? P.white : P.blue3);
fuji(p, W / 2, 162, 96, { c: P.blue0, s: P.night }, P.blue4, P.blue2);
const range = new Surface(W, H);
hills(range, 158, 16, P.ink2, P.ink, P.ink2, r, 0.02);
s.blit(range, 0, 0);

// the battlefield
gradient(s, [[156, P.brown1], [172, P.brown2], [H, P.brown1]]);
for (let i = 0; i < 420; i++) s.rect(r() * W, 159 + r() * 50, 2 + r() * 5, 1, r() < 0.5 ? P.brown0 : P.brown3);
for (let x = 0; x < W; x += 5 + r() * 9) grass(s, x, 159, r, r() < 0.5 ? P.pine1 : P.pine0);
for (const [x, h] of [[12, 38], [388, 40], [226, 20]]) flame(s, x, 164, h, 40 + x, h * 0.36);

const put = (id: CostumeId, anim: string, f: number, x: number, z: number, flip = false) => {
  s.ellipse(x, z, 21, 5, (a, b) => ((a + b) & 1 ? P.ink : 0));
  s.sprite(fighterSprite(id, anim, f), x, z, { flip });
};
put('ashigaru', 'walk', 1, 316, 180, true);
put('kurogane', 'idle', 0, 364, 194, true);
put('oni', 'atk1', 0, 262, 206, true);
put('priest', 'cast', 1, 42, 186);
put('ninja', 'run', 2, 96, 198);
put('samurai', 'atk1', 1, 176, 202);
embers(s, 0, 60, 40);

logo(s, W / 2 - 10, 12, 0);
s.frame(0, 0, W, H, P.gold1);
s.frame(1, 1, W - 2, H - 2, P.ink);
savePng(s, 'public/share.png', 3);

// ---- home screen icon: the samurai before a rising sun, clear of the rounded corners
const icon = new Surface(64, 64);
gradient(icon, [[0, P.red0], [40, P.red1], [64, P.red0]]);
icon.ellipse(32, 31, 23, 23, P.gold1);
icon.ellipse(32, 31, 21.5, 21.5, P.gold2);
icon.sprite(fighterSprite('samurai', 'idle', 0), 27, 83);
savePng(icon, 'public/icon-192.png', 3);
savePng(icon, 'public/icon-512.png', 8);
const small = new Surface(60, 60);
small.blit(icon, -2, -2);
savePng(small, 'public/icon-180.png', 3);
