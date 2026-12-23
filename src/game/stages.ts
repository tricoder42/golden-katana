import type { BeastTone } from '../art/creatures.ts';
import { BRIDGE, S1_LEN } from '../art/stage1.ts';
import { VW } from '../art/scenery.ts';
import { S2, S3, S4, S5 } from '../art/stages-a.ts';
import type { Gap } from '../art/stages-a.ts';
import { S6, S7, S8, S9, S10 } from '../art/stages-b.ts';
import type { SongId } from '../audio/songs.ts';
import type { FoeId } from './defs.ts';
import type { StrikeKind } from './world.ts';

export interface Spawn {
  foe: FoeId;
  side: 'L' | 'R';
  z: number;
  delay?: number;
  ride?: BeastTone;
  /** only appears with two players */
  coop?: boolean;
}
export interface Wave {
  /** camera stops here until every group is beaten */
  cam: number;
  groups: Spawn[][];
  /** a thief crosses as the wave starts, carrying pots or food */
  thief?: 'pots' | 'food';
  /** boss music, when it is not the usual one */
  song?: SongId;
}
export interface StageDef {
  no: number;
  name: string;
  sub: string;
  len: number;
  waves: Wave[];
  /** camera positions at which a thief runs through */
  thieves: number[];
  zone(x: number): [number, number];
  /** true where a body that goes over the front edge drops into water */
  water(x: number): boolean;
  /** what waits below that edge */
  pit?: 'water' | 'void' | 'lava';
  /** things that keep falling from above during fights in a stretch of the stage */
  hazard?: { k: StrikeKind; every: number; x0: number; x1: number };
  /** health multiplier for ordinary foes */
  tough?: number;
  arena?: boolean;
  song: SongId;
}

export const STAGE1: StageDef = {
  no: 1,
  song: 'stage',
  name: 'THE ROAD OF PINES',
  sub: 'TOKAIDO, DAYBREAK',
  len: S1_LEN,
  zone: (x) => (x > BRIDGE.x0 - 4 && x < BRIDGE.x1 + 4 ? [BRIDGE.z0, BRIDGE.z1] : [136, 206]),
  water: (x) => x > BRIDGE.x0 - 4 && x < BRIDGE.x1 + 4,
  thieves: [260, 720, 1240, 1800],
  waves: [
    {
      cam: 90,
      groups: [
        [{ foe: 'ashigaru', side: 'R', z: 160 }, { foe: 'ashigaru', side: 'R', z: 190, delay: 30 }, { foe: 'ashigaru', side: 'L', z: 180, delay: 70, coop: true }],
        [{ foe: 'ronin', side: 'R', z: 170 }, { foe: 'ashigaru', side: 'L', z: 185, delay: 50 }, { foe: 'ronin', side: 'L', z: 150, delay: 60, coop: true }],
      ],
    },
    {
      cam: 440,
      groups: [
        [{ foe: 'ashigaru2', side: 'R', z: 168, ride: 'jade' }, { foe: 'ashigaru', side: 'R', z: 192, delay: 60 }, { foe: 'ashigaru', side: 'L', z: 150, delay: 60, coop: true }],
        [{ foe: 'ronin', side: 'L', z: 160 }, { foe: 'ronin', side: 'R', z: 185, delay: 40 }, { foe: 'ashigaru2', side: 'R', z: 150, coop: true }],
      ],
    },
    {
      cam: 880,
      groups: [
        [{ foe: 'ronin', side: 'R', z: 150 }, { foe: 'ashigaru', side: 'R', z: 195 }, { foe: 'ashigaru', side: 'L', z: 170, delay: 80 }, { foe: 'ronin', side: 'L', z: 190, delay: 90, coop: true }],
        [{ foe: 'oni', side: 'R', z: 170 }, { foe: 'ashigaru', side: 'L', z: 185, delay: 90 }, { foe: 'ronin', side: 'R', z: 150, delay: 60, coop: true }],
      ],
    },
    {
      cam: 1338,
      groups: [
        [{ foe: 'ashigaru2', side: 'R', z: 158 }, { foe: 'ashigaru2', side: 'R', z: 182, delay: 25 }, { foe: 'ashigaru', side: 'L', z: 170, delay: 90, coop: true }],
        [{ foe: 'ronin2', side: 'R', z: 170 }, { foe: 'ashigaru', side: 'L', z: 180, delay: 40 }, { foe: 'ashigaru', side: 'R', z: 155, delay: 80 }, { foe: 'ronin', side: 'L', z: 160, delay: 60, coop: true }],
      ],
    },
    {
      cam: 1862,
      groups: [
        [{ foe: 'ronin2', side: 'R', z: 165, ride: 'red' }, { foe: 'ashigaru2', side: 'L', z: 190, delay: 40 }, { foe: 'ashigaru2', side: 'R', z: 150, delay: 40, coop: true }],
        [{ foe: 'oni2', side: 'R', z: 175 }, { foe: 'ronin', side: 'L', z: 160, delay: 70 }, { foe: 'ronin2', side: 'L', z: 190, delay: 90, coop: true }],
      ],
    },
    {
      cam: S1_LEN - VW,
      groups: [[{ foe: 'boss', side: 'R', z: 172 }, { foe: 'ashigaru2', side: 'R', z: 150, delay: 120 }, { foe: 'ashigaru2', side: 'L', z: 195, delay: 160, coop: true }]],
    },
  ],
};

// ---------------------------------------------------------------- shorthand
/** 'ronin R160, oni:red L180+60 c' : foe[:mount] side+depth[+delay] [c = co-op only] */
function g(s: string): Spawn[] {
  return s.split(', ').map((t) => {
    const m = /^(\w+)(?::(\w+))? ([LR])(\d+)(?:\+(\d+))?( c)?$/.exec(t);
    if (!m) throw new Error(`bad spawn "${t}"`);
    return { foe: m[1] as FoeId, ride: m[2] as BeastTone | undefined, side: m[3] as 'L' | 'R', z: Number(m[4]), delay: Number(m[5] ?? 0), coop: !!m[6] };
  });
}
const wave = (cam: number, ...groups: string[]): Wave => ({ cam, groups: groups.map(g) });
const across = (gaps: Gap[], z: [number, number] = [136, 206]) => {
  const at = (x: number) => gaps.find((q) => x > q.x0 - 4 && x < q.x1 + 4);
  return {
    zone(x: number): [number, number] {
      const q = at(x);
      return q ? [q.z0, q.z1] : z;
    },
    water: (x: number) => !!at(x),
  };
};

const STAGE2: StageDef = {
  no: 2, song: 'grove', name: 'THE BAMBOO SEA', sub: 'WHERE THE SHADOWS HAVE BLADES', len: S2.len, pit: 'void', ...across([S2.gorge]),
  thieves: [220, 700, 1130, 1760],
  waves: [
    wave(80, 'ashigaru R160, ashigaru2 R190+30, ashigaru L170+70 c', 'shinobi R165, shinobi L185+40, ronin R150+60 c'),
    wave(470, 'archer R150, ronin R180, ashigaru2 L170+60, archer R195+40 c', 'shinobi L160, ronin R175+30, shinobi R190+50 c'),
    wave(860, 'ronin2 R165, archer R185+20, archer L150+60, shinobi R170+40 c', 'shinobi R160, shinobi L180, ashigaru2 R195+50, ronin L150+60 c'),
    wave(1370, 'ashigaru2 R158, ashigaru2 R178+30, archer R168+60, shinobi L165+60 c', 'ronin2:red R168, shinobi L175+50, shinobi R155+60 c'),
    wave(1790, 'oni R170, shinobi L160+50, archer R190+30, ronin2 L185+60 c', 'shinobi R150, shinobi R190+20, ronin2 L170+50, shinobi L160+80 c'),
    wave(S2.len - VW, 'kagemaru R172, shinobi L190+200 c'),
  ],
};
const STAGE3: StageDef = {
  no: 3, song: 'sea', name: 'THE BLACK SHIP', sub: 'EDO BAY, SUNSET', len: S3.len, pit: 'water',
  zone: (x) => (x > S3.ship ? [143, 195] : x > S3.pier.x0 - 4 ? [S3.pier.z0, S3.pier.z1] : [137, 206]),
  water: (x) => x > S3.pier.x0 - 4,
  thieves: [180, 760, 1420, 1950],
  waves: [
    wave(60, 'ronin R160, ashigaru2 R190+30, ashigaru2 L170+60 c', 'ronin2 R165, ashigaru2 L185+40, archer R150+40, ronin L160+70 c'),
    wave(470, 'ashigaru2 R155, ashigaru2 R180+20, archer R168+50, ronin L165+70 c', 'oni R168, ronin L175+60, ashigaru2 R155+60 c'),
    wave(840, 'ronin2:jade R168, ronin R155+60, ronin2 L180+60 c', 'ronin R158, ronin2 L178+30, archer R170+50, archer L160+80 c'),
    wave(1230, 'ronin2 R160, ronin2 R185+30, archer R172+60, ashigaru2 L165+60 c', 'oni R170, archer L155+60, ashigaru2 R185+40, oni L180+90 c'),
    wave(1700, 'shinobi L155, shinobi R185+20, ronin2 R168+40, shinobi R160+60 c', 'oni2 R170, ronin L180+50, archer R155+70, ronin2 L160+80 c'),
    wave(S3.len - VW, 'captain R170, ronin2 L185+200 c'),
  ],
};
const STAGE4: StageDef = {
  no: 4, song: 'peak', name: 'MAPLE MOUNTAIN', sub: 'SHRINE OF THE LONG-NOSED KING', len: S4.len, pit: 'water', ...across([S4.brook]), tough: 1.05,
  thieves: [240, 700, 1290, 1760],
  waves: [
    wave(90, 'sohei R165, ashigaru2 R190+30, ronin L160+60 c', 'sohei R155, sohei L185+40, archer R170+60, ronin2 R195+60 c'),
    wave(500, 'archer R150, archer R190+20, sohei R170+40, shinobi L165+60 c', 'ronin2 L160, sohei R180+30, shinobi R155+60, sohei L190+80 c'),
    wave(920, 'sohei:jade R168, ronin2 R155+60, archer L175+60 c', 'sohei R158, sohei R180+30, shinobi L168+60, ronin2 L160+90 c'),
    wave(1320, 'oni2 R170, archer R190+40, shinobi L155+60, sohei L185+70 c', 'sohei L160, sohei R185+20, sohei R160+70, archer L175+80 c'),
    wave(1780, 'shinobi R150, shinobi L190, ronin2 R170+40, shinobi R190+60 c', 'oni R160, sohei L180+50, archer R190+60, oni2 L165+90 c'),
    wave(S4.len - VW, 'tengu R172, sohei L185+200 c'),
  ],
};
const STAGE5: StageDef = {
  no: 5, song: 'snow', name: 'THE WHITE PASS', sub: 'NO TRAVELLER RETURNS IN WINTER', len: S5.len, pit: 'void', ...across([S5.chasm]), tough: 1.05,
  hazard: { k: 'ice', every: 150, x0: S5.cave[0], x1: S5.cave[1] },
  thieves: [230, 720, 1330, 1960],
  waves: [
    wave(90, 'ronin2 R160, ronin2 R190+30, archer L170+60 c', 'sohei R165, shinobi L185+40, archer R150+50, ronin2 L160+80 c'),
    wave(520, 'ashigaru2 R155, ashigaru2 R185+10, archer2 R170+40, sohei L165+70 c', 'oni2 R165, ronin2 L185+60, shinobi R150+60 c'),
    wave(1040, 'sohei R160, sohei R180+30, archer2 R168+60, ronin2 L170+60 c', 'ronin2:red R168, shinobi L160+50, shinobi R180+70 c'),
    wave(1700, 'shinobi R155, shinobi L185, ronin2 R170+40, sohei L165+70 c', 'oni R170, oni R190+80, archer2 L160+90 c'),
    wave(2030, 'archer2 R150, archer2 R190+20, sohei L170+40, ronin2 R170+60 c', 'oni2 R165, sohei R190+40, shinobi L155+70, oni L180+100 c'),
    wave(S5.len - VW, 'yuki R170, ronin2 L185+200 c'),
  ],
};
const STAGE6: StageDef = {
  no: 6, song: 'edo', name: 'THE LANTERN QUARTER', sub: 'EDO, THE HOUR OF THE RAT', len: S6.len, pit: 'water', ...across([S6.canal]), tough: 1.1,
  thieves: [200, 640, 1010, 1540, 1930],
  waves: [
    wave(70, 'ronin2 R160, shinobi R190+30, ronin2 L170+60 c', 'sumo R170, ronin2 L185+60, shinobi R155+60 c'),
    wave(450, 'shinobi R150, shinobi L190, archer2 R175+30, ronin2 R165+50 c', 'sohei R160, ronin2 R185+30, shinobi2 L170+60, sohei L155+80 c'),
    wave(1110, 'ronin2 R158, ronin2 R180+30, archer2 R168+60, shinobi L165+60 c', 'sumo R168, shinobi L160+50, sohei R178+90 c'),
    wave(1480, 'shinobi2 L160, shinobi2 R185+20, ronin2 R165+50, archer2 L180+60 c', 'sumo R155, sumo R190+70, ronin2 L170+100 c'),
    wave(1850, 'oni2 R165, archer2 R190+30, shinobi L155+60, ronin2 L185+80 c', 'ronin2 R155, ronin2 R190+20, shinobi2 L170+50, sumo L180+100 c'),
    { ...wave(S6.len - VW, 'yokozuna R172, sumo L185+220 c') },
  ],
};
const STAGE7: StageDef = {
  no: 7, song: 'grave', name: 'THE DROWNED GRAVES', sub: 'ONLY MAGIC KEEPS THE DEAD DOWN', len: S7.len, pit: 'water', ...across([S7.bog]), tough: 1.1,
  thieves: [180, 560, 930, 1520, 1900],
  waves: [
    wave(70, 'skeleton R160, skeleton R185+30, skeleton L170+60 c', 'skeleton L160, skeleton R180+20, archer2 R150+60, skeleton R170+70 c'),
    wave(470, 'skeleton2 R165, skeleton R190+20, skeleton L155+50, skeleton2 L180+80 c', 'oni2 R170, skeleton L185+50, skeleton R155+60 c'),
    wave(1040, 'skeleton2 R158, skeleton R180+30, archer2 R168+60, skeleton L165+60 c', 'skeleton2:red R168, skeleton L175+50, skeleton2 R160+80 c'),
    wave(1530, 'archer2 R150, archer2 R190+20, skeleton2 L170+40, skeleton2 R170+60 c', 'skeleton2 R160, skeleton2 R185+30, shinobi2 L170+60, skeleton L155+80 c'),
    wave(1930, 'oni2 R165, skeleton2 L185+40, skeleton R150+60, archer2 R190+60 c', 'skeleton2 L155, skeleton2 R190+10, skeleton R170+50, skeleton2 L180+90 c'),
    wave(S7.len - VW, 'deadlord R172, skeleton2 L185+200 c'),
  ],
};
const STAGE8: StageDef = {
  no: 8, song: 'forge', name: 'THE MOUTH OF HELL', sub: 'MOUNT OSORE BREATHES FIRE', len: S8.len, pit: 'lava', ...across(S8.lava), tough: 0.95,
  hazard: { k: 'rock', every: 300, x0: 0, x1: S8.len },
  thieves: [200, 540, 1080, 1500, 1980],
  waves: [
    wave(80, 'oni R165, skeleton R190+40, skeleton2 L165+60 c', 'sohei2 R155, sohei L185+60, oni L165+100 c'),
    wave(710, 'sohei2 R158, skeleton2 R180+30, archer2 R168+60, sohei2 L170+70 c', 'oni2:red R168, skeleton2 L165+60, sohei R180+80 c'),
    wave(1140, 'sohei2 R160, sohei2 L185+30, archer2 R175+50, shinobi2 L155+60 c', 'oni2 R160, oni R190+70, skeleton2 L170+90 c'),
    wave(1530, 'shinobi2 R155, shinobi2 L178+10, skeleton2 R168+40, sohei2 R175+60 c', 'oni2 R166, sohei2 L172+60, archer2 R155+80, oni L160+110 c'),
    wave(1960, 'sohei2 R155, skeleton2 R190+20, shinobi2 L170+50, archer2 L150+60 c', 'oni2 R160, oni2 R190+90, sohei2 L170+100 c'),
    wave(S8.len - VW, 'oniking R172, oni L185+240 c'),
  ],
};
const STAGE9: StageDef = {
  no: 9, song: 'castle', name: 'THE STORM RAMPARTS', sub: 'KUROGANE CASTLE, OUTER WALL', len: S9.len, pit: 'void', ...across([S9.breach], [146, 206]), tough: 1.15,
  hazard: { k: 'bolt', every: 200, x0: 420, x1: 2250 },
  thieves: [180, 560, 960, 1560, 2010],
  waves: [
    wave(70, 'ashigaru2 R160, ashigaru2 R190+20, ronin2 R175+40, ronin2 L170+60 c', 'ronin2 L160, sohei2 R185+20, archer2 R155+50, shinobi2 L190+70 c'),
    wave(520, 'archer2 R155, archer2 R195+20, sohei2 R175+40, ronin2 L165+50 c', 'sumo R170, shinobi2 L185+40, sohei2 R155+70 c'),
    wave(1190, 'sohei2 R158, sohei2 R180+30, shinobi2 L168+60, archer2 R170+70 c', 'ronin2:red R168, ashigaru2:jade R155+70, sohei2 L175+80 c'),
    wave(1620, 'shinobi2 R155, shinobi2 L185, archer2 R190+40, shinobi2 R170+60 c', 'oni2 R165, sohei2 L185+40, ronin2 R155+70, oni2 L170+110 c'),
    wave(2010, 'ronin2 R155, ronin2 R190, sohei2 L170+40, archer2 L190+60 c', 'sumo R160, oni2 R190+70, shinobi2 L170+100, sumo L180+130 c'),
    wave(S9.len - VW, 'akagi R160, aogi R192+30'),
  ],
};
const STAGE10: StageDef = {
  no: 10, song: 'castle', name: 'THE GOLDEN KEEP', sub: 'TAKE BACK THE BLADE', len: S10.len, ...across([], [138, 206]), tough: 1.15,
  thieves: [170, 520, 930, 1330, 1720],
  waves: [
    wave(60, 'ronin2 R160, ronin2 R190+20, sohei2 L170+50, shinobi2 R175+60 c', 'archer2 R150, sohei2 R185+20, shinobi2 L170+50, ronin2 L190+70 c'),
    wave(430, 'shinobi2 L155, shinobi2 R190, archer2 R170+30, sohei2 L180+60 c', 'sumo R165, ronin2 L185+50, archer2 R190+70, sumo L160+110 c'),
    wave(830, 'skeleton2 R155, skeleton2 L190+10, sohei2 R175+40, skeleton2 L160+60 c', 'oni2 R165, sohei2 R190+40, shinobi2 L160+70, oni2 L180+110 c'),
    wave(1250, 'ronin2:red R168, sohei2 L185+50, shinobi2 R150+70, archer2 L160+80 c', 'sohei2 R155, sohei2 L185+10, archer2 R190+50, archer2 L155+70 c'),
    wave(1650, 'oni2 R160, sumo R190+60, shinobi2 L170+80, ronin2 L190+90 c', 'ronin2 R150, ronin2 L190, sohei2 R175+30, shinobi2 L160+60, oni2 R190+110 c'),
    { ...wave(S10.len - VW, 'kurogane R172, sohei2 L185+240 c'), song: 'king' },
  ],
};
export const STAGES: StageDef[] = [STAGE1, STAGE2, STAGE3, STAGE4, STAGE5, STAGE6, STAGE7, STAGE8, STAGE9, STAGE10];

// ---------------------------------------------------------------- the arena
const round = (o: Partial<Wave>, ...groups: string[]): Wave => ({ ...wave(0, ...groups), ...o });
export const ARENA: StageDef = {
  no: 0, song: 'arena', arena: true, name: 'THE ARENA', sub: 'TWENTY-FOUR ROUNDS. ONE JUDGE.', len: VW, ...across([], [138, 206]), thieves: [], tough: 0.9,
  waves: [
    round({}, 'ashigaru R160, ashigaru L180+20, ashigaru R190+50, ashigaru L155+60 c'),
    round({ thief: 'pots' }, 'ronin R165, ashigaru2 L185+20, ashigaru R190+50, ronin L160+60 c'),
    round({}, 'archer R150, archer L190+20, ashigaru2 R175+40, ashigaru2 L165+60 c'),
    round({ thief: 'pots' }, 'oni R170, shinobi L160+50, shinobi R190+60 c'),
    round({}, 'boss R172'),
    round({ thief: 'food' }, 'shinobi R155, shinobi L190', 'shinobi R190, shinobi L155+20, shinobi R170+50 c'),
    round({ thief: 'pots' }, 'skeleton R160, skeleton L180+20', 'skeleton R190, skeleton L155+30, skeleton2 R170+50 c'),
    round({}, 'sohei R160, sohei L185+20, archer R150+50, archer L190+60 c'),
    round({ thief: 'pots' }, 'ronin2:jade R160, ashigaru2:red L185+60, ronin2 R190+80 c'),
    round({}, 'kagemaru R172'),
    round({ thief: 'food' }, 'sumo R165, sumo L185+60, ronin2 R190+90 c'),
    round({ thief: 'pots' }, 'oni R160, oni L185+60, archer2 R190+60, archer2 L155+90 c'),
    round({}, 'skeleton2 R165, archer2 L150+20, archer2 R190+40, skeleton2 L180+60 c'),
    round({ thief: 'pots' }, 'ronin2 R155, ronin2 L190+10', 'ronin2 R190, ronin2 L160+30, shinobi2 R170+50 c'),
    round({}, 'tengu R160, yuki L190+30'),
    round({ thief: 'food' }, 'sohei2 R155, sohei2 L190+20', 'sohei2 R190, sohei L160+30, sohei2 R170+60 c'),
    round({ thief: 'pots' }, 'oni2 R165, shinobi2 L185+30, oni2 R190+110, shinobi2 L160+80 c'),
    round({ thief: 'pots' }, 'skeleton2:red R160, skeleton2:red L185+50, skeleton2 R190+90 c'),
    round({}, 'sumo R160, oni2 L185+70, sohei2 R190+90, sohei2 L160+110 c'),
    round({ thief: 'pots' }, 'yokozuna R160, oniking L190+40'),
    round({ thief: 'food' }, 'shinobi2 R155, shinobi2 L190', 'shinobi2 R190, shinobi2 L160+20, shinobi2 R170+60, shinobi2 L180+80 c'),
    round({ thief: 'pots' }, 'sohei2 R160, archer2 L150+20, ronin2 R190+30, ronin2 L185+60 c', 'oni2 R170, skeleton2 L160+40, sumo R190+80 c'),
    round({ thief: 'food' }, 'akagi R160, aogi L190+30'),
    round({ thief: 'food', song: 'king' }, 'enma R172'),
  ],
};
