// Icons of the touch controls, shared by the buttons and the help screen.
import { P } from '../gfx/palette.ts';
import type { Pt, Surface } from '../gfx/surface.ts';
import { ITEMS } from './creatures.ts';

export type Icon = 'atk' | 'jmp' | 'mag' | 'back' | 'pause' | 'sound' | 'mute' | 'full';

/** Draw an icon of about 15x15 pixels around (x, y). */
export function padIcon(s: Surface, k: Icon, x: number, y: number): void {
  const at = (...p: Pt[]) => p.map(([a, b]): Pt => [x + a, y + b]);
  const sword = (dx: number) => {
    s.path(at([-5 + dx, 6], [6 + dx, -6]), P.ink, 5);
    s.path(at([-2 + dx, 3], [6 + dx, -6]), P.white, 2);
    s.path(at([-6 + dx, 7], [-3 + dx, 4]), P.red2, 3);
    s.path(at([-5 + dx, 1], [0 + dx, 6]), P.gold2, 2);
  };
  switch (k) {
    case 'atk':
      sword(0);
      break;
    case 'jmp':
      s.poly(at([0, -9], [9, 1], [4, 1], [4, 8], [-4, 8], [-4, 1], [-9, 1]), P.ink);
      s.poly(at([0, -7], [6, 0], [2, 0], [2, 7], [-2, 7], [-2, 0], [-6, 0]), P.gold3);
      break;
    case 'mag':
      s.blit(ITEMS.pot.s, x - (ITEMS.pot.s.w >> 1), y - (ITEMS.pot.s.h >> 1));
      break;
    case 'back':
      sword(4);
      s.poly(at([-10, -1], [-3, -7], [-3, 5]), P.ink);
      s.poly(at([-8, -1], [-4, -5], [-4, 3]), P.gold3);
      break;
    case 'pause':
      for (const d of [-5, 2]) {
        s.rect(x + d - 1, y - 7, 5, 14, P.ink);
        s.rect(x + d, y - 6, 3, 12, P.white);
      }
      break;
    case 'sound':
    case 'mute':
      s.poly(at([-8, -3], [-4, -3], [1, -8], [1, 8], [-4, 3], [-8, 3]), P.white);
      if (k === 'mute') {
        s.path(at([3, -3], [8, 3]), P.red2, 2);
        s.path(at([8, -3], [3, 3]), P.red2, 2);
      } else {
        s.path(at([4, -3], [5, 0], [4, 3]), P.gold2, 1);
        s.path(at([6, -6], [8, 0], [6, 6]), P.gold2, 1);
      }
      break;
    case 'full':
      for (const a of [-1, 1]) for (const b of [-1, 1]) s.path(at([a * 7, b * 2], [a * 7, b * 6], [a * 2, b * 6]), P.white, 2);
      break;
  }
}

/** A round button face. */
export function padFace(s: Surface, r: number, lit: boolean): void {
  s.ellipse(r, r, r, r, lit ? P.gold2 : P.gold1);
  s.ellipse(r, r, r - 1.5, r - 1.5, lit ? P.red1 : P.ink);
}
