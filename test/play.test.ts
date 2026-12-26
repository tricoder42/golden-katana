import assert from 'node:assert/strict';
import { test } from 'node:test';
import { botCtl } from '../src/game/bot.ts';
import { FOES } from '../src/game/defs.ts';
import type { HeroId } from '../src/game/defs.ts';
import { noCtl } from '../src/game/input.ts';
import type { Ctl } from '../src/game/input.ts';
import { ARENA, STAGE1, STAGES } from '../src/game/stages.ts';
import { stageArt } from '../src/art/stages.ts';
import { Ending, Play, Title, loadArt } from '../src/game/scenes.ts';
import type { Host, Scene } from '../src/game/scenes.ts';
import { World } from '../src/game/world.ts';

const press = (o: Partial<Ctl>): Ctl => ({ ...noCtl(), ...o });
/** An empty stretch of road with one foe standing in front of the hero. */
function duel(id: HeroId, gap = 40) {
  const w = new World({ ...STAGE1, waves: [], thieves: [] }, [id], 3);
  const h = w.heroes[0];
  h.inv = 0;
  h.x = 150;
  const f = w.spawn({ foe: 'ronin', side: 'R', z: h.z });
  f.x = h.x + gap;
  f.cool = 9999;
  return { w, h, f };
}

const TEAMS: HeroId[][] = [['samurai'], ['ninja'], ['priest'], ['samurai', 'ninja'], ['ninja', 'priest'], ['samurai', 'priest']];
for (const def of [...STAGES, ARENA])
  test(`${def.arena ? 'the arena' : 'stage ' + def.no} can be finished by every team`, () => {
    for (const team of TEAMS)
      for (let seed = 1; seed <= 3; seed++) {
        const w = new World(def, team, seed);
        while (!w.cleared && w.tick < 60 * 60 * 30) {
          w.step(w.heroes.map((h) => botCtl(w, h)));
          w.cues.length = 0;
          for (const h of w.heroes) assert.ok(Number.isFinite(h.x + h.y + h.z));
          if (w.over) w.revive();
        }
        assert.ok(w.cleared, `${team} seed ${seed} stuck in wave ${w.wi}`);
      }
  });

test('ten stages of increasing camera stops, and at least twenty rounds with a final boss', () => {
  assert.equal(STAGES.length, 10);
  for (const d of STAGES) {
    const cams = d.waves.map((w) => w.cam);
    assert.deepEqual(cams, [...cams].sort((a, b) => a - b), d.name);
    assert.equal(cams.at(-1), d.len - 384, `${d.name} ends at its last screen`);
    assert.ok(d.waves.at(-1)!.groups.flat().some((q) => FOES[q.foe].ai === 'boss'), `${d.name} has a boss`);
    assert.ok(stageArt(d.no).back.length >= 4, `${d.name} has parallax layers`);
  }
  assert.ok(ARENA.waves.length >= 20);
  assert.equal(ARENA.waves.at(-1)!.groups[0][0].foe, 'enma');
});

test('the whole story plays through from the title to the ending', () => {
  loadArt();
  const songs: (string | null)[] = [];
  const host: Host = { song: (s) => songs.push(s), cue() {}, duck() {}, prep() {}, track: () => null, muted: () => false };
  let sc: Scene = new Title(host);
  const seen: string[] = [];
  for (let i = 0; i < 60 * 60 * 90 && !(sc instanceof Ending); i++) {
    const tap = press({ atk: i % 40 === 0 });
    const c: [Ctl, Ctl] = sc instanceof Play && sc.w.heroes.some((h) => h.alive) ? [botCtl(sc.w, sc.w.heroes[0]), noCtl()] : [tap, noCtl()];
    // the bot takes a lot of hits; this is about the road, not about skill
    if (sc instanceof Play) sc.w.heroes[0].hp = sc.w.heroes[0].maxHp;
    const n: Scene = sc.update(c);
    if (n !== sc) seen.push(n.constructor.name);
    sc = n;
  }
  assert.ok(sc instanceof Ending, `stopped in ${sc.constructor.name} after ${seen.length} scenes`);
  assert.equal(seen.filter((s) => s === 'Play').length, 10);
  assert.equal(seen.filter((s) => s === 'Camp').length, 5);
  assert.equal(songs.at(-1), 'ending');
});

test('skeletons get up once, but stay down after magic', () => {
  const empty = { ...STAGES[0], waves: [], thieves: [] };
  const fell = (magic: boolean) => {
    const w = new World(empty, ['priest'], 3);
    const h = w.heroes[0];
    h.x = 150;
    const f = w.spawn({ foe: 'skeleton', side: 'R', z: h.z });
    f.x = 260;
    if (magic) {
      f.hp = 1;
      h.pots = 6;
      w.step([press({ mag: true })]);
      for (let i = 0; i < 500 && w.foes.length; i++) w.step([noCtl()]);
      return { w, h, f };
    }
    w.damage(f, 999, 'heavy', h.x, h);
    for (let i = 0; i < 400 && f.hp <= 0; i++) w.step([noCtl()]);
    return { w, h, f };
  };
  const a = fell(false);
  assert.ok(a.f.hp > 0, 'rose again');
  assert.equal(a.h.stats.kills, 0);
  for (let i = 0; i < 60; i++) a.w.step([noCtl()]); // untouchable while getting up
  a.w.damage(a.f, 999, 'heavy', a.h.x, a.h);
  for (let i = 0; i < 400; i++) a.w.step([noCtl()]);
  assert.equal(a.w.foes.length, 0);
  assert.equal(a.h.stats.kills, 1);
  const b = fell(true);
  assert.equal(b.w.foes.length, 0);
  assert.equal(b.h.stats.kills, 1);
});

test('a fight with two lords ends only when both have fallen', () => {
  const w = new World({ ...STAGES[8], waves: [{ cam: 0, groups: STAGES[8].waves.at(-1)!.groups }], thieves: [] }, ['samurai'], 2);
  const h = w.heroes[0];
  for (let i = 0; i < 60; i++) { h.inv = 9; w.step([noCtl()]); }
  assert.equal(w.bosses.length, 2);
  w.damage(w.bosses[0], 9999, 'heavy', h.x, h);
  for (let i = 0; i < 200; i++) { h.inv = 9; w.step([noCtl()]); }
  assert.equal(w.cleared, false);
  w.damage(w.bosses[1], 9999, 'heavy', h.x, h);
  assert.equal(w.cleared, true);
});

test('projectiles hurt, can be cut down with a swing, and can be jumped', () => {
  const shot = (act: (i: number) => Partial<Ctl>) => {
    const { w, h, f } = duel('samurai', 180);
    f.cool = f.trickCool = 9999;
    f.x = h.x + 220;
    w.addShot('star', h.x + 90, h.z, -3.9, 0, f);
    for (let i = 0; i < 60; i++) w.step([press(act(i))]);
    return h.maxHp - h.hp;
  };
  assert.ok(shot(() => ({})) > 0);
  assert.equal(shot((i) => ({ atk: i % 6 === 0 })), 0);
  assert.equal(shot((i) => ({ jmp: i === 4 })), 0);
});

test('falling hazards hit the marked spot and spare those who step away', () => {
  const hit = (dz: number) => {
    const { w, h } = duel('ninja', 200);
    w.addStrike('rock', h.x, h.z + dz, null);
    for (let i = 0; i < 70; i++) w.step([noCtl()]);
    return h.maxHp - h.hp;
  };
  assert.ok(hit(0) > 0);
  assert.equal(hit(25), 0);
});

test('two players casting on the same tick does not freeze either of them', () => {
  const w = new World(STAGE1, ['samurai', 'priest'], 1);
  w.step([press({ mag: true }), press({ mag: true })]);
  for (let i = 0; i < 400; i++) w.step([noCtl(), noCtl()]);
  assert.deepEqual(w.heroes.map((h) => h.st), ['free', 'free']);
  assert.deepEqual(w.heroes.map((h) => h.pots), [0, 1]);
});

test('mashing attack chains into a knockdown', () => {
  for (const id of ['samurai', 'ninja', 'priest'] as HeroId[]) {
    const { w, h, f } = duel(id);
    f.hp = f.maxHp = 500;
    let floored = false;
    for (let i = 0; i < 200 && !floored; i++) {
      w.step([press({ atk: i % 6 === 0 })]);
      floored = f.st === 'down';
    }
    assert.ok(floored, `${id} never floored the foe`);
    assert.equal(h.hp, h.maxHp);
  }
});

test('holding a direction after two hits throws the foe', () => {
  const { w, h, f } = duel('samurai', 26);
  f.hp = f.maxHp = 500;
  for (let i = 0; i < 160 && !h.stats.thrown; i++) w.step([press({ atk: i % 6 === 0, x: h.combo >= 2 ? 1 : 0 })]);
  assert.equal(h.stats.thrown, 1);
});

test('attack and jump together strike behind', () => {
  const { w, h, f } = duel('ninja', -24);
  h.dir = 1;
  w.step([press({ atk: true, jmp: true })]);
  for (let i = 0; i < 20; i++) w.step([noCtl()]);
  assert.ok(f.hp < f.maxHp);
});

test('foes knocked off the front of the bridge drown', () => {
  const { w, h, f } = duel('samurai');
  w.cam = 1340;
  h.x = 1500;
  h.z = 184;
  f.x = 1530;
  f.z = 188;
  w.damage(f, 1, 'heavy', h.x, h);
  for (let i = 0; i < 160; i++) w.step([noCtl()]);
  assert.equal(w.foes.length, 0);
  assert.equal(h.stats.kills, 1);
});

test('a riderless komainu can be mounted and breathes fire', () => {
  const { w, h, f } = duel('priest', 100);
  w.beasts.push({ x: h.x + 10, z: h.z, dir: 1, tone: 'jade', rider: null, anim: 'idle', fi: 0, ft: 0, atk: 0, falls: 0, flee: false, gone: false });
  w.step([press({ atk: true })]);
  assert.equal(h.st, 'ride');
  w.step([press({ atk: true })]);
  for (let i = 0; i < 40 && f.hp === f.maxHp; i++) {
    f.x = h.x + 70; // it would otherwise stroll out of the way
    f.z = h.z;
    w.step([noCtl()]);
  }
  assert.ok(f.hp < f.maxHp);
});

test('spells spend every pot and stronger tiers hurt more', () => {
  for (const id of ['samurai', 'ninja', 'priest'] as HeroId[]) {
    let last = 0;
    for (const pots of duel(id).h.hero!.tiers) {
      const { w, h, f } = duel(id, 90);
      f.hp = f.maxHp = 999;
      h.pots = pots;
      w.step([press({ mag: true })]);
      while (w.spell) w.step([noCtl()]);
      assert.equal(h.pots, 0);
      assert.ok(f.maxHp - f.hp > last, `${id} with ${pots} pots`);
      last = f.maxHp - f.hp;
    }
  }
});
