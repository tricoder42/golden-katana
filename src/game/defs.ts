import type { CostumeId } from '../art/costumes.ts';
import type { TrickId } from './tricks.ts';

export type HitKind = 'light' | 'heavy';
export interface Move {
  anim: string;
  /** animation frame that carries the hit box */
  on: number;
  x0: number; // reach, px in front of the feet (negative = behind)
  x1: number;
  h?: number; // reaches this high
  dmg: number;
  kind: HitKind;
  push?: number; // forward drift while striking
  heavySwing?: boolean;
  shock?: boolean; // ground shockwave on impact
}

export interface Def {
  id: CostumeId;
  name: string;
  hp: number;
  speed: number;
  run: number;
  w: number; // half body width
  h: number; // body height
  moves: Record<string, Move>;
}

export interface HeroDef extends Def {
  title: string;
  blurb: string;
  stars: [number, number];
  power: number;
  /** pots needed to reach each spell tier */
  tiers: number[];
  tierNames: string[];
  spell: 'water' | 'fire' | 'thunder';
}

export type HeroId = 'samurai' | 'ninja' | 'priest';
export const HEROES: Record<HeroId, HeroDef> = {
  samurai: {
    id: 'samurai', name: 'HAYATO', title: 'SAMURAI', blurb: 'MASTERLESS SWORD OF THE EAST ROAD',
    stars: [3, 1], hp: 110, speed: 1.3, run: 2.7, power: 1.3, w: 9, h: 62,
    tiers: [1, 3, 5], tierNames: ['SPRING TIDE', 'RIPTIDE', 'THE GREAT WAVE'], spell: 'water',
    moves: {
      atk1: { anim: 'atk1', on: 1, x0: 0, x1: 52, dmg: 8, kind: 'light', push: 1.1 },
      atk2: { anim: 'atk2', on: 1, x0: 0, x1: 52, dmg: 8, kind: 'light', push: 1.1 },
      kick: { anim: 'kick', on: 1, x0: 0, x1: 34, dmg: 6, kind: 'light', push: 0.6 },
      fin: { anim: 'fin', on: 1, x0: 0, x1: 60, dmg: 14, kind: 'heavy', push: 1.6, heavySwing: true },
      dash: { anim: 'dash', on: 1, x0: 0, x1: 56, dmg: 12, kind: 'heavy', push: 3.2 },
      back: { anim: 'back', on: 1, x0: -54, x1: 8, dmg: 14, kind: 'heavy' },
      jatk: { anim: 'jatk', on: 1, x0: 0, x1: 50, dmg: 9, kind: 'heavy' },
      stab: { anim: 'stab', on: 0, x0: -4, x1: 34, dmg: 20, kind: 'heavy' },
    },
  },
  ninja: {
    id: 'ninja', name: 'AKANE', title: 'KUNOICHI', blurb: 'LAST BLADE OF THE CRIMSON LEAF CLAN',
    stars: [2, 2], hp: 95, speed: 1.65, run: 3.4, power: 1, w: 8, h: 58,
    tiers: [1, 2, 4, 6], tierNames: ['EMBER SEEDS', 'FLAME CURTAIN', 'RAIN OF FIRE', 'CRIMSON DRAGON'], spell: 'fire',
    moves: {
      atk1: { anim: 'atk1', on: 1, x0: 0, x1: 42, dmg: 7, kind: 'light', push: 1.4 },
      atk2: { anim: 'atk2', on: 1, x0: 0, x1: 42, dmg: 7, kind: 'light', push: 1.4 },
      kick: { anim: 'kick', on: 1, x0: 0, x1: 34, dmg: 6, kind: 'light', push: 0.6 },
      fin: { anim: 'fin', on: 1, x0: 0, x1: 48, dmg: 13, kind: 'heavy', push: 2, heavySwing: true },
      dash: { anim: 'dash', on: 1, x0: 0, x1: 38, dmg: 12, kind: 'heavy', push: 4 },
      back: { anim: 'back', on: 1, x0: -36, x1: 6, dmg: 13, kind: 'heavy' },
      jatk: { anim: 'jatk', on: 1, x0: 0, x1: 42, dmg: 9, kind: 'heavy' },
      stab: { anim: 'stab', on: 0, x0: -6, x1: 32, dmg: 18, kind: 'heavy' },
    },
  },
  priest: {
    id: 'priest', name: 'JOKAI', title: 'PRIEST', blurb: 'KEEPER OF THE THUNDER SUTRA',
    stars: [1, 3], hp: 100, speed: 1.2, run: 2.5, power: 0.75, w: 9, h: 62,
    tiers: [1, 2, 3, 5, 7, 9],
    tierNames: ['THUNDER SEAL', 'TWIN THUNDER', 'DRUMS OF RAIJIN', 'STORM SUTRA', 'LOTUS LIGHT', 'THE GREAT BUDDHA'], spell: 'thunder',
    moves: {
      atk1: { anim: 'atk1', on: 1, x0: 0, x1: 56, dmg: 8, kind: 'light', push: 0.8 },
      atk2: { anim: 'atk2', on: 1, x0: 0, x1: 54, dmg: 8, kind: 'light', push: 0.8 },
      kick: { anim: 'kick', on: 1, x0: 0, x1: 34, dmg: 6, kind: 'light', push: 0.4 },
      fin: { anim: 'fin', on: 1, x0: 0, x1: 60, dmg: 15, kind: 'heavy', push: 1.4, heavySwing: true },
      dash: { anim: 'dash', on: 1, x0: 0, x1: 58, dmg: 13, kind: 'heavy', push: 3 },
      back: { anim: 'back', on: 1, x0: -56, x1: 8, dmg: 15, kind: 'heavy' },
      jatk: { anim: 'jatk', on: 1, x0: 0, x1: 52, dmg: 10, kind: 'heavy' },
      stab: { anim: 'stab', on: 0, x0: -6, x1: 32, dmg: 20, kind: 'heavy' },
    },
  },
};

export interface FoeDef extends Def {
  ai: 'spear' | 'sword' | 'brute' | 'archer' | 'boss';
  /** damage absorbed before flinching; 0 = always flinches */
  poise: number;
  big: boolean; // cannot be thrown
  cool: number; // ticks between attacks
  score: number;
  tricks?: TrickId[];
  trickCool?: number;
  /** gets up once more after falling, unless felled by magic */
  revive?: boolean;
  /** helpers called at two thirds and one third of health */
  adds?: [FoeId[], FoeId[]];
  /** attacks faster below half health */
  rage?: boolean;
}
const spear = (dmg: number): Record<string, Move> => ({
  atk1: { anim: 'atk1', on: 1, x0: 4, x1: 58, dmg, kind: 'light', push: 0.8 },
  atk2: { anim: 'atk2', on: 1, x0: 0, x1: 52, dmg: dmg + 1, kind: 'light', push: 0.8 },
  dash: { anim: 'dash', on: 1, x0: 4, x1: 58, dmg: dmg + 4, kind: 'heavy', push: 2.6 },
});
const sword = (dmg: number): Record<string, Move> => ({
  atk1: { anim: 'atk1', on: 1, x0: 0, x1: 47, dmg, kind: 'light', push: 1 },
  atk2: { anim: 'atk2', on: 1, x0: 0, x1: 47, dmg, kind: 'light', push: 1 },
  fin: { anim: 'fin', on: 1, x0: 0, x1: 54, dmg: dmg + 5, kind: 'heavy', push: 1.4, heavySwing: true },
  dash: { anim: 'dash', on: 1, x0: 0, x1: 50, dmg: dmg + 3, kind: 'heavy', push: 2.8 },
});
const club = (dmg: number, k: number): Record<string, Move> => ({
  atk1: { anim: 'atk1', on: 1, x0: 0, x1: 58 * k, h: 80, dmg, kind: 'heavy', push: 1.4, heavySwing: true },
  atk2: { anim: 'atk2', on: 1, x0: 0, x1: 60 * k, h: 90, dmg: dmg + 4, kind: 'heavy', push: 1, heavySwing: true, shock: true },
  dash: { anim: 'dash', on: 1, x0: 0, x1: 54 * k, h: 80, dmg: dmg + 2, kind: 'heavy', push: 3, heavySwing: true },
});

const twin = (dmg: number, k = 1): Record<string, Move> => ({
  atk1: { anim: 'atk1', on: 1, x0: 0, x1: 40 * k, dmg, kind: 'light', push: 1.3 },
  atk2: { anim: 'atk2', on: 1, x0: 0, x1: 40 * k, dmg, kind: 'light', push: 1.3 },
  fin: { anim: 'fin', on: 1, x0: 0, x1: 46 * k, dmg: dmg + 5, kind: 'heavy', push: 1.8, heavySwing: true },
  dash: { anim: 'dash', on: 1, x0: 0, x1: 38 * k, dmg: dmg + 4, kind: 'heavy', push: 3.4 },
  jatk: { anim: 'jatk', on: 1, x0: 0, x1: 40 * k, dmg: dmg + 3, kind: 'heavy' },
});
/** Big blades and staves: every blow of a lord floors its victim. */
const lord = (dmg: number, k: number): Record<string, Move> => ({
  atk1: { anim: 'atk1', on: 1, x0: 0, x1: 46 * k, h: 90, dmg, kind: 'heavy', push: 1.4, heavySwing: true },
  atk2: { anim: 'atk2', on: 1, x0: 0, x1: 46 * k, h: 90, dmg: dmg + 2, kind: 'heavy', push: 1.4, heavySwing: true },
  dash: { anim: 'dash', on: 1, x0: 0, x1: 48 * k, h: 80, dmg: dmg + 3, kind: 'heavy', push: 3, heavySwing: true },
});
const palm = (dmg: number, k: number): Record<string, Move> => ({
  atk1: { anim: 'atk1', on: 1, x0: 0, x1: 38 * k, h: 80, dmg, kind: 'heavy', push: 2, heavySwing: true },
  atk2: { anim: 'atk2', on: 1, x0: 0, x1: 34 * k, h: 60, dmg: dmg + 2, kind: 'heavy', push: 0.6, shock: true },
  dash: { anim: 'dash', on: 1, x0: 0, x1: 38 * k, h: 80, dmg: dmg + 3, kind: 'heavy', push: 3.6 },
});

export type FoeId = Exclude<CostumeId, HeroId>;
type Extra = Partial<FoeDef> & Pick<FoeDef, 'hp' | 'ai' | 'moves'>;
const foe = (id: FoeId, name: string, o: Extra): FoeDef => ({
  id, name, speed: 1, run: 2.4, w: 9, h: 60, poise: 0, big: false, cool: 85, score: 200, ...o,
});
const lordly = (id: FoeId, name: string, o: Extra): FoeDef => foe(id, name, { speed: 0.95, run: 2.6, w: 15, h: 84, poise: 36, big: true, cool: 95, trickCool: 190, score: 5000, ...o });
export const FOES: Record<FoeId, FoeDef> = {
  ashigaru: foe('ashigaru', 'ASHIGARU', { hp: 30, speed: 0.95, h: 58, ai: 'spear', cool: 95, score: 100, moves: spear(6) }),
  ashigaru2: foe('ashigaru2', 'RED ASHIGARU', { hp: 42, speed: 1.05, run: 2.6, h: 58, ai: 'spear', cool: 75, score: 150, moves: spear(7) }),
  ronin: foe('ronin', 'RONIN', { hp: 44, speed: 1.05, ai: 'sword', moves: sword(7) }),
  ronin2: foe('ronin2', 'GREY RONIN', { hp: 60, speed: 1.15, run: 2.6, ai: 'sword', cool: 65, score: 300, moves: sword(8) }),
  shinobi: foe('shinobi', 'SHINOBI', { hp: 38, speed: 1.4, run: 3.1, h: 54, ai: 'sword', cool: 70, score: 250, moves: twin(5), tricks: ['star', 'dive'], trickCool: 260 }),
  shinobi2: foe('shinobi2', 'RED SHINOBI', { hp: 54, speed: 1.55, run: 3.3, h: 54, ai: 'sword', cool: 60, score: 350, moves: twin(6), tricks: ['star', 'dive'], trickCool: 200 }),
  archer: foe('archer', 'BOWMAN', { hp: 28, speed: 1, h: 58, ai: 'archer', cool: 80, score: 200, moves: { atk1: { anim: 'atk1', on: 1, x0: 0, x1: 34, dmg: 5, kind: 'light' } }, tricks: ['arrow'], trickCool: 190 }),
  archer2: foe('archer2', 'NIGHT BOWMAN', { hp: 40, speed: 1.1, h: 58, ai: 'archer', cool: 65, score: 300, moves: { atk1: { anim: 'atk1', on: 1, x0: 0, x1: 34, dmg: 6, kind: 'light' } }, tricks: ['arrow'], trickCool: 145 }),
  sohei: foe('sohei', 'SOHEI', { hp: 62, speed: 0.95, w: 10, h: 62, ai: 'spear', cool: 80, score: 300, moves: spear(8) }),
  sohei2: foe('sohei2', 'BLACK SOHEI', { hp: 78, speed: 1.05, run: 2.6, w: 10, h: 62, ai: 'spear', cool: 65, score: 400, moves: spear(9) }),
  skeleton: foe('skeleton', 'BONE WARRIOR', { hp: 34, speed: 0.9, run: 2.2, ai: 'sword', cool: 80, moves: sword(7), revive: true }),
  skeleton2: foe('skeleton2', 'BONE CAPTAIN', { hp: 48, speed: 1.05, run: 2.5, ai: 'sword', cool: 65, score: 350, moves: sword(8), revive: true }),
  sumo: foe('sumo', 'WRESTLER', { hp: 120, speed: 0.75, run: 2.7, w: 15, h: 66, ai: 'brute', poise: 18, big: true, cool: 95, score: 600, moves: palm(11, 1.1) }),
  oni: foe('oni', 'RED ONI', { hp: 110, speed: 0.8, run: 2.2, w: 13, h: 76, ai: 'brute', poise: 16, big: true, cool: 100, score: 600, moves: club(12, 1.08) }),
  oni2: foe('oni2', 'BLUE ONI', { hp: 140, speed: 0.9, w: 13, h: 76, ai: 'brute', poise: 18, big: true, cool: 85, score: 800, moves: club(14, 1.08) }),

  boss: lordly('boss', 'DAIGORO THE GATEBREAKER', { hp: 300, run: 2.5, w: 17, h: 94, ai: 'boss', poise: 36, cool: 115, moves: club(13, 1.36), adds: [['ashigaru2'], ['ronin', 'ashigaru2']] }),
  kagemaru: lordly('kagemaru', 'KAGEMARU THE HOLLOW', { hp: 330, speed: 1.5, run: 3.6, w: 11, h: 72, ai: 'boss', poise: 24, cool: 70, moves: twin(9, 1.25), tricks: ['blink', 'fan', 'dive'], trickCool: 150, adds: [['shinobi', 'shinobi'], ['shinobi', 'shinobi']] }),
  captain: lordly('captain', 'BLACK-SAIL GENJU', { hp: 350, ai: 'boss', moves: club(14, 1.24), tricks: ['anchorwave', 'leap'], trickCool: 230, adds: [['ronin', 'archer'], ['ronin2', 'archer']] }),
  tengu: lordly('tengu', 'SOJOBO THE TENGU KING', { hp: 360, speed: 1.2, run: 3, w: 13, h: 80, ai: 'boss', poise: 30, moves: lord(13, 1.3), tricks: ['leap', 'feathers', 'blink'], trickCool: 170, adds: [['sohei', 'shinobi'], ['sohei', 'sohei']] }),
  yuki: lordly('yuki', 'LADY YUKI OF THE PASS', { hp: 330, speed: 1.1, run: 2.8, w: 11, h: 78, ai: 'boss', poise: 24, cool: 85, moves: lord(12, 1.05), tricks: ['ice', 'icerain', 'blink'], trickCool: 150, adds: [['ronin2', 'archer'], ['oni2']] }),
  yokozuna: lordly('yokozuna', 'RAIGO THE UNMOVED', { hp: 440, speed: 0.8, run: 3.1, w: 20, h: 88, ai: 'boss', poise: 52, moves: palm(15, 1.45), tricks: ['leap'], trickCool: 220, adds: [['sumo'], ['ronin2', 'shinobi2']] }),
  deadlord: lordly('deadlord', 'TAIRA THE UNBURIED', { hp: 410, w: 15, h: 90, ai: 'boss', moves: lord(14, 1.4), tricks: ['skulls', 'crescent', 'skulls'], trickCool: 200, adds: [['skeleton', 'skeleton'], ['skeleton2', 'skeleton2']] }),
  oniking: lordly('oniking', 'SHUTEN, KING OF ONI', { hp: 460, speed: 0.9, w: 18, h: 100, ai: 'boss', poise: 48, moves: club(15, 1.5), tricks: ['firerow', 'rockfall', 'leap'], trickCool: 200, adds: [['skeleton2'], ['oni']] }),
  akagi: lordly('akagi', 'AKAGI THE HAMMER', { hp: 300, w: 15, h: 86, ai: 'boss', moves: club(14, 1.26), tricks: ['leap'], trickCool: 260 }),
  aogi: lordly('aogi', 'AOGI THE FANG', { hp: 270, speed: 1.15, w: 14, h: 86, ai: 'boss', poise: 30, moves: lord(12, 1.4), tricks: ['bolts'], trickCool: 280 }),
  kurogane: lordly('kurogane', 'LORD KUROGANE', { hp: 520, speed: 1.15, run: 3, w: 14, h: 90, ai: 'boss', poise: 44, cool: 80, moves: lord(15, 1.42), tricks: ['crescent', 'crescents', 'blink', 'bolts'], trickCool: 150, rage: true, adds: [['ronin2', 'archer2'], ['sohei2', 'shinobi2']] }),
  enma: lordly('enma', 'ENMA, JUDGE OF THE DEAD', { hp: 620, speed: 0.95, run: 2.6, w: 19, h: 108, ai: 'boss', poise: 56, cool: 85, moves: club(16, 1.55), tricks: ['firerow', 'firerain', 'leap', 'skulls'], trickCool: 150, rage: true, adds: [['skeleton2', 'skeleton2'], ['oni2', 'oni']] }),
};
