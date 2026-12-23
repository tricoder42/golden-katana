import { P } from '../gfx/palette.ts';
import { Painter } from '../gfx/rig.ts';
import { Surface, rng } from '../gfx/surface.ts';
import { VH, VW, clouds, flame, fuji, gradient, grain, grass, pine } from './scenery.ts';
import type { StageArt } from './stage1.ts';

/** Night bivouac used for the thief-chasing bonus round. */
export function campArt(): StageArt {
  const sky = new Surface(VW, VH);
  const p = new Painter(sky);
  gradient(sky, [[0, P.ink], [50, P.night], [130, P.blue0], [VH, P.blue0]]);
  const r = rng(6);
  for (let i = 0; i < 70; i++) sky.px(r() * VW, r() * 96, r() < 0.3 ? P.white : P.blue3);
  sky.ellipse(296, 38, 17, 17, P.gold3);
  for (const [x, y, q] of [[290, 34, 4], [301, 43, 3], [298, 30, 2]]) sky.ellipse(x, y, q, q, P.gold2);
  fuji(p, 130, 124, 74, { c: P.blue0, s: P.night }, P.blue4, P.blue3);
  clouds(sky, 20, 98, 120, r);
  clouds(sky, 220, 92, 140, r);
  for (let i = 0; i < 9; i++) pine(p, -10 + i * 50 + r() * 20, 134, 52 + r() * 46, (r() - 0.5) * 26, r, true);
  sky.wash(P.night, 0.45);

  const g = new Surface(VW, VH);
  const q = new Painter(g);
  gradient(g, [[128, P.pine0], [136, P.brown0], [160, P.brown1], [VH, P.brown0]]);
  for (let i = 0; i < 900; i++) g.rect(r() * VW, 138 + r() * 78, 2 + r() * 4, 1, r() < 0.5 ? P.brown0 : P.brown2);
  for (let x = 0; x < VW; x += 5 + r() * 9) grass(g, x, 132, r, r() < 0.5 ? P.pine1 : P.pine0);
  // striped camp curtain
  for (let i = 0; i < 8; i++) q.poly([28 + i * 15, 132], [43 + i * 15, 132], [43 + i * 15, 100 + (i % 2)], [28 + i * 15, 100 + (i % 2)]).fill(i % 2 ? { c: P.white, s: P.gray3 } : { c: P.red1, s: P.red0 }, { sh: 1 });
  for (const x of [26, 88, 150]) q.poly([x, 136], [x + 3, 136], [x + 3, 94], [x, 94]).fill({ c: P.brown2, s: P.brown1 }, { sh: 0 });
  // fire pit
  for (let i = 0; i < 9; i++) q.disc([232 + Math.cos((i / 9) * 6.28) * 17, 137 + Math.sin((i / 9) * 6.28) * 5], 3).fill({ c: P.gray1, s: P.gray0 }, { sh: 1 });
  q.cap([222, 138], 2, [242, 133], 2).fill({ c: P.brown2, s: P.brown1 }, { sh: 1 });
  q.cap([242, 138], 2, [222, 133], 2).fill({ c: P.brown2, s: P.brown1 }, { sh: 1 });
  grain(g, 4);
  return {
    back: [{ s: sky, f: 0 }, { s: g, f: 0 }],
    front: [],
    live(s, _cam, t) {
      const k = 1 + Math.sin(t * 0.2) * 0.04;
      s.ellipse(232, 142, 70 * k, 17 * k, (x, y) => ((x + y) & 1 && s.get(x, y) !== P.ink ? P.brown2 : 0));
      flame(s, 232, 136, 30, t, 10, 1);
      flame(s, 226, 137, 18, t, 7, 4);
      flame(s, 239, 137, 20, t, 7, 8);
    },
  };
}
