import { P } from '../gfx/palette.ts';
import { bitmap } from '../gfx/rig.ts';
import type { Costume, Mat } from '../gfx/rig.ts';
import { FOE_COSTUMES } from './foes.ts';
import { M, anchor, bareArm, belt, blade, body, checks, dark, dots, foot, hakama, head, kanabo, lacing, leg, lerp, naginata, neck, off, recolor, seigaiha, shakujo, sleeve, smear, spear, streamer, stripes, torso } from './parts.ts';

// ---------- hand-pixelled heads ----------
const HEAD = {
  samurai: bitmap([
    '...KKKKKK......',
    '..KHhhHHHKK....',
    '.KHhHHHHHHHK...',
    'KHHhHHHHHHHHK..',
    'KHHHHHHHHHHHK..',
    'KRRRRRRRRRRRRK.',
    'K0RRrrrrRRRRRK.',
    'KHHHHsHSSSSSSK.',
    'KHHHsSSSSSSSSK.',
    'KHHsdSKKKSSKKK.',
    'KHSssSWWKSSWKK.',
    '.KSdsSSSSSSSSSK',
    '.KKdsSSSSSSSSK.',
    '..KdssSSKKKSK..',
    '..KKdsSSSSSSK..',
    '....KdssssKK...',
    '.....KKKKK.....',
  ], 6, 15),
  ninja: bitmap([
    '....KKKKKK.....',
    '..KKHHhhHHKK...',
    '.KHHHhhHHHHHK..',
    '.KHHhHHHHHHHHK.',
    'KHHHHHHHHHHHHK.',
    'KHHHHHHHHHHHHHK',
    'KHHHHHHSHHSSHHK',
    'KHHHHsSSHSSSHSK',
    'KHHHsSKKKSSKKSK',
    'KHHssSrWKSSWKSK',
    '.KHssSSSSSSSSSK',
    '.K0RRRRRRRRRRRK',
    '.K0RRRrrRRRRRK.',
    '..K0RRRRRRRRRK.',
    '...K0RRRRRRKK..',
    '....KKKKKKK....',
  ], 7, 14),
  priest: bitmap([
    '....KKKKKK.....',
    '..KKSSSSSSKK...',
    '.KsSSSSWWSSSK..',
    '.KsSSSSSSSSSSK.',
    'KdsSSSSSSSSSSK.',
    'KdsSSSSSSSSSSK.',
    'KdsSSSSSSSSSSK.',
    'KdsSWWWWSSWWWWK',
    'KKdsWSKKSSSKKWK',
    'KSKsSSSSSSSSSSK',
    'KdKdSSSSSSSSSSK',
    '.KKdsSSSSSSSSK.',
    '..KTWWWWWWWWWK.',
    '..KTWWWKKKWWWK.',
    '..KTTWWWWWWWK..',
    '...KTTWWWWWWK..',
    '....KTTWWWWK...',
    '.....KTTWWK....',
    '......KTWK.....',
    '.......KK......',
  ], 6, 14),
  ashigaru: bitmap([
    '.........KK.........',
    '.......KKBBKK.......',
    '.....KKbbBBBBKK.....',
    '...KKbbBBggBBBBKK...',
    '.KKbbbBBBggBBBBBBKK.',
    'KbbbBBBBBBBBBBBBBBBK',
    'KKKKKKKKKKKKKKKKKKKK',
    '...KHddddddddddK....',
    '...KHdsSKKKSSKKK....',
    '...KHsSSWWKSSWKK....',
    '...KdsSSSSSSSSSSK...',
    '....KdsSSSSSSSSK....',
    '....KKdsSKKKKSK.....',
    '......KdsSSSSK......',
    '.......KKKKKK.......',
  ], 8, 13),
  ronin: bitmap([
    '...K..KK..K....',
    '.KKHKKHHKKHKK..',
    '.KHHHHHHHHHHHK.',
    'KHHHHhhHHHHHHK.',
    'KHHHhHHHHHHHHHK',
    'KHHHHHHHHHHHHHK',
    'KHHHHHHSHHSSHHK',
    'KHHHHsSSSSSSSHK',
    'KHHHsKKKKSKKKKK',
    'KHHssSWWKSSWKK.',
    'KHdKsSSSSSSSSSK',
    '.KHddSSRSSSSSK.',
    '..KuuuSRuKKKK..',
    '..KuuuuuuuuuK..',
    '...KuuuuuuuK...',
    '....KKKKKKK....',
  ], 7, 14),
  oni: bitmap([
    '.....KK......KK....',
    '....KgK.....KgK....',
    '...KggK....KggK....',
    '...KGgKKKKKKGgK....',
    '..KKGGHHHHHHGGKK...',
    '.KHHHHhhHHHHHHHHK..',
    'KHHHHhHHHHHHHHHHHK.',
    'KHHHHHRRHHRRHRRHHK.',
    'KHHHH0RRRRRRRRRRHK.',
    'KHHH0RKKRRRRRRKKRK.',
    'KHH00RRKKKRRKKKRRK.',
    'KHR00RRggKRRRggKRK.',
    '.K0K0RRRRRRRRRRRRRK',
    '.KK00RRRRRRKRKRRRRK',
    '..KH0RRRRRRRRRRRRK.',
    '..KH0RWKKKKKKKWRRK.',
    '..KHH0WWKWKWKWWRK..',
    '...KHH0RRRRRRRRRK..',
    '....KHHH0RRRRKKK...',
    '.....KKKKKKKK......',
  ], 8, 17),
  boss: bitmap([
    'KKK...................KKK.',
    'KggK.................KggK.',
    'KgggK...............KgggK.',
    '.KgggK.............KgggK..',
    '.KGgggK...........KgggGK..',
    '..KGgggKKKKKKKKKKKgggGK...',
    '...KGGggKkUkUkUkKggGGK....',
    '....KGGggKUkUkUKggGGK.....',
    '...KUkGGGgKkUkKgGGGkUK....',
    '..KUkUkUGGgKKKgGGUkUkUK...',
    '..KkUkUkUkGRRRGkUkUkUkK...',
    '.KKKKKKKKKKRrRKKKKKKKKKKK.',
    'KG0K0KKGGGGGGGGGGGGGGGGGGK',
    'K0G0KNNKKKKKKKKKKKKKKKKKK.',
    'KG0K0NNKKKKNNNNKKKKNNNK...',
    'K0G0KNNNggKKNNNNggKKNNK...',
    'KG0K0N0NNNNNNNNNNNNNNNNK..',
    'K0G0KN0RRRRRNNNRRRRRNNK...',
    'KG0K0N0RrrRRRRRRRrrRRRK...',
    'K0G0KN0RRKKKKKKKKKRRRK....',
    'KKK.KN0RKWKWKWKWKWKRRK....',
    '.....K0RRKKKKKKKKKRRK.....',
    '......K0RRRRRRRRRRRK......',
    '......KTtTtTtTtTtTK.......',
    '.......KTtTKTtTKTK........',
    '........KKK.KKK.K.........',
  ], 11, 22),
};
export const HEADS = HEAD;

// ---------- heroes ----------
const samurai = (alt = false): Costume => {
  const kimono: Mat = alt ? { c: P.pine1, s: P.pine0, pat: seigaiha(P.pine2) } : { c: P.blue1, s: P.blue0, pat: seigaiha(P.blue2) };
  const hak: Mat = { c: P.gray3, s: P.gray2, pat: stripes(P.gray2, 5) };
  const armor: Mat = { c: P.red1, s: P.red0, l: P.red2, pat: lacing(P.gold2) };
  const wrap: Mat = { c: P.white, s: P.white, pat: checks(P.blue0) };
  return {
    id: 'samurai' + (alt ? '2' : ''),
    scale: 1,
    draw(p, j) {
      streamer(p, j, body(j, -3, 30), 15, 1.6, 0.8, { c: P.red1, s: P.red0 }, 8, 1);
      sleeve(p, j, false, dark(kimono), M.skinD, M.skinD, 6);
      // scabbard
      if (Math.abs(j.lean) < 60) p.cap(body(j, 6, 4), 1.4, body(j, -20, -7), 1.4).fill({ c: P.ink2, s: P.ink, l: P.red1 }, { sh: 0 });
      foot(p, j, false, M.tabiD, M.sandal);
      hakama(p, j, false, { c: P.gray2, s: P.gray1 });
      foot(p, j, true, M.tabi, M.sandal);
      hakama(p, j, true, hak);
      torso(p, j, kimono, { collar: P.white, open: M.skin });
      // cuirass
      const b = (u: number, v: number) => body(j, u, v);
      p.poly(b(-6.6, 3), b(5.6, 3), b(5.4, 11), b(0, 13), b(-7, 13)).fill(armor, { anchor: b(0, 3) });
      p.poly(b(-7.5, -5.5), b(-1.6, -5.5), b(-1.6, 3), b(-6, 3)).fill(armor, { anchor: b(0, 3) });
      p.poly(b(-0.4, -5.5), b(6.6, -5), b(5.6, 3), b(-0.4, 3)).fill(armor, { anchor: b(0, 3) });
      belt(p, j, { c: P.white, s: P.gray3 }, 6, 2, 4.6);
      neck(p, j, M.skin);
      // topknot
      p.cap(body(j, -1, 38), 2, body(j, -6 - j.sway * 2, 40.5 - Math.abs(j.sway) * 2), 2.6).fill({ c: P.night, s: P.ink });
      head(p, j, HEAD.samurai);
      if (!j.pose.noWeapon) blade(p, j.hF, j.pose.w ?? 45, 31, 1, wrap);
      smear(p, j);
      sleeve(p, j, true, kimono, M.skin, M.skin, 7);
      const s = j.sF;
      const e = lerp(j.sF, j.eF, 0.75);
      p.poly(off(s, -5, -4), off(s, 4, -4), off(e, 5, 2), off(e, -5, 3)).fill(armor, { anchor: s });
    },
  };
};

const ninja = (): Costume => {
  const suit: Mat = { c: P.plum1, s: P.plum0, l: P.plum2 };
  const suitP: Mat = { ...suit, pat: dots(P.pink, 5) };
  const mesh: Mat = { c: P.gray0, s: P.ink2, pat: checks(P.gray2) };
  const scarf: Mat = { c: P.red1, s: P.red0, l: P.red2 };
  return {
    id: 'ninja',
    scale: 0.97,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      streamer(p, j, b(-3, 37), 24, 2.6, 0.7, { c: P.night, s: P.ink, l: P.blue1 }, 22, 0);
      if (!j.pose.noWeapon) blade(p, j.hB, j.pose.wB ?? -150, 16, 1, M.black, false, true);
      sleeve(p, j, false, { c: P.plum0, s: P.plum0 }, mesh, M.skinD, 0, 0.25);
      foot(p, j, false, M.black);
      leg(p, j, false, M.skinD, { c: P.plum0, s: P.ink2 }, 4.4);
      foot(p, j, true, M.black);
      leg(p, j, true, M.skin, suit, 4.8);
      // tunic skirt
      p.poly(b(-5.6, 2), b(5.4, 2), lerp(j.hipB, j.kB, 0.55), lerp(j.hipF, j.kF, 0.62), off(lerp(j.hipF, j.kF, 0.4), -5.5 - j.sway * 3, 1)).fill(suitP, { anchor: j.pelvis });
      torso(p, j, suitP, { chest: 6.3, waist: 4.4, collar: P.red2, open: mesh });
      belt(p, j, scarf, 5, 0.5, 5);
      streamer(p, j, b(-4, 2), 9, 1.6, 1.6, scarf, 12, 2);
      neck(p, j, scarf);
      head(p, j, HEAD.ninja);
      p.cap(b(-4.5, 21), 2.6, b(5, 21.4), 2.4).fill(scarf);
      streamer(p, j, b(-5, 20), 26, 2.6, 1.4, scarf, 12, 3);
      if (!j.pose.noWeapon) blade(p, j.hF, j.pose.w ?? 30, 19, 1, M.black);
      smear(p, j);
      sleeve(p, j, true, suitP, mesh, M.skin, 0, 0.25);
    },
  };
};

const priest = (): Costume => {
  const robe: Mat = { c: P.gold1, s: P.gold0, l: P.gold2 };
  const kesa: Mat = { c: P.pine1, s: P.pine0, pat: (u, v) => (u % 7 === 0 || v % 7 === 0 ? P.moss2 : 0) };
  return {
    id: 'priest',
    scale: 1,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      sleeve(p, j, false, { c: P.gold0, s: P.brown1 }, M.skinD, M.skinD, 10, 0.7);
      foot(p, j, false, M.tabiD, M.sandal);
      leg(p, j, false, { c: P.gold0, s: P.brown1 }, M.tabiD);
      foot(p, j, true, M.tabi, M.sandal);
      leg(p, j, true, robe, M.tabi);
      // long robe over both legs
      const kF = lerp(j.kF, j.fF, 0.45);
      const kB = lerp(j.kB, j.fB, 0.45);
      const [l, r] = kF[0] < kB[0] ? [kF, kB] : [kB, kF];
      p.poly(b(-6, 3), b(6, 3), off(lerp(j.hipB, j.kB, 0.9), 4.5, 0), off(r, 5, 0), off(l, -6 - j.sway * 4, 1), off(lerp(j.hipF, j.kF, 0.6), -7, 0));
      p.fill(robe, { folds: [[b(-2, 0), lerp(l, r, 0.3)], [b(2, 0), lerp(l, r, 0.7)]], foldC: P.brown1 });
      torso(p, j, robe, { chest: 7.6, waist: 6.4, collar: P.white, open: M.skin });
      // kesa: ochre surplice hung from the far shoulder
      p.poly(b(6, 19.5), b(1.5, 20.5), b(-7, 9), b(-7.5, -7), b(3, -8.5), b(6.8, 3)).fill(kesa, { anchor: b(0, 0) });
      neck(p, j, M.skin);
      head(p, j, HEAD.priest);
      // prayer beads
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        p.disc(b(-6 + t * 12.5, 18.5 - Math.sin(t * Math.PI) * 9), 1.5).fill({ c: P.red1, s: P.red0 }, { sh: 1 });
      }
      if (!j.pose.noWeapon) shakujo(p, j.hF, j.pose.w ?? 80, 1);
      smear(p, j);
      sleeve(p, j, true, robe, M.skin, M.skin, 11, 0.7);
    },
  };
};

// ---------- foes ----------
const ashigaru = (id: string, cloth: Mat, plate: Mat, hat: [number, number][] = []): Costume => {
  const h = recolor(HEAD.ashigaru, hat);
  return {
    id,
    scale: 0.97,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      sleeve(p, j, false, dark(cloth), M.black, M.skinD, 0, 0.3);
      foot(p, j, false, M.sandal);
      leg(p, j, false, dark(cloth), M.tabiD, 5);
      foot(p, j, true, M.sandal);
      leg(p, j, true, cloth, M.tabi, 5.2);
      torso(p, j, cloth, { collar: P.white });
      p.poly(b(-6.6, 2), b(6, 2), b(6.6, 12), b(4, 15), b(-5, 15), b(-7, 12)).fill(plate, { anchor: b(0, 2) });
      p.poly(b(-7.4, -6), b(7, -6), b(5.8, 1.6), b(-6, 1.6)).fill(plate, { anchor: b(0, 2), folds: [[b(-2.4, -6), b(-2, 1)], [b(2.6, -6), b(2, 1)]] });
      belt(p, j, { c: P.paper, s: P.paper2 }, 6, 1, 3.4);
      neck(p, j, M.skinD);
      head(p, j, h);
      if (!j.pose.noWeapon) spear(p, j.hF, j.pose.w ?? 20, 1);
      smear(p, j);
      sleeve(p, j, true, cloth, M.black, M.skin, 0, 0.3);
    },
  };
};

const ronin = (id: string, cloth: Mat, pants: Mat, scarf: Mat): Costume => ({
  id,
  scale: 1,
  draw(p, j) {
    const b = (u: number, v: number) => body(j, u, v);
    streamer(p, j, b(-2, 37), 12, 2.6, 1, { c: P.night, s: P.ink }, 10, 1);
    sleeve(p, j, false, dark(cloth), M.skinD, M.skinD, 5);
    if (Math.abs(j.lean) < 60) p.cap(b(5, 3), 1.4, b(-19, -6), 1.4).fill({ c: P.brown1, s: P.brown0 }, { sh: 0 });
    foot(p, j, false, M.sandal);
    leg(p, j, false, dark(pants), M.skinD, 5.4);
    foot(p, j, true, M.sandal);
    leg(p, j, true, pants, M.skin, 5.6);
    p.poly(b(-6, 2), b(6, 2), off(lerp(j.hipB, j.kB, 0.8), 4, 0), off(lerp(j.hipF, j.kF, 0.7), 1, 3), off(lerp(j.hipF, j.kF, 0.6), -6.5 - j.sway * 3, 2)).fill(cloth, { anchor: j.pelvis });
    torso(p, j, cloth, { collar: P.ink2, open: M.skin, chest: 7.4 });
    belt(p, j, scarf, 6, 1, 4.5);
    neck(p, j, M.skin);
    head(p, j, HEAD.ronin);
    if (!j.pose.noWeapon) blade(p, j.hF, j.pose.w ?? 45, 27, 1, M.black);
    smear(p, j);
    sleeve(p, j, true, cloth, M.skin, M.skin, 6);
  },
});

const oni = (id: string, skin: Mat, swap: [number, number][], scale = 1.22, lord = false): Costume => {
  const h = recolor(HEAD.oni, swap);
  const pelt: Mat = { c: P.gold2, s: P.gold1, pat: (u, v) => ((u + ((v >> 1) & 1) * 3) % 6 < 2 && v % 5 < 3 ? P.ink : 0) };
  return {
    id,
    scale,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      const sd: Mat = { c: skin.s, s: skin.s };
      bareArm(p, j, false, sd, 4);
      foot(p, j, false, sd);
      leg(p, j, false, sd, sd, 5.6);
      foot(p, j, true, skin);
      leg(p, j, true, skin, skin, 6);
      torso(p, j, skin, { chest: 9, waist: 7.4 });
      p.s.path([b(-1, 13), b(3, 11.6), b(7, 13)], skin.s);
      p.s.path([b(3.4, 18), b(3.2, 7)], skin.s);
      for (const v of [5, 8]) p.s.path([b(1, v), b(6, v)], skin.s);
      p.poly(b(-8, 3), b(8, 3), off(lerp(j.hipB, j.kB, 0.75), 6, 0), off(lerp(j.hipB, j.kB, 0.5), 0, 4), off(lerp(j.hipF, j.kF, 0.8), 2, 0), off(lerp(j.hipF, j.kF, 0.6), -8, 2)).fill(pelt, { anchor: j.pelvis });
      belt(p, j, { c: P.brown2, s: P.brown1 }, 8, 1.5, 4.5);
      neck(p, j, skin);
      if (lord) {
        // sacred rope and paper streamers, stolen from a shrine
        for (let i = 0; i <= 9; i++) p.disc(b(-8.5 + i * 1.95, 19 - Math.sin((i / 9) * Math.PI) * 7), 2.1 * j.S).fill({ c: P.paper, s: P.paper3 }, { sh: 1 });
        for (const u of [-2.5, 1, 4.5]) p.poly(b(u, 11), b(u + 2, 11), b(u + 1.2, 7.6), b(u + 2.8, 7.6), b(u + 1, 3), b(u + 0.2, 6.4), b(u - 0.8, 6.4)).fill({ c: P.white, s: P.gray3 }, { sh: 0 });
      }
      head(p, j, h, lord ? 1.7 : 1.12);
      if (!j.pose.noWeapon) kanabo(p, j.hF, j.pose.w ?? 60, lord ? 1.5 : 1.1, lord ? 34 : 30, lord ? 5 : 4);
      smear(p, j);
      bareArm(p, j, true, skin, 4.2, { c: P.gold1, s: P.gold0 });
    },
  };
};

const boss = (id = 'boss', o: { plate?: Mat; cloth?: Mat; swap?: [number, number][]; pole?: boolean; scale?: number } = {}): Costume => {
  const plate: Mat = o.plate ?? { c: P.ink2, s: P.ink, l: P.gray1, pat: lacing(P.red2) };
  const cloth: Mat = o.cloth ?? { c: P.red1, s: P.red0, pat: dots(P.gold2, 6) };
  const h = recolor(HEAD.boss, o.swap ?? []);
  return {
    id,
    scale: o.scale ?? 1.5,
    draw(p, j) {
      const b = (u: number, v: number) => body(j, u, v);
      const S = j.S;
      sleeve(p, j, false, dark(cloth), M.iron, M.black, 4, 0.4);
      foot(p, j, false, M.black);
      hakama(p, j, false, dark(cloth), 6);
      foot(p, j, true, M.black);
      hakama(p, j, true, cloth, 6.5);
      p.cap(lerp(j.kF, j.fF, 0.15), 3.6 * S, lerp(j.kF, j.fF, 0.8), 3 * S).fill(plate, { anchor: j.kF });
      torso(p, j, plate, { chest: 8.6, waist: 7 });
      p.poly(b(-7.6, 2), b(7, 2), b(7.8, 14), b(4, 18), b(-5, 18), b(-8.4, 13)).fill(plate, { anchor: b(0, 2) });
      for (const [a, c] of [[-9.4, -4], [-3.4, 2], [2.6, 8.6]]) p.poly(b(a + 1, 2.5), b(c - 0.4, 2.5), b(c, -9), b(a, -9)).fill(plate, { anchor: b(a, 2) });
      belt(p, j, M.gold, 7.4, 1.4, 4.4);
      p.disc(b(1.5, 12), 3.2 * S).fill(M.gold);
      p.disc(b(1.5, 12), 1.4 * S).fill({ c: P.red1, s: P.red0 }, { sh: 0 });
      neck(p, j, M.black);
      head(p, j, h, 1.25);
      if (!j.pose.noWeapon) (o.pole ? naginata(p, j.hF, j.pose.w ?? 20, 1.4) : kanabo(p, j.hF, j.pose.w ?? 60, 1.35, 36, 5.2));
      smear(p, j);
      sleeve(p, j, true, cloth, M.iron, M.black, 5, 0.4);
      const e = lerp(j.sF, j.eF, 0.85);
      p.poly(off(j.sF, -8, -7), off(j.sF, 6, -7), off(e, 8, 3), off(e, -8, 4)).fill(plate, { anchor: j.sF });
    },
  };
};

export const COSTUMES = {
  samurai: samurai(),
  ninja: ninja(),
  priest: priest(),
  ashigaru: ashigaru('ashigaru', { c: P.blue2, s: P.blue1 }, { c: P.blue0, s: P.night, l: P.blue1, pat: lacing(P.blue3) }),
  ashigaru2: ashigaru('ashigaru2', { c: P.red2, s: P.red1 }, { c: P.red0, s: P.plum0, l: P.red1, pat: lacing(P.gold2) }, [[P.blue1, P.red0], [P.blue2, P.red1]]),
  ronin: ronin('ronin', { c: P.pine2, s: P.pine1, pat: stripes(P.pine1, 4) }, { c: P.brown2, s: P.brown1 }, { c: P.paper, s: P.paper2 }),
  ronin2: ronin('ronin2', { c: P.gray1, s: P.gray0, pat: checks(P.gray0) }, { c: P.plum1, s: P.plum0 }, { c: P.red1, s: P.red0 }),
  oni: oni('oni', { c: P.red2, s: P.red1, l: P.red3 }, [[P.red1, P.red2], [P.red0, P.red1]]),
  oni2: oni('oni2', { c: P.blue2, s: P.blue1, l: P.blue3 }, [[P.red1, P.blue2], [P.red0, P.blue1]]),
  boss: boss(),
  oniking: oni('oniking', { c: P.plum1, s: P.plum0, l: P.plum2 }, [[P.red1, P.plum1], [P.red0, P.plum0], [P.night, P.gray3], [P.blue1, P.white]], 1.6, true),
  akagi: boss('akagi', { plate: { c: P.red1, s: P.red0, l: P.red2, pat: lacing(P.gold2) }, cloth: { c: P.ink2, s: P.ink, pat: dots(P.red2, 6) }, scale: 1.36 }),
  aogi: boss('aogi', { plate: { c: P.blue1, s: P.blue0, l: P.blue2, pat: lacing(P.foam) }, cloth: { c: P.white, s: P.gray3, pat: dots(P.blue2, 6) }, pole: true, scale: 1.36, swap: [[P.red1, P.blue1], [P.red0, P.blue0], [P.red2, P.blue2]] }),
  ...FOE_COSTUMES,
} satisfies Record<string, Costume>;
export type CostumeId = keyof typeof COSTUMES;
