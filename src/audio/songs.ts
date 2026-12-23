// Original themes in the Japanese "in" and "yo" scales over a driving
// late-80s arcade rhythm section.
import type { Song } from './dsp.ts';
import { MORE } from './songs2.ts';

const rep = (s: string, n: number) => Array(n).fill(s).join(' | ');
/** galloping bass bar on a root */
const gal = (a: string, up: string) => `${a}!:2 ${a} ${a} ${a}:2 ${up} ${a} ${a}:2 ${a} ${a} ${up}:2 ${a}:2`;
const G: Record<string, string> = {
  d: gal('d2', 'd3'), eb: gal('eb2', 'eb3'), bb: gal('bb1', 'bb2'), c: gal('c2', 'c3'), g: gal('g1', 'g2'), a: gal('a1', 'a2'),
};
const bars = (s: string) => s.split(' ').map((k) => G[k]).join(' | ');
const arp = (...n: string[]) => [0, 1, 2, 1, 3, 2, 1, 2].map((i) => `${n[i]}:2`).join(' ');

const stage: Song = {
  bpm: 134,
  loop: true,
  tracks: [
    // A (8) - A' (8) - B (8) - C (8)
    { ins: 'bass', vol: 0.36, notes: [bars('d d bb c d d eb d'), bars('d d bb c d eb c d'), bars('g g d d eb eb a a'), bars('d d bb bb c c a a')].join(' | ') },
    {
      ins: 'koto', vol: 0.93, pan: -0.25, send: 0.3,
      notes: [
        // A
        'a4!:3 bb4 a4:2 g4:2 d4:4 eb4:2 d4:2', 'd4:2 g4:2 a4:2 bb4:2 a4!:6 -:2', 'd5!:3 eb5 d5:2 bb4:2 a4:2 bb4:2 g4:4', 'a4:2 g4:2 eb4:2 g4:2 c4:2 eb4:2 g4:4',
        'a4!:3 bb4 a4:2 g4:2 d4:4 eb4:2 d4:2', 'd4:2 g4:2 a4:2 d5:2 eb5!:4 d5:4', 'g5!:3 eb5 d5:2 bb4:2 a4:2 g4:2 eb4:4', 'd4!:6 -:2 d4 eb4 g4 a4 bb4 d5 eb5 g5',
        // A' an octave of ornament
        'a5!:3 bb5 a5:2 g5:2 d5:4 eb5:2 d5:2', 'a4 bb4 a4 g4 a4 bb4 d5 eb5 d5!:6 -:2', 'd5!:3 eb5 d5:2 bb4:2 a4:2 bb4:2 d5:4', 'c5:2 g4:2 c5:2 eb5:2 g5!:4 eb5:4',
        'a5!:3 bb5 a5:2 g5:2 d5:2 eb5:2 g5:4', 'bb5 a5 g5 eb5 g5 eb5 d5 bb4 eb5!:4 g4:4', 'c5:2 eb5:2 g5:2 eb5:2 c5:2 bb4:2 g4:4', 'd5!:4 a4:4 d4!:8',
        // B arpeggios below the flute
        arp('g3', 'd4', 'g4', 'bb4'), arp('g3', 'd4', 'a4', 'bb4'), arp('d4', 'a4', 'd5', 'eb5'), arp('d4', 'a4', 'd5', 'g5'),
        arp('eb4', 'g4', 'bb4', 'd5'), arp('eb4', 'g4', 'bb4', 'eb5'), arp('a3', 'eb4', 'a4', 'bb4'), 'a3 bb3 d4 eb4 g4 a4 bb4 d5 eb5 g5 a5 bb5 a5!:4',
        // C answers the brass
        '-:8 a5 g5 eb5 d5 bb4 a4 g4 eb4', '-:8 d4 eb4 g4 a4 bb4 d5 eb5 g5', '-:8 bb5 a5 g5 eb5 d5 bb4 a4 g4', '-:8 g4 a4 bb4 d5 eb5:4',
        '-:8 c5 eb5 g5 eb5 c5 g4 eb4 c4', '-:8 eb4 g4 c5 eb5 g5:4', '-:8 a5:2 bb5:2 a5:2 g5:2', 'eb5!:2 d5:2 bb4:2 a4:2 g4:2 eb4:2 d4!:4',
      ].join(' | '),
    },
    {
      ins: 'shaku', vol: 0.5, pan: 0.2, send: 0.5,
      notes: [rep('-:16', 16), 'd5:12 eb5:2 d5:2', 'bb4:10 a4:2 g4:4', 'a4:12 g4:2 a4:2', 'd4:14 -:2', 'd5:8 g5:8', 'eb5:10 d5:2 bb4:4', 'a4:6 bb4:2 a4:4 g4:4', 'a4:14 -:2', rep('-:16', 8)].join(' | '),
    },
    {
      ins: 'brass', vol: 0.43, pan: 0.15, send: 0.3,
      notes: [
        rep('-:16', 8), 'd3:6 d3:2 a3:8', 'd3:6 d3:2 g3:8', 'bb3:12 a3:4', 'g3:12 -:4', 'd3:6 d3:2 a3:8', 'eb4:12 d4:4', 'c4:8 g3:8', 'd4:14 -:2', rep('-:16', 8),
        'd4!:3 d4:3 a4:4 g4:2 a4:4', 'bb4!:3 a4:3 g4:4 eb4:6', 'd4!:3 d4:3 bb4:4 a4:2 bb4:4', 'd5!:3 bb4:3 a4:4 g4:6',
        'c5!:3 c5:3 g4:4 a4:2 bb4:4', 'c5!:3 d5:3 eb5:4 d5:6', 'a4!:3 bb4:3 a4:4 g4:2 eb4:4', 'a4!:12 -:4',
      ].join(' | '),
    },
    { ins: 'taiko', vol: 0.46, notes: rep('x!:4 -:2 x:2 x!:4 -:2 x x | x!:4 -:2 x:2 x!:2 x:2 x!:2 x x', 16) },
    { ins: 'snare', vol: 0.3, pan: 0.1, notes: rep('-:4 x:4 -:4 x:4', 32) },
    { ins: 'shime', vol: 0.24, pan: -0.4, notes: rep('x:2 x x x:2 x x x:2 x x x x x x', 32) },
    { ins: 'hat', vol: 0.2, pan: 0.4, notes: rep('x:2 x:2 x:2 x:2 x:2 x:2 x:2 x:2', 32) },
    { ins: 'kane', vol: 0.12, pan: 0.5, notes: rep('x:16 | -:16 | -:16 | -:12 x:4', 8) },
  ],
};

const bossRiff = 'd3!:2 d3 d3 eb3:2 d3:2 g3:2 d3 d3 a3:2 ab3:2';
const boss: Song = {
  bpm: 152,
  loop: true,
  tracks: [
    { ins: 'bass', vol: 0.38, notes: [rep('d2!:2 d2 d2 eb2:2 d2:2 d2:2 d2 d2 c2:2 eb2:2', 8), rep('g1!:2 g1 g1 ab1:2 g1:2 g1:2 g1 g1 f1:2 ab1:2', 4), rep('a1!:2 a1 a1 bb1:2 a1:2 a1:2 a1 a1 g1:2 bb1:2', 4)].join(' | ') },
    { ins: 'shami', vol: 0.5, pan: -0.3, notes: [rep(bossRiff, 8), rep('g3!:2 g3 g3 ab3:2 g3:2 c4:2 g3 g3 d4:2 db4:2', 4), rep('a3!:2 a3 a3 bb3:2 a3:2 d4:2 a3 a3 e4:2 eb4:2', 4)].join(' | ') },
    {
      ins: 'brass', vol: 0.53, pan: 0.2, send: 0.35,
      notes: [rep('-:16', 4), 'd4!:6 eb4:6 d4:4', 'a4!:6 ab4:6 g4:4', 'd4!:6 eb4:6 g4:4', 'ab4!:4 g4:4 eb4:4 d4:4', 'g4!:6 ab4:6 g4:4', 'd5!:6 db5:6 c5:4', 'g4!:6 ab4:6 c5:4', 'db5!:4 c5:4 ab4:4 g4:4', 'a4!:8 bb4:8', 'd5!:8 eb5:8', 'e5!:4 eb5:4 d5:4 bb4:4', 'a4!:12 -:4'].join(' | '),
    },
    {
      ins: 'koto', vol: 0.78, pan: -0.1, send: 0.3,
      notes: [rep('d5 eb5 d5 a4 d5 eb5 g5 eb5 d5 a4 ab4 g4 eb4 d4 eb4 g4 | -:16', 4), rep('g5 ab5 g5 d5 c5 ab4 g4 ab4 c5 d5 g5 ab5 g5:4', 4), 'a4 bb4 d5 eb5 a5:4 a4 bb4 d5 eb5 bb5:4', 'a5 bb5 a5 eb5 d5 bb4 a4 g4 a4:8', 'a4 bb4 d5 eb5 a5:4 g5 a5 bb5 a5 d5:4', 'bb5 a5 g5 eb5 d5 bb4 a4 g4 eb4 d4 bb3 a3 a4!:4'].join(' | '),
    },
    { ins: 'pad', vol: 0.3, send: 0.4, notes: [rep('d3:16 | d3:16 | eb3:16 | d3:16', 2), 'g3:16 | g3:16 | ab3:16 | g3:16', 'a3:16 | bb3:16 | a3:16 | a3:16'].join(' | ') },
    { ins: 'taiko', vol: 0.53, notes: rep('x!:2 x x x!:2 x:2 x!:2 x x x!:2 x x', 16) },
    { ins: 'snare', vol: 0.32, notes: rep('-:4 x:4 -:4 x:3 x', 16) },
    { ins: 'shime', vol: 0.26, pan: 0.4, notes: rep('x x x x x x x x x x x x x x x x', 16) },
  ],
};

const title: Song = {
  bpm: 84,
  loop: true,
  tracks: [
    {
      ins: 'koto', vol: 0.84, pan: -0.15, send: 0.5,
      notes: [
        'd4!:4 a4:4 bb4:2 a4:2 g4:4', 'eb4:3 g4 a4:4 d4:8', 'd5!:4 eb5:2 d5:2 bb4:4 a4:4', 'g4 a4 bb4 d5 eb5:4 d5!:8',
        arp('d3', 'a3', 'd4', 'eb4'), arp('eb3', 'bb3', 'd4', 'g4'), arp('g3', 'd4', 'g4', 'a4'), arp('a3', 'd4', 'a4', 'bb4'),
        arp('bb3', 'd4', 'a4', 'd5'), arp('g3', 'd4', 'bb4', 'd5'), arp('eb3', 'bb3', 'g4', 'bb4'), 'd3 a3 d4 eb4 g4 a4 bb4 d5 eb5 g5 a5 bb5 d5!:4',
      ].join(' | '),
    },
    { ins: 'kotoB', vol: 0.4, pan: 0.35, send: 0.5, notes: ['-:16', '-:12 a4:4', '-:16', '-:12 d5:4', rep('-:16', 8)].join(' | ') },
    { ins: 'shaku', vol: 0.55, pan: 0.15, send: 0.6, notes: [rep('-:16', 4), 'a4:10 bb4:2 a4:4', 'g4:8 eb4:8', 'd4:4 g4:4 a4:8', 'd5:10 eb5:2 d5:4', 'bb4:12 a4:4', 'g4:4 bb4:4 d5:8', 'eb5:8 d5:4 bb4:4', 'a4:14 -:2'].join(' | ') },
    { ins: 'bass', vol: 0.4, notes: [rep('-:16', 4), 'd2:12 d2:4', 'eb2:12 eb2:4', 'g1:12 g1:4', 'a1:12 a1:4', 'bb1:12 bb1:4', 'g1:12 g1:4', 'eb2:12 eb2:4', 'd2:16'].join(' | ') },
    { ins: 'pad', vol: 0.32, send: 0.5, notes: [rep('d3:16', 4), 'd3:16', 'eb3:16', 'g3:16', 'a3:16', 'bb3:16', 'g3:16', 'eb3:16', 'd3:16'].join(' | ') },
    { ins: 'taiko', vol: 0.49, send: 0.4, notes: ['x!:16', '-:16', 'x!:16', '-:8 x:2 x:2 x x x x', rep('x!:6 x:2 x!:4 -:4', 7), 'x!:4 x:4 x x x x x! x! x! x!'].join(' | ') },
  ],
};

const select: Song = {
  bpm: 112,
  loop: true,
  tracks: [
    { ins: 'koto', vol: 0.77, pan: -0.2, send: 0.3, notes: ['d4!:2 a4:2 d5:2 a4:2 eb5:2 d5:2 a4:2 g4:2', 'd4!:2 g4:2 bb4:2 g4:2 d5:2 bb4:2 a4:2 g4:2', 'bb3!:2 g4:2 bb4:2 g4:2 eb5:2 d5:2 bb4:2 g4:2', 'a3!:2 eb4:2 a4:2 bb4:2 a4:2 g4:2 eb4:2 d4:2'].join(' | ') },
    { ins: 'bass', vol: 0.36, notes: 'd2:6 d2:2 a2:4 d2:4 | g1:6 g1:2 d2:4 g1:4 | eb2:6 eb2:2 bb1:4 eb2:4 | a1:6 a1:2 a1:4 a1:4' },
    { ins: 'taiko', vol: 0.45, notes: rep('x!:6 x:2 x!:4 x:2 x:2', 4) },
    { ins: 'shime', vol: 0.28, pan: 0.3, notes: rep('-:2 x:2 -:2 x x -:2 x:2 x x x x', 4) },
  ],
};

const camp: Song = {
  bpm: 100,
  loop: true,
  tracks: [
    { ins: 'koto', vol: 0.77, pan: -0.2, send: 0.4, notes: ['e4:2 g4:2 a4:4 b4:2 a4:2 g4:4', 'a4:2 b4:2 d5:4 b4:4 a4:4', 'e5:2 d5:2 b4:4 a4:2 b4:2 g4:4', 'e4:2 g4:2 a4:2 g4:2 e4:4 d4:4', 'e4:2 g4:2 a4:4 b4:2 d5:2 e5:4', 'g5:2 e5:2 d5:4 b4:4 d5:4', 'b4:2 a4:2 g4:2 a4:2 b4:4 g4:4', 'a4:4 g4:2 e4:2 e4:8'].join(' | ') },
    { ins: 'shami', vol: 0.3, pan: 0.3, notes: rep('-:4 e3:2 b3:2 -:4 e3:2 b3:2 | -:4 a3:2 e4:2 -:4 a3:2 e4:2', 4) },
    { ins: 'bass', vol: 0.29, notes: rep('e2:4 -:4 b1:4 -:4 | a1:4 -:4 e2:4 -:4', 4) },
    { ins: 'clap', vol: 0.22, pan: 0.4, notes: rep('-:4 x:4 -:4 x:2 x:2', 8) },
    { ins: 'shime', vol: 0.26, notes: rep('x:4 -:2 x:2 x:4 -:4', 8) },
  ],
};

const clear: Song = {
  bpm: 126,
  loop: false,
  tracks: [
    { ins: 'brass', vol: 0.5, send: 0.4, notes: 'd4!:3 d4 d4:2 g4:2 a4!:4 bb4:2 a4:2 | d5!:4 eb5:4 d5!:12' },
    { ins: 'koto', vol: 0.6, pan: -0.3, send: 0.5, notes: 'd4:4 g4:4 a4:4 bb4:2 a4:2 | d4 eb4 g4 a4 bb4 d5 eb5 g5 a5!:4 d5:8' },
    { ins: 'bass', vol: 0.6, notes: 'd2:8 g1:4 a1:4 | bb1:4 c2:4 d2!:12' },
    { ins: 'taiko', vol: 0.8, send: 0.4, notes: 'x!:4 x!:4 x!:4 x:2 x:2 | x!:4 x!:4 x! x x x x!:8' },
  ],
};

const over: Song = {
  bpm: 66,
  loop: false,
  tracks: [
    { ins: 'shaku', vol: 0.6, send: 0.7, notes: 'a4:6 bb4:2 a4:4 g4:4 | eb4:6 d4:10' },
    { ins: 'koto', vol: 0.5, send: 0.6, notes: 'd3:4 a3:4 eb4:4 d4:4 | bb3:4 a3:2 g3:2 d3:8' },
    { ins: 'taiko', vol: 0.6, send: 0.5, notes: 'x!:16 | -:8 x!:8' },
  ],
};

export const SONGS = { title, select, stage, boss, camp, clear, over, ...MORE } satisfies Record<string, Song>;
export type SongId = keyof typeof SONGS;
