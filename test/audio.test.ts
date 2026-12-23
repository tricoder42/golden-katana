import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SR, hz, trackLen, voice } from '../src/audio/dsp.ts';
import type { Buf, Ins } from '../src/audio/dsp.ts';
import { SONGS } from '../src/audio/songs.ts';

/** Fundamental near `f` by the best autocorrelation lag, with parabolic refinement over many periods. */
function pitch(b: Buf, f: number): number {
  const from = Math.floor(0.3 * SR);
  const k = Math.max(4, Math.floor(f / 30));
  const N = (SR / f) * k;
  const at = (lag: number) => {
    let s = 0;
    for (let i = from; i < from + 6000; i++) s += b[i] * b[i + lag];
    return s;
  };
  let best = 0;
  let bv = -Infinity;
  const span = (N / k) * 0.4;
  for (let l = Math.floor(N - span); l <= N + span; l++) {
    const v = at(l);
    if (v > bv) [bv, best] = [v, l];
  }
  const [a, c] = [at(best - 1), at(best + 1)];
  return (SR * k) / (best + (a - c) / (2 * (a - 2 * bv + c)));
}

test('strings are in tune across the koto range', () => {
  for (const n of ['d3', 'a3', 'd4', 'a4', 'd5', 'g5', 'bb5']) {
    const f = hz(n);
    const cents = 1200 * Math.log2(pitch(voice('koto' as Ins, f, 1), f) / f);
    assert.ok(Math.abs(cents) < 8, `${n} is ${cents.toFixed(1)} cents off`);
  }
});

test('all tracks of a song have the same length', () => {
  for (const [id, s] of Object.entries(SONGS)) {
    const l = new Set(s.tracks.map((t) => trackLen(t.notes)));
    assert.equal(l.size, 1, id);
    if (s.loop) assert.equal([...l][0] % 16, 0, `${id} loops on a whole bar`);
  }
});

test('every bar of every looping song is exactly one bar long', () => {
  for (const [id, s] of Object.entries(SONGS))
    if (s.loop) s.tracks.forEach((t) => t.notes.split('|').forEach((b, i) => assert.equal(trackLen(b), 16, `${id} ${t.ins} bar ${i + 1}`)));
});
