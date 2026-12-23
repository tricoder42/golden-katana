// node tools/spells.ts : every spell tier at two moments -> shots/spells.png
import { Surface } from '../src/gfx/surface.ts';
import { stage1 } from '../src/art/stage1.ts';
import { HEROES } from '../src/game/defs.ts';
import type { HeroId } from '../src/game/defs.ts';
import { drawHud } from '../src/game/hud.ts';
import { noCtl } from '../src/game/input.ts';
import { drawWorld } from '../src/game/render.ts';
import { SPELLS } from '../src/game/spells.ts';
import { STAGE1 } from '../src/game/stages.ts';
import { World } from '../src/game/world.ts';
import { savePng } from './png.ts';
const art = stage1();
const list = (Object.keys(HEROES) as HeroId[]).flatMap((id) => HEROES[id].tiers.map((p, t) => [id, p, t] as const));
const out = new Surface(388 * 4, 220 * Math.ceil(list.length / 2));
const s = new Surface(384, 216);
list.forEach(([id, pots, t], i) => {
  const w = new World({ ...STAGE1, waves: [], thieves: [] }, [id], 3);
  w.heroes[0].inv = 0;
  w.heroes[0].pots = pots;
  for (const [x, z, foe] of [[240, 160, 'ashigaru'], [310, 185, 'oni'], [30, 195, 'ronin']] as const) w.spawn({ foe, side: 'R', z }).x = x;
  w.step([{ ...noCtl(), mag: true }]);
  const dur = SPELLS[w.heroes[0].hero!.spell][t].dur;
  [0.52, 0.76].forEach((u, k) => {
    while (w.spell && w.spell.t < dur * u) w.step([noCtl()]);
    drawWorld(s, w, art);
    drawHud(s, w);
    out.blit(s, ((i % 2) * 2 + k) * 388, (i >> 1) * 220);
  });
});
savePng(out, 'shots/spells.png');
