// node tools/screens.ts [menus|fights|bosses|arena] : contact sheets in shots/
import { stageArt } from '../src/art/stages.ts';
import { botCtl } from '../src/game/bot.ts';
import type { HeroId } from '../src/game/defs.ts';
import { drawHud } from '../src/game/hud.ts';
import { noCtl } from '../src/game/input.ts';
import type { Ctl } from '../src/game/input.ts';
import { drawWorld } from '../src/game/render.ts';
import { Camp, Ending, Music, Play, Prologue, Results, Select, Title, Travel, loadArt, newRun } from '../src/game/scenes.ts';
import type { Host, Scene } from '../src/game/scenes.ts';
import { ARENA, STAGES } from '../src/game/stages.ts';
import { World } from '../src/game/world.ts';
import { Surface } from '../src/gfx/surface.ts';
import { savePng } from './png.ts';

const mode = process.argv[2] ?? 'menus';
const shots: Surface[] = [];
const snap = (draw: (s: Surface) => void) => {
  const s = new Surface(384, 216);
  draw(s);
  shots.push(s);
};
if (mode === 'menus') {
  loadArt();
  const host: Host = { song() {}, cue() {}, duck() {}, prep() {}, track: () => null, muted: () => false };
  const tuned: Host = { ...host, track: () => ({ at: 21, len: 57, done: false, bars: Array.from({ length: 16 }, (_, i) => 0.55 + 0.4 * Math.sin(i * 0.9)) }) };
  const run = (s: Scene, n: number, first: Partial<Ctl> = {}): Scene => {
    s = s.update([{ ...noCtl(), ...first }, noCtl()]);
    for (let i = 1; i < n; i++) s = s.update([noCtl(), noCtl()]);
    return s;
  };
  const play = new Play(host, newRun(['samurai', 'priest']));
  const help = new Title(host);
  for (let i = 0; i < 4; i++) { help.update([{ ...noCtl(), y: 1 }, noCtl()]); help.update([noCtl(), noCtl()]); }
  const trip = newRun(['samurai', 'ninja']);
  trip.stage = 6;
  const pit = new Play(host, newRun(['ninja', 'priest'], true));
  const end = newRun(['samurai', 'ninja']);
  const list: Scene[] = [
    run(new Title(host), 30), run(help, 5, { atk: true }), run(new Select(host, 2), 20), run(new Prologue(host, newRun(['ninja'])), 300),
    run(new Travel(host, trip), 110), run(new Travel(host, newRun(['ninja'], true)), 60), run(play, 60), run(pit, 90),
    run(new Camp(host, play), 130), run(new Results(host, play, play.w.heroes), 100), run(new Ending(host, end), 420), run(new Ending(host, end), 1900),
    run(new Music(tuned), 30),
  ];
  list.forEach((sc) => snap((s) => sc.draw(s)));
} else {
  const defs = mode === 'arena' ? [ARENA] : STAGES;
  for (const def of defs) {
    const team: HeroId[] = def.no % 2 ? ['samurai', 'priest'] : ['ninja', 'samurai'];
    const w = new World(def, team, 5);
    let taken = 0;
    let quiet = 0;
    while (!w.cleared && w.tick < 90000) {
      w.step(w.heroes.map((h) => botCtl(w, h)));
      w.cues.length = 0;
      if (w.over) w.revive();
      quiet++;
      const lords = w.bosses.some((b) => b.hp > 0);
      const busy = w.shots.length + w.strikes.length > 1 || w.foes.some((f) => f.trick);
      const want = mode === 'fights' ? !lords && w.foes.length > 2 && w.wi % 2 === taken % 2 && quiet > 900 : mode === 'arena' ? w.waveOn && quiet > 1500 && w.foes.length > 1 : lords && busy && quiet > (taken ? 150 : 0);
      if (want && taken < (mode === 'arena' ? 24 : mode === 'fights' ? 2 : 3)) {
        taken++;
        quiet = 0;
        snap((s) => { drawWorld(s, w, stageArt(def.no)); drawHud(s, w); });
      }
    }
  }
}
const cols = 3;
const out = new Surface(388 * cols, 220 * Math.ceil(shots.length / cols));
shots.forEach((s, i) => out.blit(s, (i % cols) * 388, Math.floor(i / cols) * 220));
savePng(out, `shots/screens-${mode}.png`, 1);
