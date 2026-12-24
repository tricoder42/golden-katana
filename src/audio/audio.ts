import { SR } from './dsp.ts';
import type { Buf, Rendered } from './dsp.ts';
import { buildSfx } from './sfx.ts';
import type { SongId } from './songs.ts';

/** Cues that may stack up in a crowd are limited to one per few frames. */
const MIN_GAP = 0.045;
const MAX_SONGS = 7;

export class Sound {
  private ctx: AudioContext | null = null;
  private music!: GainNode;
  private fx!: GainNode;
  private master!: GainNode;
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
    });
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
