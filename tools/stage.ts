// node tools/stage.ts <n|arena> [out] : nine camera positions of a stage -> shots/stageN.png
import { VH, VW } from '../src/art/scenery.ts';
import { stageArt } from '../src/art/stages.ts';
import { ARENA, STAGES } from '../src/game/stages.ts';
import { Surface } from '../src/gfx/surface.ts';
import { savePng } from './png.ts';
for (const id of process.argv.slice(2)) {
  const def = id === 'arena' ? ARENA : STAGES[Number(id) - 1];
  const t0 = performance.now();
  const a = stageArt(def.no);
  console.log(id, 'built in', Math.round(performance.now() - t0), 'ms');
  const n = def.arena ? 1 : 8;
  const out = new Surface(VW * Math.min(n, 2) + 4, (VH + 4) * Math.ceil(n / 2));
  for (let i = 0; i < n; i++) {
    const c = Math.round(((def.len - VW) * i) / Math.max(1, n - 1));
    const s = new Surface(VW, VH);
    for (const l of a.back) s.blit(l.s, -c * l.f, 0);
    a.live(s, c, 40);
    for (const l of a.front) s.blit(l.s, -c * l.f, 0);
    a.over?.(s, c, 40);
    out.blit(s, (i % 2) * (VW + 4), Math.floor(i / 2) * (VH + 4));
  }
  savePng(out, `shots/stage-${id}.png`, 2);
}
