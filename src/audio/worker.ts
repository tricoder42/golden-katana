import { render } from './dsp.ts';
import { SONGS } from './songs.ts';
import type { SongId } from './songs.ts';

const scope = self as unknown as { onmessage: ((e: MessageEvent<SongId>) => void) | null; postMessage(m: unknown, t: Transferable[]): void };
scope.onmessage = (e) => {
  const r = render(SONGS[e.data]);
  scope.postMessage({ id: e.data, ...r }, [r.l.buffer, r.r.buffer]);
};
