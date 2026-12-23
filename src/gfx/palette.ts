import { rgb } from './surface.ts';

// 16-bit arcade board flavour: deep contrast, saturated ramps, near-black outlines.
export const P = {
  ink: rgb(0x0b0a10), ink2: rgb(0x2b2a36), night: rgb(0x181824),
  blue0: rgb(0x162a5c), blue1: rgb(0x2549a0), blue2: rgb(0x4279cc), blue3: rgb(0x80aee8), blue4: rgb(0xb8d6f6),
  foam: rgb(0xe6f2fb), white: rgb(0xfcfcf8),
  paper: rgb(0xd9c49c), paper2: rgb(0xb5925f), paper3: rgb(0x8d6a42),
  red0: rgb(0x5e0f18), red1: rgb(0xaa2020), red2: rgb(0xdd4a28), red3: rgb(0xf48c58), pink: rgb(0xf7bda0),
  gold0: rgb(0x6e4212), gold1: rgb(0xbb7c1a), gold2: rgb(0xf2bc34), gold3: rgb(0xfdef98),
  brown0: rgb(0x2b1b14), brown1: rgb(0x55351f), brown2: rgb(0x82562f), brown3: rgb(0xa97b4a),
  pine0: rgb(0x0f2c22), pine1: rgb(0x1d4b2c), pine2: rgb(0x3a7238), moss: rgb(0x68943f), moss2: rgb(0x9cbd58),
  plum0: rgb(0x34163c), plum1: rgb(0x642a68), plum2: rgb(0x9c5498),
  gray0: rgb(0x3c3c46), gray1: rgb(0x686870), gray2: rgb(0x98989c), gray3: rgb(0xc8c8c4),
  skin0: rgb(0x9a5432), skin1: rgb(0xd08a5c), skin2: rgb(0xf2bd8e), steel: rgb(0xe4ecf6), steel0: rgb(0x8494ac),
};
