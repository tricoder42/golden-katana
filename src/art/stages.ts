import { stage1 } from './stage1.ts';
import type { StageArt } from './stage1.ts';
import { stage2, stage3, stage4, stage5 } from './stages-a.ts';
import { arena, stage10, stage6, stage7, stage8, stage9 } from './stages-b.ts';

export type { StageArt };
const BUILD = [arena, stage1, stage2, stage3, stage4, stage5, stage6, stage7, stage8, stage9, stage10];
let now: { no: number; art: StageArt } | null = null;
let first: StageArt | null = null;
/** Only the stage being played is kept, plus the first one, which also backs the title. */
export function stageArt(no: number): StageArt {
  if (no === 1) return (first ??= stage1());
  if (now?.no !== no) now = { no, art: BUILD[no]() };
  return now.art;
}
