// node tools/sheet.ts <costume> [anim,anim] [scale] -> shots/<costume>.png
import { Surface } from '../src/gfx/surface.ts';
import { P } from '../src/gfx/palette.ts';
import { ANIMS } from '../src/art/poses.ts';
import { fighterSprite } from '../src/art/sprites.ts';
import type { CostumeId } from '../src/art/costumes.ts';
import { savePng } from './png.ts';

const [ids, anims, k] = process.argv.slice(2);
const rows: [CostumeId, string, number][][] = [];
for (const id of ids.split(',') as CostumeId[]) {
  let row: [CostumeId, string, number][] = [];
  rows.push(row);
  for (const a of anims ? anims.split(',') : Object.keys(ANIMS[id]))
    ANIMS[id][a]?.f.forEach((_, i) => {
      if (row.length >= 11) rows.push((row = []));
      row.push([id, a, i]);
    });
}
const big = process.argv[5] === 'big' || ids.includes('boss');
const [cw, ch] = big ? [190, 150] : [110, 96];
const s = new Surface(cw * Math.max(...rows.map((r) => r.length)), ch * rows.length);
s.clear(P.paper);
rows.forEach((r, y) => r.forEach(([id, a, i], x) => {
  s.rect(x * cw, (y + 1) * ch - 14, cw, 1, P.paper3);
  s.sprite(fighterSprite(id, a, i), x * cw + cw * 0.42, (y + 1) * ch - 14);
}));
savePng(s, `shots/${ids.split(',')[0]}.png`, Number(k ?? 2));
