import { P } from './palette.ts';
import type { Surface } from './surface.ts';

// 5x7 glyphs, one byte per column, lowest bit at the top.
const F: Record<string, string> = {
  A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941', F: '7F09090901', G: '3E4149497A', H: '7F0808087F',
  I: '417F41', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F020C027F', N: '7F0408107F', O: '3E4141413E', P: '7F09090906',
  Q: '3E4151215E', R: '7F09192946', S: '4649494931', T: '01017F0101', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463',
  Y: '0708700807', Z: '6151494543', '0': '3E4141413E', '1': '427F40', '2': '4261514946', '3': '2141454B31', '4': '1814127F10', '5': '2745454539',
  '6': '3C4A494930', '7': '0171090503', '8': '3649494936', '9': '064949291E', '.': '6060', ',': '5030', '!': '5F', '?': '0201510906', ':': '3636',
  '-': '080808', "'": '0503', '/': '2010080402', '(': '1C2241', ')': '41221C', '+': '08083E0808', '%': '2313086462', '&': '3649552250',
  '>': '412214 08'.replace(' ', ''), '<': '08142241', '=': '1414141414', '*': '2A1C7F1C2A',
};
const G: Record<string, number[]> = {};
for (const k in F) G[k] = F[k].match(/../g)!.map((h) => parseInt(h, 16));

export function textWidth(t: string, k = 1): number {
  let w = 0;
  for (const c of t) w += (c === ' ' ? 4 : (G[c]?.length ?? 3) + 1) * k;
  return w - k;
}

export interface TextOpts {
  k?: number; // integer scale
  align?: 'l' | 'c' | 'r';
  /** outline / drop colour; 0 for none */
  edge?: number;
  /** colour for the lower half of the letters */
  c2?: number;
}

export function text(s: Surface, t: string, x: number, y: number, c: number, o: TextOpts = {}): void {
  const k = o.k ?? 1;
  const w = textWidth(t, k);
  let cx = Math.round(o.align === 'c' ? x - w / 2 : o.align === 'r' ? x - w : x);
  y = Math.round(y);
  const edge = o.edge ?? P.ink;
  const pass = (dx: number, dy: number, col: number, col2: number) => {
    let px = cx + dx;
    for (const ch of t) {
      const g = G[ch];
      if (g)
        for (let i = 0; i < g.length; i++)
          for (let j = 0; j < 7; j++) if ((g[i] >> j) & 1) s.rect(px + i * k, y + dy + j * k, k, k, j > 3 ? col2 : col);
      px += (ch === ' ' ? 4 : (g?.length ?? 3) + 1) * k;
    }
  };
  if (edge) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) pass(dx, dy, edge, edge);
  pass(0, 0, c, o.c2 ?? c);
}
