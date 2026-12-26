import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BARS } from '../src/audio/audio.ts';
import type { Track } from '../src/audio/audio.ts';
import { SONGS } from '../src/audio/songs.ts';
import { textWidth } from '../src/gfx/font.ts';
import { noCtl } from '../src/game/input.ts';
import type { Ctl } from '../src/game/input.ts';
import { Music, Title, loadArt } from '../src/game/scenes.ts';
import type { Host, Scene } from '../src/game/scenes.ts';
import { TRACKS } from '../src/game/story.ts';

function open() {
  loadArt();
  const st = { songs: [] as (string | null)[], track: null as Track | null };
  const host: Host = { song: (s) => st.songs.push(s), cue() {}, duck() {}, prep() {}, track: () => st.track, muted: () => false };
  let sc: Scene = new Title(host);
  const press = (o: Partial<Ctl> = {}) => {
    sc = sc.update([{ ...noCtl(), ...o }, noCtl()]);
    sc = sc.update([noCtl(), noCtl()]);
  };
  press({ y: -1 }); // the last item
  press({ atk: true });
  assert.ok(sc instanceof Music);
  for (let i = 0; i < 6; i++) press();
  return { st, press, scene: () => sc };
}

test('the music player lists every song of the game once, and the names fit', () => {
  assert.deepEqual(TRACKS.map(([id]) => id).sort(), Object.keys(SONGS).sort());
  for (const [, name, from] of TRACKS) {
    assert.ok(textWidth(name) <= 112, name);
    assert.ok(textWidth(name, 2) <= 254, name);
    assert.ok(textWidth(from) <= 160, from);
  }
});

test('every song can be reached and played with the arrows', () => {
  const { st, press } = open();
  for (const [id] of TRACKS.slice(1)) {
    press({ y: 1 });
    press({ atk: true });
    assert.equal(st.songs.at(-1), id);
  }
  press({ y: 1 }); // round to the first
  press({ x: 1 }); // next column
  press({ atk: true });
  assert.equal(st.songs.at(-1), TRACKS[6][0]);
});

test('attack stops the song that plays, a finished song can be played again, jump goes back', () => {
  const { st, press, scene } = open();
  press({ atk: true });
  assert.equal(st.songs.at(-1), null, 'the title theme was playing');
  press({ y: -1 });
  press({ y: -1 }); // game over, which does not loop
  press({ atk: true });
  assert.equal(st.songs.at(-1), 'over');
  st.track = { at: 9, len: 9, done: true, bars: Array(BARS).fill(0) };
  press();
  assert.equal(st.songs.at(-1), null);
  st.track = null;
  press({ atk: true });
  assert.equal(st.songs.at(-1), 'over');
  press({ jmp: true });
  assert.ok(scene() instanceof Title);
  assert.equal(st.songs.at(-1), 'title');
});
