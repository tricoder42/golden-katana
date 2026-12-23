import { renderPose } from '../gfx/rig.ts';
import type { Sprite } from '../gfx/surface.ts';
import { COSTUMES } from './costumes.ts';
import type { CostumeId } from './costumes.ts';
import { ANIMS } from './poses.ts';

const cache = new Map<string, Sprite>();

/** Frames are rasterised on first use and then kept. */
export function fighterSprite(id: CostumeId, anim: string, frame: number): Sprite {
  const key = `${id}/${anim}/${frame}`;
  let s = cache.get(key);
  if (!s) cache.set(key, (s = renderPose(COSTUMES[id], ANIMS[id][anim].f[frame])));
  return s;
}

export function prewarm(id: CostumeId): void {
  for (const a in ANIMS[id]) ANIMS[id][a].f.forEach((_, i) => fighterSprite(id, a, i));
}
