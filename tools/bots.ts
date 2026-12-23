// node tools/bots.ts [stage numbers | arena | all] [seeds] : bots play and report pacing and balance
import { botCtl } from '../src/game/bot.ts';
import type { HeroId } from '../src/game/defs.ts';
import { ARENA, STAGES } from '../src/game/stages.ts';
import { World } from '../src/game/world.ts';
const pick = process.argv[2] ?? 'all';
const seeds = Number(process.argv[3] ?? 4);
const long = process.argv.includes('-v');
const defs = pick === 'all' ? [...STAGES, ARENA] : pick.split(',').map((k) => (k === 'arena' ? ARENA : STAGES[Number(k) - 1]));
const teams: HeroId[][] = [['samurai'], ['ninja'], ['priest'], ['samurai', 'ninja'], ['ninja', 'priest'], ['samurai', 'priest']];
for (const def of defs) {
  console.log(`\n${def.no} ${def.name}`);
  for (const team of teams) {
    let deaths = 0, conts = 0, secs = 0, taken = 0;
    const at = new Map<number, number>();
    for (let seed = 1; seed <= seeds; seed++) {
      const w = new World(def, team, seed);
      const marks: number[] = [];
      while (!w.cleared && w.tick < 60 * 60 * 25) {
        const wi = w.wi;
        const d0 = w.heroes.reduce((n, h) => n + h.stats.deaths, 0);
        w.step(w.heroes.map((h) => botCtl(w, h)));
        if (w.wi !== wi) marks.push(Math.round(w.tick / 60));
        const d1 = w.heroes.reduce((n, h) => n + h.stats.deaths, 0) - d0;
        if (d1) at.set(w.wi + 1, (at.get(w.wi + 1) ?? 0) + d1);
        w.cues.length = 0;
        if (w.over) { conts++; w.revive(); }
      }
      if (!w.cleared) console.log('  STUCK', team, 'seed', seed, `wave ${w.wi}.${w.gi} on ${w.waveOn} pend ${w.pending.length} cam ${w.cam.toFixed(0)}`, JSON.stringify(w.foes.map((f) => [f.def.id, f.st, f.t, f.trick, Math.round(f.x - w.cam), Math.round(f.y), Math.round(f.z), f.hp])), JSON.stringify(w.heroes.map((f) => [f.st, Math.round(f.x - w.cam), Math.round(f.z), f.hp])));
      if (long) console.log('   ', marks.join(' '), Math.round(w.tick / 60));
      deaths += w.heroes.reduce((n, h) => n + h.stats.deaths, 0) / team.length;
      taken += w.heroes.reduce((n, h) => n + h.stats.taken, 0) / team.length;
      secs += w.tick / 60;
    }
    const k = (n: number) => (n / seeds).toFixed(1);
    console.log(`  ${team.join('+').padEnd(16)} ${Math.round(secs / seeds)}s deaths ${k(deaths)} continues ${k(conts)} taken ${k(taken)}   deaths by wave ${[...at].sort((a, b) => a[0] - b[0]).map(([a, b]) => `${a}:${b}`).join(' ')}`);
  }
}
