// node tools/audio.ts : render every song to shots/audio/*.wav and report levels
import { mkdirSync, writeFileSync } from 'node:fs';
import { SR, render, trackLen } from '../src/audio/dsp.ts';
import { buildSfx } from '../src/audio/sfx.ts';
import { SONGS } from '../src/audio/songs.ts';
import type { Song } from '../src/audio/dsp.ts';
mkdirSync('shots/audio', { recursive: true });
for (const [id, s] of Object.entries(SONGS) as [string, Song][]) {
  const lens = s.tracks.map((t) => trackLen(t.notes));
  const t0 = performance.now();
  const r = render(s);
  const ms = performance.now() - t0;
  let peak = 0, sum = 0, nan = 0;
  for (const v of r.l) { peak = Math.max(peak, Math.abs(v)); sum += v * v; if (!Number.isFinite(v)) nan++; }
  console.log(id.padEnd(7), `${(r.l.length / SR).toFixed(1)}s peak ${peak.toFixed(2)} rms ${Math.sqrt(sum / r.l.length).toFixed(3)} nan ${nan} ${ms.toFixed(0)}ms`, new Set(lens).size === 1 ? 'aligned' : 'TRACK LENGTHS ' + s.tracks.map((t, i) => t.ins + '=' + lens[i] / 16));
  const w = Buffer.alloc(44 + r.l.length * 4);
  w.write('RIFF', 0); w.writeUInt32LE(36 + r.l.length * 4, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(2, 22);
  w.writeUInt32LE(SR, 24); w.writeUInt32LE(SR * 4, 28); w.writeUInt16LE(4, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(r.l.length * 4, 40);
  for (let i = 0; i < r.l.length; i++) { w.writeInt16LE(r.l[i] * 32000, 44 + i * 4); w.writeInt16LE(r.r[i] * 32000, 46 + i * 4); }
  writeFileSync(`shots/audio/${id}.wav`, w);
}
const fx = buildSfx();
for (const [k, b] of Object.entries(fx)) if (b.some((v) => !Number.isFinite(v)) || !b.some((v) => Math.abs(v) > 0.1)) console.log('BAD SFX', k);
console.log(Object.keys(fx).length, 'effects');
