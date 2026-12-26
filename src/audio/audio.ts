import { SR } from './dsp.ts';
import type { Buf, Rendered } from './dsp.ts';
import { buildSfx } from './sfx.ts';
import type { SongId } from './songs.ts';

/** Cues that may stack up in a crowd are limited to one per few frames. */
const MIN_GAP = 0.045;
const MAX_SONGS = 7;

/** Bars in the music player's level display. */
export const BARS = 16;
/** The song that is sounding now, for the music player. */
export interface Track {
  /** seconds into the song, and its length */
  at: number;
  len: number;
  /** a song without a loop has reached its end */
  done: boolean;
  /** loudness from low to high pitch, 0 to 1 */
  bars: number[];
}

export class Sound {
  private ctx: AudioContext | null = null;
  private music!: GainNode;
  private fx!: GainNode;
  private master!: GainNode;
  private meter!: AnalyserNode;
  private started = 0;
  private worker: Worker;
  private songs = new Map<SongId, Promise<Rendered>>();
  private waiting = new Map<SongId, (r: Rendered) => void>();
  private buffers = new Map<string, AudioBuffer>();
  private raw: Record<string, Buf> = {};
  private last = new Map<string, number>();
  private src: AudioBufferSourceNode | null = null;
  private want: SongId | null = null;
  muted = false;

  constructor() {
    this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<Rendered & { id: SongId }>) => {
      this.waiting.get(e.data.id)?.(e.data);
    };
  }

  /** Build effects and queue every song; safe to call before any user gesture. */
  prepare(ids: SongId[]): void {
    this.raw = buildSfx();
    ids.forEach((i) => void this.load(i));
  }

  preload(ids: SongId[]): void {
    ids.forEach((i) => void this.load(i));
  }

  private load(id: SongId): Promise<Rendered> {
    let p = this.songs.get(id);
    if (p) {
      // most recently used last
      this.songs.delete(id);
      this.songs.set(id, p);
    } else {
      p = new Promise((ok) => this.waiting.set(id, ok));
      this.songs.set(id, p);
      this.worker.postMessage(id);
      // a rendered song is several megabytes: let the least recently used go
      for (const old of [...this.songs.keys()].slice(0, -MAX_SONGS))
        if (old !== this.want) {
          this.songs.delete(old);
          this.buffers.delete('song/' + old);
        }
    }
    return p;
  }

  /** Browsers only allow sound after a key press or click. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume();
      return;
    }
    const c = (this.ctx = new AudioContext());
    this.master = c.createGain();
    const comp = c.createDynamicsCompressor();
    this.master.connect(comp).connect(c.destination);
    this.master.gain.value = this.muted ? 0 : 0.85;
    this.music = c.createGain();
    this.music.gain.value = 0.5;
    this.music.connect(this.master);
    this.meter = c.createAnalyser();
    this.meter.fftSize = 2048;
    this.music.connect(this.meter);
    this.fx = c.createGain();
    this.fx.gain.value = 0.6;
    this.fx.connect(this.master);
    if (this.want) {
      const w = this.want;
      this.want = null;
      this.play(w);
    }
  }

  /** Be silent while the page is out of sight. */
  sleep(on: boolean): void {
    if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume());
  }

  private buffer(key: string, l: Buf, r?: Buf): AudioBuffer {
    let b = this.buffers.get(key);
    if (!b) {
      b = this.ctx!.createBuffer(r ? 2 : 1, l.length, SR);
      b.getChannelData(0).set(l);
      if (r) b.getChannelData(1).set(r);
      this.buffers.set(key, b);
    }
    return b;
  }

  play(id: SongId): void {
    if (this.want === id) return;
    this.want = id;
    if (!this.ctx) return;
    this.stopSource();
    void this.load(id).then((r) => {
      if (this.want !== id) return;
      this.stopSource();
      const s = this.ctx!.createBufferSource();
      s.buffer = this.buffer('song/' + id, r.l, r.r);
      s.loop = r.loop;
      s.connect(this.music);
      s.start();
      this.src = s;
      this.started = this.ctx!.currentTime;
    });
  }

  /** Null while nothing plays or the song is still being rendered. */
  track(): Track | null {
    const b = this.src?.buffer;
    if (!b) return null;
    const t = this.ctx!.currentTime - this.started;
    const loop = this.src!.loop;
    const f = new Uint8Array(this.meter.frequencyBinCount);
    this.meter.getByteFrequencyData(f);
    // equal steps in pitch from 60 Hz to 10 kHz
    const bin = (i: number) => (60 * (10000 / 60) ** (i / BARS) * this.meter.fftSize) / this.ctx!.sampleRate;
    const bars = Array.from({ length: BARS }, (_, i) => {
      const from = Math.floor(bin(i));
      return Math.max(...f.subarray(from, Math.max(from + 1, Math.floor(bin(i + 1))))) / 255;
    });
    return { at: loop ? t % b.duration : Math.min(t, b.duration), len: b.duration, done: !loop && t >= b.duration, bars };
  }

  stop(): void {
    this.want = null;
    this.stopSource();
  }

  private stopSource(): void {
    this.src?.stop();
    this.src = null;
  }

  duck(on: boolean): void {
    if (this.ctx) this.music.gain.setTargetAtTime(on ? 0.16 : 0.5, this.ctx.currentTime, 0.08);
  }

  cue(name: string): void {
    if (!this.ctx || !this.raw[name]) return;
    const now = this.ctx.currentTime;
    if (now - (this.last.get(name) ?? -1) < MIN_GAP) return;
    this.last.set(name, now);
    const s = this.ctx.createBufferSource();
    s.buffer = this.buffer(name, this.raw[name]);
    s.playbackRate.value = 0.95 + Math.random() * 0.1;
    s.connect(this.fx);
    s.start();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.value = this.muted ? 0 : 0.85;
    return this.muted;
  }
}
