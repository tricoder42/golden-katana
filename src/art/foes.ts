// Costumes that first appear after stage 1: shinobi, archers, warrior monks,
// wrestlers, the restless dead, and the lords who command them.
import { P } from '../gfx/palette.ts';
import { along, bitmap } from '../gfx/rig.ts';
import type { Costume, Joints, Mat, Painter } from '../gfx/rig.ts';
import type { Pt } from '../gfx/surface.ts';
import {
  M, anchor, bareArm, belt, blade, body, bone, bow, checks, dark, dots, foot, hakama, head, kanabo, lacing, leg, lerp, naginata, neck, off, recolor, seigaiha,
  shakujo, sleeve, smear, streamer, stripes, torso,
} from './parts.ts';

const HOOD = bitmap([
  '....KKKKKK....',
  '..KKUkkkkUKK..',
  '.KUkkkkkkkkkK.',
  '.KUkkkkkkkkkkK',
  'KUkkkkkkkkkkkK',
  'KeeEEEEEEEEEEK',
  'KUkkKKKKKKKKKK',
  'KUkkdSSKSSSKSK',
  'KUkkdSWKSSWKSK',
  'KUkkkkkkkkkkkK',
  '.KUkkkkkkkkkkK',
  '.KUkkkkkkkkkK.',
  '..KUkkkkkkkK..',
  '...KKkkkkKK...',
  '.....KKKK.....',
], 6, 13);
const SKULL = bitmap([
  '....KKKKKKK....',
  '..KKFFFFWWWKK..',
  '.KTFFFFFFWWWWK.',
  '.KTFFFFFFFWWWK.',
  'KtTFFFFFFFFFWWK',
  'KtTFFFFFFFFFFWK',
  'KtTFFKKKFFFKKKK',
  'KtTFKKrKFFKKrKK',
  'KtTFKKKKFFKKKK.',
  '.KtTFKKFFKFKKK.',
  '.KKtTFFFKKFFFK.',
  '..KKtTFFFFFFFK.',
  '...KtWKWKWKWK..',
  '...KtKWKWKWKK..',
  '...KtTFFFFFK...',
  '....KKKKKKK....',
], 6, 15);
const COWL = bitmap([
  '.....KKKKK.....',
  '...KKWWWWWKK...',
  '..KTWWWWWWWWK..',
  '.KTWWWWWWWWWWK.',
  '.KTWWTWWWWWWWWK',
  'KTWWTKKKKKKKKWK',
  'KTWWKdsSSSSSSKK',
  'KTWWKdSKKKSKKKK',
  'KTWWKdSSWKSSWKK',
  'KTWWKdSSSSSSSSK',
  'KTWWTKSSSSSSSKK',
  'KTWWWTKKKKKKKWK',
  'KtTWWWWWWWWWWK.',
  '.KtTWWWWWWWWWK.',
  '.KtTTWWWWWWWK..',
  '..KKKKKKKKKK...',
], 7, 13);
const RIKISHI = bitmap([
  '......KKKK......',
  '....KKHhHHKK....',
  '...KHhHHHHHHK...',
  '..KHHHHHHHHHHK..',
  '..KHHHHHHHSSHK..',
  '.KHHHsSSSSSSSSK.',
  '.KHHdsSSSSSSSSK.',
  'KHHdsSKKKSSKKKK.',
  'KdSdsSSWKSSSWKK.',
  'KdsdsSSSSSSSSSSK',
  '.KKdsSSSSSSSSSK.',
  '..KdsqSSKKKKSqK.',
  '..KddsSSSSSSSSK.',
  '...KddssSSSSSK..',
  '....KKddssssK...',
  '......KKKKKK....',
], 7, 13);
const TENGU = bitmap([
  '.....KKKK...........',
  '....KkkkkK..........',
  '...KKKKKKKK.........',
  '..KWTWWWWWWKK.......',
  '.KTWWTWWWWWWWK......',
  'KTWWTWRRRRWWRRK.....',
  'KTWT0RRRRRRRRRK.....',
  'KTW0RKKKRRRKKKK.....',
  'KTW0RRggKRRRggK.....',
  'KTT0RRRRRRRrrKKKKKK.',
  'KTT0RRRRRRrrRRRRRRrK',
  '.KT0RRRRRR0000RRRRK.',
  '.KTW0RRRRRRKKKKKKK..',
  '..KTW0RKKKKKRK......',
  '..KTWW0RWWWRRK......',
  '...KTWWWWWWWK.......',
  '....KTTWWWWK........',
  '.....KKTWWK.........',
  '.......KKK..........',
], 6, 15);
const YUKI = bitmap([
  '....KKKKKK....',
  '..KKHHHHHHKK..',
  '.KHHhhHHHHHHK.',
  '.KHhHHHHHHHHHK',
  'KHHHHHHHFHHHHK',
  'KHHHHHFFFFHFHK',
  'KHHHHFFFFFFFFK',
  'KHHHcFKKKFFKKK',
  'KHHHcFFBKFFBKK',
  'KHHHcFFFFFFFFK',
  'KHHHccFFFFFFK.',
  'KHHHHcFFFRRFK.',
  'KHHHHccFFFFK..',
  'KHHHHHKccFK...',
  'KHHHHHK.KK....',
  '.KHHHK........',
], 7, 13);
const CAPTAIN = bitmap([
  '.....KKKKKKK....',
  '...KKRRRRRRRKK..',
  '..K0RRrrRRRRRRK.',
  '.K0RRrRRWRRWRRRK',
  '.K0RRRRRRRRRRRRK',
  'K0K0000000000KK.',
  'KRKHsSSSSSSSSSK.',
  'K0KHsSKKKSKKKKK.',
  '.KKHsSSWKSKKKKK.',
  '..KHdSSSSSSSSSSK',
  '..KHHdSSSSSSSSK.',
  '..KHHHHHHHHHHHK.',
  '..KHhHHKKKKKHHK.',
  '...KHhHHHHHHHK..',
  '....KHHhHHHHK...',
  '.....KKHHHKK....',
  '.......KKK......',
], 7, 14);
const DEADLORD = bitmap([
  'KKK...................KKK.',
  'KeeK.................KeeK.',
  'KeEEK...............KeEEK.',
  '.KeEEK.............KeEEK..',
  '.KeeEEK...........KEEeeK..',
  '..KeeEEKKKKKKKKKKKEEeeK...',
  '...KeeEEKkUkUkUkKEEeeK....',
  '....KeeEEKUkUkUKEEeeK.....',
  '...KUkeeeEKkUkKEeeekUK....',
  '..KUkUkUeeEKKKEeeUkUkUK...',
  '..KkUkUkUkeMMMekUkUkUkK...',
  '.KKKKKKKKKKMmMKKKKKKKKKKK.',
  'KmMKmKKeeeeeeeeeeeeeeeeeeK',
  'KMmMKKKKKKKKKKKKKKKKKKKKK.',
  'KmMKmKtTFFFFFFFFFFFFFWK...',
  'KMmMKtTFKKKKFFFFKKKKFFK...',
  'KmMKmtTFKKMMKFFKKMMKFFK...',
  'KMmMKtTFKKMKKFFKKMKKFFK...',
  'KmMKmtTFFKKKFFKFKKKFFK....',
  'KMmMKKtTFFFFFKKKFFFFFK....',
  'KKK.KKKtTFFFFFFFFFFFK.....',
  '......KtWKWKWKWKWKWK......',
  '......KtKWKWKWKWKWKK......',
  '......KtTFFFFFFFFFK.......',
  '.......KKKKKKKKKKK........',
], 11, 22);
const WARLORD = bitmap([
  'KK......................KK',
  'KgK....................KgK',
  'KggK..................KggK',
  'KgggK................KgggK',
  '.KgggKK............KKgggK.',
  '.KGgggKKKKKKKKKKKKKKgggGK.',
  '..KGggggKUkkUkkUkKggggGK..',
  '...KGGgggggkRRkggggggGGK..',
  '...KUKGGGGggRRggGGGGKkUK..',
  '..KUkkkkKGGGggGGGKkkkkkUK.',
  '..KkkUkkkkkkkkkkkkkUkkkkK.',
  '.KGGGGGGGGGGGGGGGGGGGGGGK.',
  'KGgKgKKggggggggggggggggggK',
  'KgKgKHHKKKKKKKKKKKKKKKKKK.',
  'KGgKgHHKKKKKHHHHKKKKHHK...',
  'KgKgKHHHrrKKHHHHrrKKHHK...',
  'KGgKgHHHHrrHHHHHHrrHHHHK..',
  'KgKgKHkkkkkkHHHkkkkkHHK...',
  'KGgKgHkUUkkkkkkkkUUkkkK...',
  'KgKgKHkkGGGGGGGGGGkkkK....',
  'KKK.KHkGWKWKWKWKWKGkkK....',
  '.....KHkGGGGGGGGGGkkK.....',
  '......KHkkkkkkkkkkkK......',
  '.......KKHkkkkkkkKK.......',
  '.........KKKKKKK..........',
], 11, 22);
const ENMA = bitmap([
  '...KKKKKKKKKKKKKKKKKKKK...',
  '..KGggggggggggggggggggGK..',
  '..KKKKKKKKKKKKKKKKKKKKKK..',
  '....KkUkkkkkkkkkkkkkK.....',
  '....KkUkggggggggkkkkK.....',
  '....KkUkkkkggkkkkkkkK.....',
  '....KkUkkggggggkkkkkK.....',
  '....KkUkkkkggkkkkkkkK.....',
  '....KkUkggggggggkkkkK.....',
  'KKKKKKKKKKKKKKKKKKKKKKKK..',
  'KGgggggggggggggggggggggGK.',
  'KKKHKKKKKKKKKKKKKKKKKKKK..',
  '..KHH0RRRRRRRRRRRRRRRK....',
  '..KHH0RKKKKKRRRRKKKKKRK...',
  '..KHH0RRKKKKKRRKKKKKRRK...',
  '..KHH0RRWWgKRRRRWWgKRRK...',
  '..KHH0RRWWWRRRRRWWWRRRRK..',
  '..KHHH0RRRRRRRRRRRRRRRRRK.',
  '..KHhH0RRrrRRRRRR000RRRK..',
  '..KHhHHHHHHHHHHHHHHHHHHK..',
  '..KHHhHHKWKWKWKWKWKKHHK...',
  '...KHHhHKRRRRRRRRRKHHK....',
  '...KHHHhHKWKWKWKWKHHHK....',
  '....KHHHhHHHHHHHHHHHK.....',
  '.....KHHHhHHHHhHHHHK......',
  '......KHHHHhHHHHHHK.......',
  '.......KKHHHHhHHKK........',
  '.........KKHHHKK..........',
  '...........KKK............',
], 11, 24);

const shinobi = (id: string, suit: Mat, sash: Mat, swap: [number, number][], scale = 0.97): Costume => {
  const h = recolor(HOOD, swap);
  return {
    id,
    scale,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      const S = j.S;
      // straight sword across the back
      if (Math.abs(j.lean) < 60) p.cap(b(-9, 3), 1.3 * S, b(-4, 27), 1.3 * S).fill({ c: P.ink2, s: P.ink, l: P.red1 }, { sh: 0 });
      if (!j.pose.noWeapon) blade(p, j.hB, j.pose.wB ?? -150, 13, S, M.black, false, true);
      sleeve(p, j, false, dark(suit), dark(suit), M.skinD, 0, 0.6);
      foot(p, j, false, M.black);
      leg(p, j, false, dark(suit), dark(suit), 4.8);
      foot(p, j, true, M.black);
      leg(p, j, true, suit, suit, 5);
      for (const k of [0.3, 0.55, 0.8]) p.s.path([off(lerp(j.kF, j.fF, k), -3 * S, -1), off(lerp(j.kF, j.fF, k), 3 * S, 1)], P.gray2);
      torso(p, j, suit, { chest: 6.8, waist: 5, collar: P.ink2 });
      p.poly(b(-5.6, 1), b(5.4, 1), lerp(j.hipB, j.kB, 0.5), off(lerp(j.hipF, j.kF, 0.5), -3 * S - j.sway * 3, 1)).fill(suit, { anchor: j.pelvis });
      belt(p, j, sash, 5.6, 0.5, 4.4);
      streamer(p, j, b(-4, 2), 14, 1.6, 1.2, sash, 12, 2);
      neck(p, j, suit);
      head(p, j, h, S > 1.1 ? 1.15 : 1);
      streamer(p, j, b(-4, 30), 18, 1.5, 0.8, sash, 6, 1);
      if (!j.pose.noWeapon) blade(p, j.hF, j.pose.w ?? 30, 17, S, M.black);
      smear(p, j);
      sleeve(p, j, true, suit, { c: P.gray1, s: P.gray0, pat: checks(P.gray3) }, M.skin, 0, 0.35);
    },
  };
};

/** Ashigaru bowman in a straw rain cape. */
const archer = (id: string, cloth: Mat, sash: Mat): Costume => ({
  id,
  scale: 0.97,
  draw(p, j) {
    const b = (u: number, v: number) => body(j, u, v);
    const straw: Mat = { c: P.paper, s: P.paper3, pat: (u, v) => ((u * 2 + v) % 5 === 0 ? P.paper3 : 0) };
    // quiver
    if (Math.abs(j.lean) < 60) {
      p.poly(b(-11, 4), b(-7, 3), b(-6, 20), b(-10, 21)).fill({ c: P.brown2, s: P.brown1 }, { sh: 1 });
      for (const u of [-9.5, -7.8, -6.4]) p.cap(b(u, 21), 0.7, b(u - 0.8, 28), 1.3).fill({ c: P.white, s: P.gray2 }, { sh: 0 });
    }
    sleeve(p, j, false, dark(cloth), M.skinD, M.skinD, 0, 0.4);
    if (!j.pose.noWeapon && Math.abs(j.lean) < 60) bow(p, j.hB, j.pose.w ?? 0, 1, j.pose.draw ?? 0);
    foot(p, j, false, M.sandal);
    leg(p, j, false, dark(cloth), M.tabiD, 5);
    foot(p, j, true, M.sandal);
    leg(p, j, true, cloth, M.tabi, 5.2);
    torso(p, j, cloth, { collar: P.white });
    p.poly(b(-6.4, -6), b(5.6, -6), b(5.4, 2), b(-5.8, 2)).fill(cloth, { anchor: j.pelvis });
    belt(p, j, sash, 6, 1, 4);
    neck(p, j, M.skinD);
    p.poly(b(-8.4, 7), b(-3, 5), b(2, 8), b(5.6, 7), b(5, 18.5), b(1, 21), b(-5, 20.5)).fill(straw, { anchor: b(0, 7) });
    // wide sedge hat over a shadowed face
    const n = j.neck;
    p.poly(off(n, -5, -1), off(n, 6, -1), off(n, 7, -9), off(n, -6, -9)).fill(M.skinD, { sh: 1 });
    p.s.rect(n[0] + 2, n[1] - 6, 2, 2, P.ink);
    p.s.rect(n[0] + 5, n[1] - 6, 2, 2, P.ink);
    p.poly(off(n, -13, -7), off(n, 13, -7), off(n, 5, -15), off(n, -3, -15)).fill(straw, { anchor: n });
    sleeve(p, j, true, cloth, M.skin, M.skin, 0, 0.35);
  },
});

const sohei = (id: string, robe: Mat, plate: Mat): Costume => ({
  id,
  scale: 1.03,
  draw(p, j) {
    const b = (u: number, v: number) => body(j, u, v);
    sleeve(p, j, false, dark(robe), M.black, M.skinD, 8, 0.6);
    foot(p, j, false, M.tabiD, M.sandal);
    hakama(p, j, false, { c: P.gray2, s: P.gray1 }, 6);
    foot(p, j, true, M.tabi, M.sandal);
    hakama(p, j, true, { c: P.white, s: P.gray3 }, 6.4);
    torso(p, j, robe, { chest: 7.6, collar: P.white });
    p.poly(b(-6.8, 2), b(6, 2), b(6.4, 13), b(-7, 13)).fill(plate, { anchor: b(0, 2) });
    p.poly(b(-7.6, -7), b(-1, -7), b(-1, 2), b(-6, 2)).fill(plate, { anchor: b(0, 2) });
    p.poly(b(0, -7), b(7, -7), b(5.8, 2), b(0, 2)).fill(plate, { anchor: b(0, 2) });
    belt(p, j, { c: P.white, s: P.gray3 }, 6.2, 1, 3.6);
    neck(p, j, { c: P.white, s: P.gray3 });
    head(p, j, COWL);
    for (let i = 0; i <= 7; i++) p.disc(b(-6 + i * 1.7, 18 - Math.sin((i / 7) * Math.PI) * 7), 1.4).fill({ c: P.brown2, s: P.brown1 }, { sh: 1 });
    if (!j.pose.noWeapon) naginata(p, j.hF, j.pose.w ?? 20, 1);
    smear(p, j);
    sleeve(p, j, true, robe, M.black, M.skin, 9, 0.6);
  },
});

const rikishi = (id: string, apron: Mat, scale: number, grand = false): Costume => ({
  id,
  scale,
  draw(p, j) {
    const b = (u: number, v: number) => body(j, u, v);
    const S = j.S;
    bareArm(p, j, false, M.skinD, 4.8);
    foot(p, j, false, M.skinD);
    leg(p, j, false, M.skinD, M.skinD, 7);
    foot(p, j, true, M.skin);
    leg(p, j, true, M.skin, M.skin, 7.6);
    // a great barrel of a body
    p.cap(b(0, 14), 10.5 * S, b(2, 5), 12 * S).fill(M.skin);
    p.s.path([b(0, 14), b(5, 12), b(10, 13)], P.skin0);
    p.s.path([b(5, 19), b(5.6, 13)], P.skin1);
    p.s.px(...b(9, 4), P.skin0);
    p.s.rect(...b(8, 4), 2, 2, P.skin0);
    p.poly(b(-11, -5), b(11, -4), b(12.5, 1.5), b(-11, 2)).fill(apron, { anchor: j.pelvis });
    p.poly(b(1, 0), b(8, 0), off(lerp(j.kF, j.kB, 0.5), 5 * S, 2), off(lerp(j.kF, j.kB, 0.5), -4 * S, 2)).fill(apron, { anchor: j.pelvis });
    if (grand) {
      // the white rope of a yokozuna
      for (let i = 0; i <= 9; i++) p.disc(b(-11 + i * 2.6, 1 + Math.sin((i / 9) * Math.PI) * -1.5), 2.7 * S).fill({ c: P.white, s: P.gray3 }, { sh: 1 });
      for (const u of [0, 4, 8]) p.poly(b(u, -1), b(u + 2, -1), b(u + 0.6, -5), b(u + 2.4, -5), b(u + 0.6, -11), b(u - 0.4, -6)).fill({ c: P.white, s: P.gray3 }, { sh: 0 });
    }
    neck(p, j, M.skin);
    const hs = S > 1.3 ? 1.35 : 1.12;
    const top = along(j.neck, 90 - j.headRot, 13 * hs, 0);
    p.cap(off(top, -3 * hs, -1), 2.4 * S, off(top, 4 * hs, -2 * hs), 1.8 * S).fill({ c: P.night, s: P.ink });
    head(p, j, RIKISHI, hs);
    smear(p, j);
    bareArm(p, j, true, M.skin, 5.2);
    p.cap(j.hF, 3.8 * S, along(j.hF, 40, 3 * S, 0), 3.2 * S).fill(M.skin, { sh: 1 });
  },
});

function ribs(p: Painter, j: Joints, b: (u: number, v: number) => Pt): void {
  bone(p, b(-1, 0), b(-1, 20), j.S, 1.2);
  for (const v of [7, 10.5, 14, 17.5]) {
    const w = v < 9 ? 4.4 : 6;
    p.cap(b(-w * 0.7, v + 0.6), 0.9 * j.S, b(1, v - 1), 0.9 * j.S);
    p.cap(b(1, v - 1), 0.9 * j.S, b(w, v + 0.8), 0.9 * j.S);
    p.fill({ c: P.foam, s: P.gray2 }, { sh: 0 });
  }
}
const skeleton = (id: string, rag: Mat, plate: Mat | null): Costume => ({
  id,
  scale: 1,
  draw(p, j) {
    const b = (u: number, v: number) => body(j, u, v);
    const arm = (s: Pt, e: Pt, h: Pt) => {
      bone(p, s, e, 1);
      bone(p, e, h, 1);
    };
    const lg = (h: Pt, k: Pt, f: Pt) => {
      bone(p, h, k, 1, 1.5);
      bone(p, k, off(f, 0, -2), 1, 1.3);
      p.cap(off(f, -1, 0), 1.5, off(f, 5, 0), 1.2).fill({ c: P.gray3, s: P.gray1 }, { sh: 1 });
    };
    arm(j.sB, j.eB, j.hB);
    lg(j.hipB, j.kB, j.fB);
    ribs(p, j, b);
    lg(j.hipF, j.kF, j.fF);
    // rotten cloth
    p.poly(b(-5.6, 3), b(5.4, 3), off(lerp(j.hipB, j.kB, 0.8), 3, 2), off(lerp(j.hipB, j.kB, 0.5), 0, 0), off(lerp(j.hipF, j.kF, 0.9), 0, 3), off(lerp(j.hipF, j.kF, 0.5), -3, 0), off(lerp(j.hipF, j.kF, 0.7), -6 - j.sway * 3, 3)).fill(rag, { anchor: j.pelvis });
    if (plate) {
      p.poly(b(-6.6, 6), b(5.6, 6), b(6, 16), b(1, 13), b(-6.6, 17)).fill(plate, { anchor: b(0, 6) });
      p.poly(off(j.sF, -5, -4), off(j.sF, 5, -4), off(lerp(j.sF, j.eF, 0.7), 5, 2), off(lerp(j.sF, j.eF, 0.7), -5, 3)).fill(plate, { anchor: j.sF });
    }
    head(p, j, SKULL);
    if (!j.pose.noWeapon) blade(p, j.hF, j.pose.w ?? 45, 27, 1, M.black);
    smear(p, j);
    arm(plate ? j.eF : j.sF, j.eF, j.hF);
  },
});

const tengu = (): Costume => {
  const robe: Mat = { c: P.white, s: P.gray3 };
  const wing: Mat = { c: P.ink2, s: P.ink, l: P.blue1 };
  return {
    id: 'tengu',
    scale: 1.32,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      const S = j.S;
      // wings beat with the cloth
      const f = j.sway;
      for (const k of [1, 0]) {
        const root = b(-5 + k * 5, 17);
        for (let i = 0; i < 6; i++) {
          const a = 188 - i * (13 + f * 5) - k * 16 - f * 26;
          p.poly(root, along(root, a, (36 - i * 2.4) * S, 3 * S), along(root, a, (40 - i * 2.8) * S, 0), along(root, a - 9, (31 - i * 2) * S, 0));
        }
        p.fill(k ? dark(wing) : wing, { sh: 1 });
      }
      sleeve(p, j, false, { c: P.gray3, s: P.gray2 }, M.black, { c: P.red1, s: P.red0 }, 9, 0.7);
      foot(p, j, false, M.black);
      hakama(p, j, false, { c: P.gold0, s: P.brown1 }, 5.6);
      foot(p, j, true, M.black);
      hakama(p, j, true, { c: P.gold1, s: P.gold0, pat: stripes(P.gold0, 5) }, 6);
      torso(p, j, robe, { chest: 7.4, collar: P.gray2 });
      belt(p, j, { c: P.red1, s: P.red0 }, 6, 0, 4);
      // yamabushi pompoms
      p.poly(b(-2, 20), b(1, 20), b(3.6, 3), b(1, 3)).fill({ c: P.gold1, s: P.gold0 }, { sh: 0 });
      for (const v of [15, 9]) p.disc(b(2 - (v - 12) * 0.12, v), 2.7 * S).fill({ c: P.red2, s: P.red1 }, { sh: 1 });
      neck(p, j, { c: P.red1, s: P.red0 });
      head(p, j, TENGU, 1.3);
      if (!j.pose.noWeapon) shakujo(p, j.hF, j.pose.w ?? 80, S * 0.95);
      smear(p, j);
      sleeve(p, j, true, robe, M.black, { c: P.red1, s: P.red0 }, 10, 0.7);
    },
  };
};

const yuki = (): Costume => {
  const kim: Mat = { c: P.foam, s: P.blue3, l: P.white, pat: (u, v) => ((u % 9 === 0 && v % 9 < 5) || (v % 9 === 2 && (u + 2) % 9 < 5) ? P.blue4 : 0) };
  return {
    id: 'yuki',
    scale: 1.25,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      const S = j.S;
      streamer(p, j, b(-3, 34), 26, 4, 1.4, { c: P.night, s: P.ink, l: P.blue1 }, 34, 0);
      sleeve(p, j, false, dark(kim), dark(kim), { c: P.foam, s: P.blue3 }, 17, 0.9);
      // no feet: the hem dissolves into drifting snow
      const lo = lerp(j.fF, j.fB, 0.5);
      p.poly(b(-6, 3), b(6, 3), off(lerp(j.kF, j.kB, 0.5), 8 * S, 0), off(lo, 11 * S + j.sway * 2, 0), off(lo, 5 * S, -3 * S), off(lo, 0, 1), off(lo, -6 * S, -4 * S), off(lo, -14 * S - j.sway * 9, -1), off(lerp(j.kF, j.kB, 0.5), -8 * S, 0));
      p.fill(kim, { anchor: j.pelvis, folds: [[b(-1, 0), off(lo, -5 * S, -4 * S)], [b(2, 0), off(lo, 4 * S, -3 * S)]], foldC: P.blue3 });
      torso(p, j, kim, { chest: 6.2, waist: 5, collar: P.blue2 });
      belt(p, j, { c: P.blue2, s: P.blue1, pat: checks(P.blue3) }, 5.6, 1, 7);
      neck(p, j, { c: P.foam, s: P.blue3 });
      head(p, j, YUKI, 1.22);
      smear(p, j);
      sleeve(p, j, true, kim, kim, { c: P.foam, s: P.blue3 }, 18, 0.9);
    },
  };
};

const captain = (): Costume => {
  const coat: Mat = { c: P.blue1, s: P.blue0, l: P.blue2, pat: seigaiha(P.blue3) };
  return {
    id: 'captain',
    scale: 1.38,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      const S = j.S;
      bareArm(p, j, false, M.skinD, 4.4, { c: P.gold1, s: P.gold0 });
      foot(p, j, false, M.sandal);
      leg(p, j, false, { c: P.gray1, s: P.gray0 }, M.skinD, 6.4);
      foot(p, j, true, M.sandal);
      leg(p, j, true, { c: P.white, s: P.gray2, pat: stripes(P.blue1, 5) }, M.skin, 7);
      torso(p, j, M.skin, { chest: 9, waist: 7.6 });
      p.s.path([b(1, 13), b(4, 11.6), b(8, 13)], P.skin0);
      p.s.path([b(4, 11), b(4, 4)], P.skin1);
      for (const [u, v] of [[3, 15], [5, 16], [4, 9]]) p.s.px(...b(u, v), P.night);
      p.poly(b(-9, -9), b(-1, -8), b(1, 20), b(-6, 21), b(-9.5, 13)).fill(coat, { anchor: b(0, 0) });
      belt(p, j, { c: P.red1, s: P.red0 }, 8.4, 0.5, 5);
      streamer(p, j, b(-2, 1), 8, 2.2, 1.6, { c: P.red1, s: P.red0 }, 14, 2);
      neck(p, j, M.skin);
      head(p, j, CAPTAIN, 1.28);
      if (!j.pose.noWeapon) anchor(p, j.hF, j.pose.w ?? 60, 1.12);
      smear(p, j);
      bareArm(p, j, true, M.skin, 4.6, { c: P.gold1, s: P.gold0 });
      p.poly(off(j.sF, -6 * S, -5 * S), off(j.sF, 5 * S, -5 * S), off(lerp(j.sF, j.eF, 0.75), 5 * S, 2), off(lerp(j.sF, j.eF, 0.75), -6 * S, 3)).fill(coat, { anchor: j.sF });
    },
  };
};

const deadlord = (): Costume => {
  const plate: Mat = { c: P.pine1, s: P.pine0, l: P.moss, pat: lacing(P.moss2) };
  const rag: Mat = { c: P.plum1, s: P.plum0, pat: dots(P.plum2, 6) };
  return {
    id: 'deadlord',
    scale: 1.48,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      const S = j.S;
      streamer(p, j, b(-5, 19), 30, 7, 3, rag, 34, 1);
      bone(p, j.sB, j.eB, S);
      bone(p, j.eB, j.hB, S);
      for (const [h, k, f, n] of [[j.hipB, j.kB, j.fB, 0], [j.hipF, j.kF, j.fF, 1]] as [Pt, Pt, Pt, number][]) {
        bone(p, h, k, S, 1.6);
        bone(p, k, off(f, 0, -2), S, 1.4);
        p.cap(off(f, -1, 0), 1.7 * S, off(f, 6, 0), 1.4 * S).fill({ c: P.gray3, s: P.gray1 }, { sh: 1 });
        if (n) p.cap(lerp(k, f, 0.2), 3 * S, lerp(k, f, 0.75), 2.6 * S).fill(plate, { anchor: k });
      }
      ribs(p, j, b);
      p.poly(b(-7.4, 7), b(6.6, 7), b(7.4, 16), b(1, 12), b(-7.6, 18)).fill(plate, { anchor: b(0, 7) });
      for (const [a, c] of [[-8.6, -3.6], [-3, 2], [2.6, 8]]) p.poly(b(a + 1, 3), b(c - 0.4, 3), b(c, -8), b(a, -7)).fill(plate, { anchor: b(a, 2) });
      head(p, j, DEADLORD, 1.22);
      if (!j.pose.noWeapon) blade(p, j.hF, j.pose.w ?? 45, 36, 1.3, M.black);
      smear(p, j);
      bone(p, j.eF, j.hF, S);
      p.poly(off(j.sF, -8, -7), off(j.sF, 7, -7), off(lerp(j.sF, j.eF, 0.9), 8, 3), off(lerp(j.sF, j.eF, 0.9), -8, 4)).fill(plate, { anchor: j.sF });
    },
  };
};

const kurogane = (): Costume => {
  const plate: Mat = { c: P.ink2, s: P.ink, l: P.gray1, pat: lacing(P.gold2) };
  const cloth: Mat = { c: P.plum1, s: P.plum0, pat: dots(P.gold2, 6) };
  return {
    id: 'kurogane',
    scale: 1.42,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      const S = j.S;
      // war cape
      const lo = off(j.fB, -10 * S - j.sway * 16, -4 * S);
      if (Math.abs(j.lean) < 60) p.poly(b(-7, 20), b(4, 21), off(j.kB, -2, 0), off(lo, 13 * S, 3), off(lo, 5 * S, -2), lo).fill({ c: P.red1, s: P.red0, l: P.red2 }, { folds: [[b(-5, 15), off(lo, 4 * S, -2)], [b(-3, 12), off(lo, 9 * S, 0)]], foldC: P.red0 });
      sleeve(p, j, false, dark(cloth), M.iron, M.black, 4, 0.4);
      foot(p, j, false, M.black);
      hakama(p, j, false, dark(cloth), 6);
      foot(p, j, true, M.black);
      hakama(p, j, true, cloth, 6.6);
      p.cap(lerp(j.kF, j.fF, 0.15), 3.4 * S, lerp(j.kF, j.fF, 0.8), 2.8 * S).fill(plate, { anchor: j.kF });
      torso(p, j, plate, { chest: 8, waist: 6.6 });
      p.poly(b(-7, 2), b(6.4, 2), b(7.2, 14), b(4, 18), b(-5, 18), b(-7.8, 13)).fill(plate, { anchor: b(0, 2) });
      for (const [a, c] of [[-8.8, -3.8], [-3.2, 1.8], [2.4, 8]]) p.poly(b(a + 1, 2.5), b(c - 0.4, 2.5), b(c, -9), b(a, -9)).fill(plate, { anchor: b(a, 2) });
      belt(p, j, M.gold, 7, 1.4, 4);
      p.poly(b(0, 15.5), b(3.4, 12), b(0, 8.5), b(-3.4, 12)).fill(M.gold, { sh: 1 });
      neck(p, j, M.black);
      head(p, j, WARLORD, 1.2);
      if (!j.pose.noWeapon) blade(p, j.hF, j.pose.w ?? 45, 36, 1.35, { c: P.white, s: P.white, pat: checks(P.red1) }, true);
      if (j.pose.smear) smear(p, { ...j, pose: { ...j.pose, smear: { ...j.pose.smear, c: P.gold3, c2: P.gold2 } } });
      sleeve(p, j, true, cloth, M.iron, M.black, 5, 0.4);
      const e = lerp(j.sF, j.eF, 0.85);
      p.poly(off(j.sF, -8, -7), off(j.sF, 6, -7), off(e, 8, 3), off(e, -8, 4)).fill(plate, { anchor: j.sF });
    },
  };
};

const enma = (): Costume => {
  const robe: Mat = { c: P.red1, s: P.red0, l: P.red2, pat: (u, v) => { const a = (u % 14) - 7; const c = (v % 14) - 7; const r = a * a + c * c; return r > 10 && r < 20 ? P.gold1 : 0; } };
  const skin: Mat = { c: P.red1, s: P.red0, l: P.red2 };
  return {
    id: 'enma',
    scale: 1.62,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      const S = j.S;
      sleeve(p, j, false, dark(robe), dark(skin), dark(skin), 15, 0.85);
      foot(p, j, false, M.black);
      leg(p, j, false, dark(robe), dark(robe), 6);
      foot(p, j, true, M.black);
      leg(p, j, true, robe, robe, 6);
      const lo = lerp(j.fF, j.fB, 0.5);
      const w = Math.abs(j.fF[0] - j.fB[0]) * 0.5;
      p.poly(b(-9, 4), b(9, 4), off(lo, w + 4 * S, -4 * S), off(lo, w, -2), off(lo, -w - 3 * S, -2), off(lo, -w - 7 * S - j.sway * 6, -5 * S));
      p.fill(robe, { anchor: j.pelvis, folds: [[b(-3, 0), off(lo, -w * 0.6, -6)], [b(3, 0), off(lo, w * 0.6, -6)]], foldC: P.red0 });
      torso(p, j, robe, { chest: 9.6, waist: 8.6, collar: P.gold2, open: { c: P.ink2, s: P.ink } });
      p.poly(b(0, 3), b(6, 3), off(lo, 5 * S, -8 * S), off(lo, -3 * S, -8 * S)).fill({ c: P.ink2, s: P.ink, l: P.gray1, pat: dots(P.gold2, 6) }, { anchor: j.pelvis });
      belt(p, j, { c: P.ink2, s: P.ink, pat: (u) => (u % 6 < 2 ? P.gold2 : 0) }, 9, 0.5, 5);
      p.disc(b(3, 2.8), 3 * S).fill({ c: P.moss2, s: P.pine2 });
      neck(p, j, skin);
      head(p, j, ENMA, 1.34);
      if (!j.pose.noWeapon) {
        kanabo(p, j.hF, j.pose.w ?? 60, 1.5, 38, 5);
        for (const x of [20, 40, 57]) p.cap(along(j.hF, j.pose.w ?? 60, x, -7), 1.4, along(j.hF, j.pose.w ?? 60, x, 7), 1.4).fill(M.gold, { sh: 0 });
      }
      if (j.pose.smear) smear(p, { ...j, pose: { ...j.pose, smear: { ...j.pose.smear, c: P.gold2, c2: P.red2 } } });
      sleeve(p, j, true, robe, skin, skin, 16, 0.85);
    },
  };
};

export const FOE_COSTUMES = {
  shinobi: shinobi('shinobi', { c: P.blue1, s: P.blue0, l: P.blue2 }, { c: P.gray3, s: P.gray1 }, [[P.ink2, P.blue0], [P.gray0, P.night]]),
  shinobi2: shinobi('shinobi2', { c: P.red1, s: P.red0, l: P.red2 }, { c: P.gold2, s: P.gold1 }, [[P.ink2, P.red0], [P.gray0, P.ink2], [P.steel, P.gold2], [P.steel0, P.gold1]]),
  kagemaru: shinobi('kagemaru', { c: P.gray3, s: P.gray2, l: P.white }, { c: P.plum1, s: P.plum0, l: P.plum2 }, [[P.ink2, P.gray3], [P.gray0, P.gray1], [P.steel, P.plum2], [P.steel0, P.plum1]], 1.24),
  archer: archer('archer', { c: P.pine2, s: P.pine1 }, { c: P.red1, s: P.red0 }),
  archer2: archer('archer2', { c: P.plum1, s: P.plum0 }, { c: P.gold2, s: P.gold1 }),
  sohei: sohei('sohei', { c: P.gold1, s: P.gold0 }, { c: P.ink2, s: P.ink, l: P.gray1, pat: lacing(P.gray2) }),
  sohei2: sohei('sohei2', { c: P.ink2, s: P.ink, l: P.gray0 }, { c: P.red1, s: P.red0, l: P.red2, pat: lacing(P.gold2) }),
  sumo: rikishi('sumo', { c: P.blue1, s: P.blue0, l: P.blue2 }, 1.16),
  yokozuna: rikishi('yokozuna', { c: P.plum1, s: P.plum0, l: P.plum2, pat: dots(P.gold2, 7) }, 1.5, true),
  skeleton: skeleton('skeleton', { c: P.brown2, s: P.brown1 }, null),
  skeleton2: skeleton('skeleton2', { c: P.plum1, s: P.plum0 }, { c: P.red1, s: P.red0, l: P.red2, pat: lacing(P.ink2) }),
  tengu: tengu(),
  yuki: yuki(),
  captain: captain(),
  deadlord: deadlord(),
  kurogane: kurogane(),
  enma: enma(),
} satisfies Record<string, Costume>;
