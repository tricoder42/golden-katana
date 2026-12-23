// Themes for stages 2 to 10, the arena, the last bosses and the ending.
// Mostly in the "in" scale (d eb g a bb) and its transpositions; "yo" for the
// brighter places. One note is a sixteenth unless ':n' follows.
import type { Song } from './dsp.ts';

const rep = (s: string, n: number) => Array(n).fill(s).join(' | ');
const j = (...b: string[]) => b.join(' | ');
const REST = '-:16';
const arp = (...n: string[]) => [0, 1, 2, 1, 3, 2, 1, 2].map((i) => `${n[i]}:2`).join(' ');
const roll = (...n: string[]) => [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 2, 3, 2, 1].map((i) => n[i]).join(' ');
/** driving eighths with an octave kick */
const drive = (a: string, b: string) => `${a}!:2 ${a}:2 ${b}:2 ${a}:2 ${a}:2 ${a}:2 ${b}:2 ${a}:2`;
const gal = (a: string, b: string) => `${a}!:2 ${a} ${a} ${a}:2 ${b} ${a} ${a}:2 ${a} ${a} ${b}:2 ${a}:2`;
const hold = (...n: string[]) => n.map((x) => `${x}:16`).join(' | ');

// 2: bamboo. Sparse, uneasy, a prowling bass and answering plucks.
const grove: Song = {
  bpm: 118, loop: true,
  tracks: [
    { ins: 'bass', vol: 0.38, notes: j(rep('d2!:6 d2:2 a1:4 c2:4 | d2!:6 d2:2 eb2:4 c2:4', 4), rep('g1!:6 g1:2 d2:4 g1:4', 2), rep('bb1!:6 bb1:2 f2:4 bb1:4', 2), 'a1!:6 a1:2 e2:4 a1:4', 'a1!:6 a1:2 bb1:4 c2:4', 'd2!:6 d2:2 a1:4 d2:4', 'd2!:4 c2:4 bb1:4 a1:4') },
    { ins: 'koto', vol: 0.85, pan: -0.25, send: 0.4, notes: j(
      'd4!:2 -:2 a4 bb4 a4:2 -:4 g4:2 eb4:2', 'd4:4 -:4 eb4 g4 a4 bb4 a4:4', 'd5!:2 -:2 bb4 a4 g4:2 -:4 a4:2 bb4:2', 'g4:2 eb4:2 d4:4 -:8',
      'd4!:2 -:2 a4 bb4 a4:2 -:4 d5:2 eb5:2', 'g5!:4 eb5:2 d5:2 bb4:4 a4:4', 'eb5:2 d5:2 bb4:2 a4:2 g4:2 eb4:2 d4:4', 'd4 eb4 g4 a4 bb4 d5 eb5 g5 a5!:4 -:4',
      arp('g3', 'd4', 'g4', 'bb4'), arp('g3', 'eb4', 'g4', 'a4'), arp('bb3', 'd4', 'f4', 'bb4'), arp('bb3', 'd4', 'g4', 'bb4'),
      arp('a3', 'd4', 'eb4', 'a4'), arp('a3', 'eb4', 'g4', 'bb4'), 'a4!:2 bb4:2 a4:2 g4:2 eb4:2 g4:2 d4:4', '-:4 d5 bb4 a4 g4 eb4 d4 bb3 a3 d4:4') },
    { ins: 'kotoB', vol: 0.36, pan: 0.45, send: 0.5, notes: j(rep('-:4 d5:2 -:4 a4:2 -:4 | -:8 -:4 eb5:2 d5:2', 4), rep('-:6 g5:2 -:8', 8)) },
    { ins: 'shaku', vol: 0.5, pan: 0.2, send: 0.65, notes: j(rep(REST, 8), 'd5:10 eb5:2 d5:4', 'bb4:8 a4:8', 'f5:10 d5:2 bb4:4', 'g4:6 bb4:2 d5:8', 'eb5:8 d5:4 bb4:4', 'a4:12 bb4:4', 'a4:4 g4:4 eb4:4 g4:4', 'd4:14 -:2') },
    { ins: 'taiko', vol: 0.46, send: 0.2, notes: rep('x!:6 x:2 -:4 x:2 x:2 | x!:6 x x x!:4 -:4', 8) },
    { ins: 'shime', vol: 0.25, pan: -0.4, notes: rep('-:2 x x -:2 x:2 -:2 x x x:2 x:2', 16) },
    { ins: 'hat', vol: 0.15, pan: 0.4, notes: rep('x:4 x:4 x:4 x:2 x:2', 16) },
  ],
};

// 3: harbour. A swinging sailors' tune in the yo scale.
const sea: Song = {
  bpm: 128, loop: true,
  tracks: [
    { ins: 'bass', vol: 0.38, notes: j(rep('e2!:3 e2:3 b1:2 e2!:3 e2:3 d2:2', 4), rep('a1!:3 a1:3 e2:2 a1!:3 a1:3 b1:2', 2), rep('e2!:3 e2:3 b1:2 e2!:3 e2:3 d2:2', 2), rep('c2!:3 c2:3 g2:2 c2!:3 c2:3 c2:2 | d2!:3 d2:3 a2:2 d2!:3 d2:3 d2:2', 2), 'a1!:3 a1:3 e2:2 a1!:3 a1:3 a1:2', 'b1!:3 b1:3 f#2:2 b1!:3 b1:3 b1:2', 'e2!:3 e2:3 b1:2 e2!:3 e2:3 d2:2', 'e2!:4 d2:4 b1:4 b1:4') },
    { ins: 'shami', vol: 0.52, pan: -0.25, send: 0.2, notes: j(
      'e4!:3 g4:3 a4:2 b4:4 a4:2 g4:2', 'a4!:3 b4:3 d5:2 b4:4 -:4', 'e5!:3 d5:3 b4:2 a4:4 g4:2 a4:2', 'b4!:3 a4:3 g4:2 e4:4 -:4',
      'a4!:3 b4:3 d5:2 e5:4 d5:2 b4:2', 'a4!:3 g4:3 a4:2 b4:8', 'e5!:3 d5:3 b4:2 a4:4 g4:2 d4:2', 'e4!:4 e4 g4 a4 b4 e4:8',
      rep('c4 g4 c5 g4 c4 g4 c5 g4 c4 g4 c5 g4 c4 g4 c5 g4 | d4 a4 d5 a4 d4 a4 d5 a4 d4 a4 d5 a4 d4 a4 d5 a4', 2), 'a3 e4 a4 e4 a3 e4 a4 e4 a3 e4 a4 e4 a3 e4 a4 e4', 'b3 f#4 b4 f#4 b3 f#4 b4 f#4 b3 f#4 b4 f#4 b3 f#4 b4 f#4', 'e4!:2 g4 a4 b4:2 d5 e5 g5:2 e5 d5 b4:2 a4 g4', 'e4!:4 g4:2 a4:2 b4!:8') },
    { ins: 'brass', vol: 0.48, pan: 0.2, send: 0.35, notes: j(rep(REST, 8), 'g4!:6 a4:2 g4:4 e4:4', 'a4!:6 b4:2 d5:8', 'e5!:6 d5:2 b4:4 g4:4', 'a4!:12 -:4', 'e5!:4 d5:4 b4:4 a4:4', 'f#4!:4 a4:4 b4:8', 'e4!:14 -:2', REST) },
    { ins: 'koto', vol: 0.6, pan: 0.35, send: 0.35, notes: j(rep('-:8 b4 d5 e5 g5 e5:4 | -:16', 4), rep(arp('g3', 'c4', 'g4', 'c5') + ' | ' + arp('a3', 'd4', 'a4', 'd5'), 2), arp('a3', 'e4', 'a4', 'b4'), arp('b3', 'f#4', 'b4', 'd5'), 'e5!:2 d5 b4 a4:2 b4 d5 e5:2 g5 e5 d5:4', '-:16') },
    { ins: 'taiko', vol: 0.48, notes: rep('x!:3 x:3 x!:2 x:3 x:3 x!:2 | x!:3 x:3 x!:2 x!:2 x:2 x x x! x!', 8) },
    { ins: 'snare', vol: 0.27, pan: 0.1, notes: rep('-:4 x:4 -:4 x:4', 16) },
    { ins: 'kane', vol: 0.15, pan: 0.5, notes: rep('x:3 x:3 x:2 x:3 x:3 x:2', 16) },
  ],
};

// 4: the mountain. Broad, climbing, heroic.
const peak: Song = {
  bpm: 126, loop: true,
  tracks: [
    { ins: 'bass', vol: 0.37, notes: j(...'a a f f g g a a d d a a f g a a'.split(' ').map((k) => ({ a: gal('a1', 'a2'), f: gal('f1', 'f2'), g: gal('g1', 'g2'), d: gal('d2', 'd3') })[k]!)) },
    { ins: 'shaku', vol: 0.52, pan: 0.15, send: 0.5, notes: j('a4:6 b4:2 c5:4 e5:4', 'e5:10 -:2 c5:2 b4:2', 'a4:6 c5:2 f5:4 e5:4', 'c5:12 -:4', 'd5:6 e5:2 g5:4 e5:4', 'd5:8 b4:8', 'c5:4 b4:4 a4:4 e4:4', 'a4:14 -:2', rep(REST, 8)) },
    { ins: 'koto', vol: 0.8, pan: -0.25, send: 0.3, notes: j(
      arp('a3', 'e4', 'a4', 'c5'), arp('a3', 'e4', 'b4', 'c5'), arp('f3', 'c4', 'f4', 'a4'), arp('f3', 'c4', 'a4', 'c5'), arp('g3', 'd4', 'g4', 'b4'), arp('g3', 'd4', 'b4', 'd5'), arp('a3', 'e4', 'a4', 'c5'), 'a4 b4 c5 e5 f5 a5 b5 c6 b5:2 a5:2 e5:4',
      'f5!:3 e5 c5:2 b4:2 a4:4 b4:2 c5:2', 'e5!:6 f5:2 e5:4 c5:4', 'a5!:3 f5 e5:2 c5:2 b4:4 c5:2 e5:2', 'b4!:4 c5:4 a4:8', 'f5!:3 e5 c5:2 a4:2 f4:2 a4:2 c5:4', 'g5!:3 e5 d5:2 b4:2 g4:2 b4:2 d5:4', 'e5!:2 f5 e5 c5:2 b4:2 a4:2 b4 c5 b4:2 a4:2', 'e4 f4 a4 b4 c5 e5 f5 a5 e5!:8') },
    { ins: 'brass', vol: 0.45, pan: 0.2, send: 0.35, notes: j(rep(REST, 8), 'a3!:8 d4:8', 'e4!:12 d4:4', 'c4!:8 e4:8', 'a4!:12 -:4', 'f4!:8 a4:8', 'g4!:8 b4:8', 'c5!:6 b4:2 a4:8', 'a4!:12 -:4') },
    { ins: 'pad', vol: 0.26, send: 0.4, notes: hold('a3', 'a3', 'f3', 'f3', 'g3', 'g3', 'a3', 'a3', 'd3', 'd3', 'a3', 'a3', 'f3', 'g3', 'a3', 'a3') },
    { ins: 'taiko', vol: 0.48, notes: rep('x!:4 x:2 x:2 x!:4 x x x x', 16) },
    { ins: 'snare', vol: 0.28, notes: rep('-:4 x:4 -:4 x:4', 16) },
    { ins: 'shime', vol: 0.22, pan: -0.4, notes: rep('x:2 x x x:2 x x x:2 x x x x x x', 16) },
  ],
};

// 5: snow. Slow, cold, wide open.
const snow: Song = {
  bpm: 98, loop: true,
  tracks: [
    { ins: 'pad', vol: 0.36, send: 0.6, notes: hold('e3', 'f3', 'e3', 'c3', 'a3', 'f3', 'e3', 'e3') },
    { ins: 'koto', vol: 0.8, pan: -0.2, send: 0.55, notes: j('e5!:4 f5:2 e5:2 b4:4 a4:4', 'c5:3 b4 a4:4 f4:8', 'e5!:4 a5:2 f5:2 e5:4 b4:4', 'c5:2 b4:2 a4:4 e4:8', arp('a3', 'e4', 'a4', 'c5'), arp('f3', 'c4', 'a4', 'c5'), 'e5!:2 f5:2 a5:2 b5:2 a5:2 f5:2 e5:4', 'b4 c5 e5 f5 e5 c5 b4 a4 e4!:8') },
    { ins: 'kotoB', vol: 0.4, pan: 0.45, send: 0.6, notes: j(rep('-:6 b5:2 -:4 e5:4 | -:10 f5:2 -:4', 4)) },
    { ins: 'shaku', vol: 0.55, pan: 0.15, send: 0.7, notes: j(rep(REST, 2), 'e5:12 f5:4', 'e5:8 b4:8', 'c5:6 e5:2 a5:8', 'f5:10 e5:2 c5:4', 'b4:12 c5:4', 'a4:4 b4:10 -:2') },
    { ins: 'bass', vol: 0.38, notes: j('e2!:6 e2:2 b1:4 e2:4', 'f2!:6 f2:2 c2:4 f2:4', 'e2!:6 e2:2 b1:4 e2:4', 'c2!:6 c2:2 g1:4 b1:4', 'a1!:6 a1:2 e2:4 a1:4', 'f1!:6 f1:2 c2:4 f1:4', 'e2!:6 e2:2 b1:4 e2:4', 'e2!:4 f2:4 e2:4 b1:4') },
    { ins: 'taiko', vol: 0.5, send: 0.35, notes: rep('x!:8 x:2 x:2 x:4 | x!:8 x!:4 x x x x', 4) },
    { ins: 'shime', vol: 0.22, pan: 0.35, notes: rep('-:4 x:2 x x -:4 x:2 x:2', 8) },
    { ins: 'hat', vol: 0.17, pan: -0.35, notes: rep('x:2 x:2 x:2 x:2 x:2 x:2 x:2 x:2', 8) },
  ],
};

// 6: the festival. Fast shamisen, bells and claps.
const edo: Song = {
  bpm: 144, loop: true,
  tracks: [
    { ins: 'bass', vol: 0.37, notes: j(...'d d g d d d a d g g d d bb c d d'.split(' ').map((k) => ({ d: drive('d2', 'a2'), g: drive('g1', 'd2'), a: drive('a1', 'e2'), bb: drive('bb1', 'f2'), c: drive('c2', 'g2') })[k]!)) },
    { ins: 'shami', vol: 0.55, pan: -0.25, send: 0.15, notes: j(
      'd4!:2 d4 f4 g4:2 a4:2 c5:2 a4 g4 f4:2 g4:2', 'a4!:2 a4 g4 f4:2 d4:2 c4:2 d4:2 d4:4', 'g4!:2 g4 a4 c5:2 d5:2 f5:2 d5 c5 a4:2 c5:2', 'd5!:2 c5 a4 g4:2 a4:2 f4:2 g4 f4 d4:4',
      'd5!:2 d5 f5 d5:2 c5:2 a4:2 c5 a4 g4:2 a4:2', 'f4!:2 g4 a4 c5:2 a4:2 g4:2 f4:2 d4:4', 'e4!:2 g4 a4 c5:2 d5:2 e5:2 d5 c5 a4:2 g4:2', 'a4!:2 g4 f4 d4:2 c4:2 d4:8',
      rep('g3 d4 g4 d4 g3 d4 g4 d4 g3 d4 g4 d4 g3 d4 g4 d4', 2), rep('d4 a4 d5 a4 d4 a4 d5 a4 d4 a4 d5 a4 d4 a4 d5 a4', 2), 'bb3 f4 bb4 f4 bb3 f4 bb4 f4 bb3 f4 bb4 f4 bb3 f4 bb4 f4', 'c4 g4 c5 g4 c4 g4 c5 g4 c4 g4 c5 g4 c4 g4 c5 g4', 'd5!:2 c5 a4 g4:2 f4 g4 a4:2 g4 f4 d4:2 c4:2', 'd4!:4 a4:4 d5!:8') },
    { ins: 'shaku', vol: 0.5, pan: 0.2, send: 0.35, notes: j(rep(REST, 8), 'd5:6 c5:2 a4:4 g4:4', 'a4:4 c5:4 d5:8', 'f5:6 d5:2 c5:4 a4:4', 'd5:12 -:4', 'd5:4 f5:4 g5:4 f5:4', 'e5:6 d5:2 c5:4 g4:4', 'a4:4 c5:4 d5:8', 'd5:12 -:4') },
    { ins: 'koto', vol: 0.55, pan: 0.35, send: 0.3, notes: j(rep('-:4 a5:2 g5:2 -:4 f5:2 d5:2 | -:8 d5 f5 g5 a5 c6:4', 4), rep('-:4 d5:2 g5:2 -:4 a5:2 g5:2', 8)) },
    { ins: 'taiko', vol: 0.5, notes: rep('x!:2 x x x!:2 x:2 x!:2 x:2 x!:2 x x', 16) },
    { ins: 'kane', vol: 0.2, pan: 0.5, notes: rep('x!:2 x x x:2 x x x!:2 x x x:2 x:2', 16) },
    { ins: 'clap', vol: 0.25, pan: -0.45, notes: rep('-:4 x:4 -:4 x:2 x:2', 16) },
    { ins: 'shime', vol: 0.24, pan: 0.1, notes: rep('x x x x x x x x x x x x x x x x', 16) },
  ],
};

// 7: graves. Low, limping, dissonant.
const grave: Song = {
  bpm: 108, loop: true,
  tracks: [
    { ins: 'bass', vol: 0.42, notes: j(rep('c2!:4 c2:2 db2:2 c2:4 g1:4 | c2!:4 c2:2 eb2:2 db2:4 g1:4', 4), rep('f1!:4 f1:2 gb1:2 f1:4 c2:4', 2), rep('ab1!:4 ab1:2 g1:2 ab1:4 db2:4', 2)) },
    { ins: 'pad', vol: 0.38, send: 0.6, notes: hold('c3', 'db3', 'c3', 'db3', 'c3', 'ab3', 'g3', 'g3', 'f3', 'gb3', 'ab3', 'g3') },
    { ins: 'kotoB', vol: 0.5, pan: -0.3, send: 0.55, notes: j('c5!:2 db5:2 c5:2 g4:2 -:4 ab4:2 g4:2', '-:4 db5:2 c5:2 g4:4 -:4', 'c5!:2 db5:2 f5:2 db5:2 c5:4 ab4:2 g4:2', 'f4:2 g4:2 db4:4 c4:8', 'g5!:2 ab5:2 g5:2 db5:2 -:4 c5:2 db5:2', '-:4 g5:2 f5:2 db5:4 c5:4', 'ab5!:2 g5:2 f5:2 db5:2 c5:2 ab4:2 g4:2 f4:2', 'g4!:4 db4:4 c4:8', roll('f4', 'ab4', 'c5', 'db5'), roll('gb4', 'ab4', 'c5', 'db5'), roll('ab4', 'c5', 'db5', 'g5'), 'g5 f5 db5 c5 ab4 g4 f4 db4 c4!:8') },
    { ins: 'shaku', vol: 0.5, pan: 0.2, send: 0.7, notes: j(REST, REST, 'c5:10 db5:6', 'c5:4 g4:12', REST, 'g5:8 f5:4 db5:4', 'c5:12 db5:4', 'c5:14 -:2', 'f5:10 db5:2 c5:4', 'gb5:8 f5:8', 'ab5:6 g5:2 f5:4 db5:4', 'c5:14 -:2') },
    { ins: 'taiko', vol: 0.55, send: 0.4, notes: rep('x!:4 -:4 x:2 x:2 -:4 | x!:4 -:4 x!:4 x:2 x:2', 6) },
    { ins: 'kane', vol: 0.16, pan: 0.5, send: 0.5, notes: rep('x:16 | -:8 x:8', 6) },
    { ins: 'shime', vol: 0.2, pan: -0.4, notes: rep('-:6 x x -:4 x:2 x:2', 12) },
  ],
};

// 8: the volcano. Heavy unison riffs.
const FR = 'e3!:2 e3 e3 f3:2 e3:2 b3:2 e3 e3 bb3:2 a3:2';
const forge: Song = {
  bpm: 138, loop: true,
  tracks: [
    { ins: 'bass', vol: 0.42, notes: j(rep('e2!:2 e2 e2 f2:2 e2:2 b2:2 e2 e2 bb2:2 a2:2', 8), rep('c2!:2 c2 c2 c2:2 c2:2 g2:2 c2 c2 f2:2 e2:2', 2), rep('a1!:2 a1 a1 a1:2 a1:2 e2:2 a1 a1 f2:2 e2:2', 2), rep('f1!:2 f1 f1 f1:2 f1:2 c2:2 f1 f1 b1:2 c2:2', 2), rep('b1!:2 b1 b1 b1:2 b1:2 f2:2 b1 b1 e2:2 d2:2', 2)) },
    { ins: 'shami', vol: 0.5, pan: -0.3, notes: j(rep(FR, 8), rep('c4 g3 c4 g3 e4 g3 c4 g3 f4 g3 e4 g3 c4 g3 b3 g3', 2), rep('a3 e3 a3 e3 c4 e3 a3 e3 f4 e3 e4 e3 c4 e3 b3 e3', 2), rep('f3 c4 f4 c4 a3 c4 f4 c4 f3 c4 f4 c4 a3 c4 b3 c4', 2), rep('b3 f4 b4 f4 b3 f4 b4 f4 b3 f4 b4 f4 a3 e4 a4 e4', 2)) },
    { ins: 'brass', vol: 0.55, pan: 0.2, send: 0.35, notes: j(rep(REST, 2), 'e4!:8 f4:8', 'e4!:12 -:4', 'b4!:6 bb4:6 a4:4', 'f4!:4 a4:4 e4:8', 'e5!:6 f5:2 e5:4 b4:4', 'c5!:4 b4:4 e4:8', 'g4!:8 c5:8', 'e5!:6 d5:2 c5:8', 'a4!:8 c5:8', 'f5!:6 e5:2 c5:8', 'a4!:8 c5:8', 'f5!:8 e5:8', 'b4!:6 c5:2 d5:4 f5:4', 'e5!:12 -:4') },
    { ins: 'koto', vol: 0.62, pan: 0.35, send: 0.3, notes: j(rep('-:16 | -:8 e5 f5 b5 a5 f5 e5 c5 b4', 4), rep('e5 c5 g4 c5 e5 g5 e5 c5 e5 c5 g4 c5 e5:4', 2), rep('e5 c5 a4 c5 e5 a5 e5 c5 e5 c5 a4 c5 e5:4', 2), rep('f5 c5 a4 c5 f5 a5 f5 c5 f5 c5 a4 c5 f5:4', 2), 'b4 c5 d5 f5 b5:4 b4 c5 d5 f5 a5:4', 'b5 a5 f5 e5 c5 b4 a4 f4 e4!:8') },
    { ins: 'taiko', vol: 0.56, notes: rep('x!:2 x x x!:2 x:2 x!:2 x x x!:2 x!:2', 16) },
    { ins: 'snare', vol: 0.32, notes: rep('-:4 x:4 -:4 x:4', 16) },
    { ins: 'hat', vol: 0.2, pan: -0.4, notes: rep('x:2 x:2 x:2 x:2 x:2 x:2 x:2 x:2', 16) },
  ],
};

// 9 and 10: the castle. A minor march at speed.
const castle: Song = {
  bpm: 146, loop: true,
  tracks: [
    { ins: 'bass', vol: 0.38, notes: j(...'g g eb eb f f g d g g eb eb c d g g'.split(' ').map((k) => ({ g: gal('g1', 'g2'), eb: gal('eb2', 'eb3'), f: gal('f1', 'f2'), c: gal('c2', 'c3'), d: gal('d2', 'd3') })[k]!)) },
    { ins: 'brass', vol: 0.5, pan: 0.18, send: 0.32, notes: j('g3!:4 g3:2 bb3:2 d4:8', 'c4!:4 bb3:2 a3:2 g3:8', 'eb4!:4 eb4:2 g4:2 bb4:8', 'a4!:4 g4:2 eb4:2 d4:8', 'f4!:4 f4:2 a4:2 c5:8', 'd5!:4 c5:2 a4:2 f4:8', 'g4!:6 a4:2 bb4:8', 'a4!:12 -:4', rep(REST, 8)) },
    { ins: 'koto', vol: 0.85, pan: -0.25, send: 0.28, notes: j(
      rep('-:16 | -:8 d5 eb5 g5 a5 bb5:4', 3), rep(REST, 2),
      'd5!:2 eb5 d5 bb4:2 a4:2 g4:2 a4 bb4 d5:4', 'g5!:2 a5 g5 eb5:2 d5:2 bb4:2 a4 g4 d4:4', 'eb5!:2 g5 eb5 d5:2 bb4:2 g4:2 bb4 d5 eb5:4', 'bb5!:2 a5 g5 eb5:2 d5:2 eb5:2 g5:2 d5:4',
      'c5!:2 eb5 c5 g4:2 c5:2 eb5:2 g5 eb5 c5:4', 'd5!:2 eb5 d5 a4:2 d5:2 g5:2 a5 g5 d5:4', 'bb5 a5 g5 d5 a5 g5 d5 bb4 g5 d5 bb4 a4 d5 bb4 a4 g4', 'd4 eb4 g4 a4 bb4 d5 eb5 g5 g5!:8') },
    { ins: 'shami', vol: 0.4, pan: 0.35, notes: j(rep('g3 g3 d4 g3 g3 d4 g3 g3 g3 g3 d4 g3 eb4 d4 c4 a3', 8), rep('g3 g3 d4 g3 g3 d4 g3 g3 g3 g3 d4 g3 eb4 d4 c4 a3', 8)) },
    { ins: 'pad', vol: 0.28, send: 0.4, notes: hold('g3', 'g3', 'eb3', 'eb3', 'f3', 'f3', 'g3', 'd3', 'g3', 'g3', 'eb3', 'eb3', 'c3', 'd3', 'g3', 'g3') },
    { ins: 'taiko', vol: 0.52, notes: rep('x!:4 x:2 x:2 x!:2 x:2 x!:2 x x', 16) },
    { ins: 'snare', vol: 0.32, notes: rep('-:4 x:4 -:4 x:2 x x', 16) },
    { ins: 'shime', vol: 0.23, pan: -0.4, notes: rep('x x x x x x x x x x x x x x x x', 16) },
  ],
};

// The arena. Drums first; everything else answers them.
const arena: Song = {
  bpm: 140, loop: true,
  tracks: [
    { ins: 'taiko', vol: 0.6, send: 0.2, notes: j(rep('x!:2 x x x!:2 x x x!:2 x:2 x! x! x:2 | x!:2 x x x!:2 x x x! x x! x x!:4', 8)) },
    { ins: 'shime', vol: 0.28, pan: -0.4, notes: rep('x!:2 x x x:2 x x x!:2 x x x x x x', 16) },
    { ins: 'kane', vol: 0.15, pan: 0.5, notes: rep('x:4 x:4 x:4 x:4', 16) },
    { ins: 'clap', vol: 0.26, pan: 0.3, notes: rep('-:4 x:4 -:4 x:4', 16) },
    { ins: 'bass', vol: 0.4, notes: j(rep(drive('a1', 'a2'), 4), rep(drive('a1', 'a2') + ' | ' + drive('bb1', 'bb2'), 2), rep(drive('d2', 'd3'), 2), rep(drive('f1', 'f2'), 2), rep(drive('e2', 'e3'), 2), drive('a1', 'a2'), 'a1!:2 a1:2 bb1:2 bb1:2 d2:2 d2:2 e2:4') },
    { ins: 'shami', vol: 0.52, pan: -0.2, send: 0.15, notes: j(rep(REST, 2), rep('a3!:2 a3 bb3 d4:2 e4:2 a4!:2 e4 d4 bb3:2 a3:2', 2), 'a4!:2 bb4 a4 e4:2 d4:2 e4:4 a4:4', 'bb4!:2 a4 bb4 d5:2 bb4:2 a4:8', 'a4!:2 bb4 d5 e5:2 d5:2 bb4:4 a4:4', 'bb4!:2 a4 e4 d4:2 bb3:2 a3:8', rep('d4 a4 d5 a4 d4 a4 d5 a4 d4 a4 d5 a4 d4 a4 d5 a4', 2), rep('f4 a4 d5 a4 f4 a4 d5 a4 f4 a4 d5 a4 f4 a4 d5 a4', 2), rep('e4 bb4 e5 bb4 e4 bb4 e5 bb4 e4 bb4 e5 bb4 e4 bb4 e5 bb4', 2), 'a4!:2 bb4 a4 e4:2 d4:2 bb3:2 d4 e4 a4:4', 'a3 bb3 d4 e4 a4 bb4 d5 e5 a5!:8') },
    { ins: 'brass', vol: 0.5, pan: 0.2, send: 0.3, notes: j(rep(REST, 8), 'a4!:6 bb4:2 d5:8', 'e5!:4 d5:4 bb4:4 a4:4', 'f4!:6 a4:2 d5:8', 'a4!:12 -:4', 'e5!:6 f5:2 e5:4 bb4:4', 'd5!:4 bb4:4 a4:4 e4:4', 'a4!:12 -:4', REST) },
  ],
};

// The last bosses. Faster than anything else, climbing by half steps.
const KB = (r: string, s: string, f: string) => `${r}!:2 ${r} ${r} ${r}:2 ${s}:2 ${r}:2 ${r} ${r} ${f}:2 ${s}:2`;
const king: Song = {
  bpm: 164, loop: true,
  tracks: [
    { ins: 'bass', vol: 0.4, notes: j(rep(KB('c2', 'db2', 'g2'), 8), rep(KB('ab1', 'g1', 'eb2'), 2), rep(KB('bb1', 'ab1', 'f2'), 2), rep(KB('b1', 'c2', 'gb2'), 2), rep(KB('c2', 'db2', 'g2'), 2)) },
    { ins: 'shami', vol: 0.48, pan: -0.3, notes: j(rep('c4 c3 c4 c3 db4 c3 c4 c3 g4 c3 gb4 c3 db4 c3 c4 c3', 8), rep('ab3 eb4 ab4 eb4 ab3 eb4 ab4 eb4 ab3 eb4 g4 eb4 ab3 eb4 g4 eb4', 2), rep('bb3 f4 bb4 f4 bb3 f4 bb4 f4 bb3 f4 ab4 f4 bb3 f4 ab4 f4', 2), rep('b3 gb4 b4 gb4 b3 gb4 b4 gb4 b3 gb4 a4 gb4 b3 gb4 a4 gb4', 2), rep('c4 g4 c5 g4 db4 g4 db5 g4 c4 g4 c5 g4 db5 c5 g4 db4', 2)) },
    { ins: 'brass', vol: 0.56, pan: 0.2, send: 0.35, notes: j(rep(REST, 2), 'c4!:6 db4:6 g4:4', 'gb4!:6 f4:6 db4:4', 'c5!:6 db5:6 c5:4', 'ab4!:4 g4:4 f4:4 db4:4', 'g4!:6 ab4:6 c5:4', 'db5!:8 c5:8', 'eb5!:6 c5:2 ab4:8', 'g4!:6 ab4:2 c5:8', 'f5!:6 d5:2 bb4:8', 'ab4!:6 bb4:2 d5:8', 'gb5!:6 eb5:2 b4:8', 'a4!:4 b4:4 eb5:4 gb5:4', 'g5!:8 db5:8', 'c5!:12 -:4') },
    { ins: 'koto', vol: 0.8, pan: -0.1, send: 0.3, notes: j(rep('c5 db5 g5 ab5 g5 db5 c5 ab4 g4 ab4 c5 db5 c5:4 | -:16', 4), rep('ab5 g5 eb5 c5 ab4 c5 eb5 g5 ab5:4 g5:4', 2), rep('bb5 ab5 f5 d5 bb4 d5 f5 ab5 bb5:4 ab5:4', 2), rep('b5 a5 gb5 eb5 b4 eb5 gb5 a5 b5:4 a5:4', 2), 'c6 ab5 g5 db5 c5 ab4 g4 db4 c4 db4 g4 ab4 c5 db5 g5 ab5', 'c6!:4 g5:4 c5!:8') },
    { ins: 'pad', vol: 0.32, send: 0.4, notes: hold('c3', 'c3', 'db3', 'c3', 'c3', 'db3', 'c3', 'db3', 'ab3', 'ab3', 'bb3', 'bb3', 'b3', 'b3', 'c3', 'c3') },
    { ins: 'taiko', vol: 0.57, notes: rep('x!:2 x x x!:2 x x x!:2 x x x! x x! x', 16) },
    { ins: 'snare', vol: 0.33, notes: rep('-:4 x:4 -:4 x:3 x', 16) },
    { ins: 'shime', vol: 0.25, pan: 0.4, notes: rep('x x x x x x x x x x x x x x x x', 16) },
  ],
};

// Dawn after the last battle.
const ending: Song = {
  bpm: 92, loop: true,
  tracks: [
    { ins: 'koto', vol: 0.82, pan: -0.2, send: 0.5, notes: j(arp('g3', 'd4', 'g4', 'b4'), arp('e3', 'b3', 'g4', 'b4'), arp('c4', 'g4', 'c5', 'e5'), arp('d4', 'a4', 'd5', 'e5'), arp('g3', 'd4', 'b4', 'd5'), arp('e3', 'b3', 'g4', 'd5'), arp('a3', 'e4', 'a4', 'c5'), 'd4 e4 g4 a4 b4 d5 e5 g5 d5!:8',
      'b4!:4 d5:2 e5:2 g5:4 e5:4', 'd5:3 e5 d5:4 b4:8', 'e5!:4 g5:2 a5:2 b5:4 a5:4', 'g5:2 e5:2 d5:4 a4:8', 'b4!:4 d5:2 e5:2 g5:4 a5:4', 'b5:4 g5:4 e5:8', 'c5!:4 e5:4 d5:4 a4:4', 'g4!:4 b4:2 d5:2 g5:8') },
    { ins: 'shaku', vol: 0.56, pan: 0.15, send: 0.6, notes: j('d5:8 b4:4 d5:4', 'e5:10 d5:2 b4:4', 'g5:6 e5:2 d5:4 e5:4', 'd5:14 -:2', 'b4:4 d5:4 g5:8', 'g5:6 a5:2 b5:4 g5:4', 'e5:8 c5:4 e5:4', 'd5:14 -:2', rep(REST, 6), 'e5:8 d5:4 a4:4', 'g4:14 -:2') },
    { ins: 'pad', vol: 0.34, send: 0.5, notes: rep(hold('g3', 'e3', 'c3', 'd3', 'g3', 'e3', 'a3', 'd3'), 2) },
    { ins: 'bass', vol: 0.36, notes: rep(j('g1:8 d2:8', 'e2:8 b1:8', 'c2:8 g1:8', 'd2:8 a1:8', 'g1:8 d2:8', 'e2:8 b1:8', 'a1:8 e2:8', 'd2:8 d2:4 a1:4'), 2) },
    { ins: 'taiko', vol: 0.4, send: 0.4, notes: j(rep('x!:16', 7), 'x!:8 x:2 x:2 x x x x', rep('x!:8 x:4 x:2 x:2', 8)) },
    { ins: 'shime', vol: 0.2, pan: 0.35, notes: j(rep(REST, 8), rep('-:4 x:2 x x -:4 x:2 x:2', 8)) },
  ],
};

export const MORE = { grove, sea, peak, snow, edo, grave, forge, castle, arena, king, ending };
