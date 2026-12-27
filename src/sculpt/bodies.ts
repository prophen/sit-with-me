import type { CreatureLook } from '../../shared/appearance';
import { blob, limb, mirror, noodle, smooth, type Prim, type PrimOptions, type Vec3 } from './sdf';

/** Where parts attach, so any ears, horns, tail or wings fit any body. */
interface Body {
  prims: Prim[];
  /** Head turn: pivot, and how strongly each point follows the head. */
  pivot: Vec3; head: (x: number, y: number, z: number) => number;
  eyes: [x: number, y: number, size: number]; mouth: [y: number, width: number] | null; cheek: [x: number, y: number];
  belly: [center: Vec3, radius: Vec3] | null;
  ear: Vec3; earSize: number; horn: Vec3; crown: Vec3; tail: Vec3 | null; tailRadius: number; wing: [Vec3, size: number, tilt: number] | null; ridge: [y: number, z: number, scale: number][];
  hat: [x: number, y: number, z: number, scale: number];
  /** Holding spot when the tail is not doing the work. */
  hand: { at: Vec3; withHead: boolean };
}
export interface Plan extends Omit<Body, 'hand'> { can: { at: Vec3; turn: number; withHead: boolean } | null; wingRoot: number; glow: boolean; shell: { at: Vec3; r: Vec3 } | null }

const above = (a: number, b: number) => (_x: number, y: number) => smooth(a, b, y);

const BODY: Record<CreatureLook['body'], (look: CreatureLook) => Body> = {
  fourLegged: () => ({
    prims: [blob([0, .47, -.4], [.52, .42, .68]), blob([0, .76, .3], [.62, .45, .47], { k: .32 }), blob([0, .64, .62], [.42, .2, .2], { k: .22 }),
      ...mirror([limb([.32, .3, .18], [.36, .1, .26], .17, .15, { k: .16 }), limb([.35, .3, -.72], [.38, .1, -.68], .18, .155, { k: .16 })])],
    pivot: [0, .55, .1], head: (_x, y, z) => smooth(-.35, .25, z) * smooth(.2, .6, y),
    eyes: [.34, .86, .115], mouth: [.61, .11], cheek: [.47, .69], belly: [[0, .3, .5], [.36, .4, .52]],
    ear: [.53, .86, .12], earSize: 1, horn: [.28, 1.1, .2], crown: [0, 1.16, .2], tail: [0, .5, -.9], tailRadius: .26, wing: [[.28, .72, -.42], .66, .15], ridge: [[.98, -.32, 1], [.93, -.6, 1.05], [.83, -.88, .95]],
    hat: [0, 1.17, .2, .88], hand: { at: [0, .36, .92], withHead: true },
  }),
  round: () => ({
    prims: [blob([0, .5, -.02], [.6, .5, .54]), blob([0, 1.14, .02], [.66, .52, .54], { k: .24 }), blob([0, 1, .5], [.36, .2, .24], { k: .2 }),
      ...mirror([blob([.31, .11, .3], [.2, .14, .29], { k: .12 }), limb([.42, .66, .2], [.62, .5, .44], .14, .12, { k: .16 })])],
    pivot: [0, .8, 0], head: above(.68, 1), eyes: [.33, 1.2, .135], mouth: [.95, .11], cheek: [.5, 1], belly: [[0, .48, .5], [.36, .37, .5]],
    ear: [.52, 1.36, -.02], earSize: 1, horn: [.33, 1.5, -.02], crown: [0, 1.64, -.03], tail: [0, .34, -.4], tailRadius: .28, wing: [[.34, .82, -.4], 1, 0], ridge: [[1.4, -.38, 1], [1.05, -.5, 1.1], [.72, -.56, 1]],
    hat: [0, 1.62, -.06, 1], hand: { at: [-.68, .5, .58], withHead: false },
  }),
  tall: () => ({
    prims: [blob([0, .52, -.22], [.52, .46, .6]), ...noodle([[0, .62, .08], [0, 1.05, .2], [0, 1.4, .16], [0, 1.7, .18]], .37, .27, { k: .4 }), blob([0, 1.79, .24], [.43, .35, .4], { k: .22 }), blob([0, 1.67, .56], [.29, .2, .22], { k: .24 }),
      ...mirror([limb([.29, .4, .14], [.31, .12, .2], .18, .165, { k: .16 }), limb([.31, .4, -.48], [.33, .12, -.46], .19, .17, { k: .16 })])],
    pivot: [0, .85, .1], head: above(.8, 1.6), eyes: [.255, 1.83, .1], mouth: [1.61, .1], cheek: [.33, 1.69], belly: [[0, .78, .5], [.25, .8, .42]],
    ear: [.36, 1.93, .1], earSize: .8, horn: [.19, 2.03, .1], crown: [0, 2.12, .14], tail: [0, .46, -.65], tailRadius: .26, wing: [[.27, .8, -.36], .78, .1], ridge: [[1.86, -.17, 1], [1.6, -.12, 1.05], [1.32, -.13, 1.1], [1.07, -.2, 1.15], [.98, -.52, 1.1]],
    hat: [0, 2.09, .12, .78], hand: { at: [0, 1.36, .72], withHead: true },
  }),
  long: look => ({
    prims: look.back === 'shell' ? [ // snail: one smooth foot instead of segments and legs
      ...noodle([[0, .3, .2], [0, .26, -.4], [0, .19, -1], [0, .1, -1.5]], .3, .07, { k: .2 }), blob([0, .13, -.35], [.36, .13, .9], { k: .14, ch: 'belly' }), blob([0, .4, .16], [.33, .36, .3], { k: .2 }), blob([0, .62, .32], [.46, .42, .42], { k: .2 })] : [...[0, 1, 2, 3, 4].map(i => blob([Math.sin(i * .9) * .1, .33 - i * .012, .02 - i * .34], [.35 - i * .02, .33 - i * .02, .27], { k: .1, ch: i % 2 ? 'accent' : undefined })), blob([0, .58, .32], [.48, .43, .43], { k: .16 }),
      ...mirror([0, 1, 2, 3, 4].map(i => limb([Math.sin(i * .9) * .1 + .16, .14, .02 - i * .34], [Math.sin(i * .9) * .1 + .2, .06, .04 - i * .34], .085, .075, { k: .08 })))],
    pivot: [0, .42, .1], head: (_x, y, z) => smooth(-.05, .3, z) * smooth(.15, .45, y), eyes: [.24, .65, .115], mouth: [.45, .1], cheek: [.37, .5], belly: null,
    ear: [.36, .86, .24], earSize: .75, horn: [.18, .92, .28], crown: [0, 1, .28], tail: [0, .3, -1.42], tailRadius: .18, wing: [[.2, .6, -.45], .66, .1], ridge: [],
    hat: [0, .97, .26, .74], hand: { at: [0, .24, .86], withHead: true },
  }),
  winged: () => ({
    prims: [blob([0, .56, 0], [.54, .52, .5]), blob([0, .62, .5], [.12, .075, .13], { k: .06, ch: 'accent' }),
      ...mirror([blob([.52, .52, -.04], [.09, .3, .21], { k: .08, ch: 'wing', wing: true, rz: .28 }), limb([.17, .1, .06], [.19, .05, .2], .07, .065, { k: .08, ch: 'accent' })])],
    pivot: [0, .4, 0], head: above(.2, .9), eyes: [.25, .76, .11], mouth: null, cheek: [.39, .6], belly: [[0, .4, .36], [.36, .34, .34]],
    ear: [.36, .94, 0], earSize: .7, horn: [.2, 1, 0], crown: [0, 1.06, 0], tail: [0, .42, -.42], tailRadius: .16, wing: null, ridge: [],
    hat: [0, 1.03, -.02, .8], hand: { at: [0, .44, .72], withHead: true },
  }),
  floating: () => ({
    prims: [blob([0, .86, 0], [.54, .44, .5]), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * Math.PI; return blob([Math.cos(a) * .39, .62, Math.sin(a) * .36], [.15, .11, .15], { k: .09, ch: 'belly' }); }),
      ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * 2 * Math.PI + .3, x = Math.cos(a) * .22, z = Math.sin(a) * .2; return noodle([[x, .58, z], [x + .06, .38, z], [x - .05, .2, z], [x + .04, .02, z]], .08, .045, { k: .1, ch: 'wing' }); }).flat()],
    pivot: [0, .7, 0], head: above(.3, .8), eyes: [.24, .9, .115], mouth: [.75, .09], cheek: [.37, .78], belly: null,
    ear: [.4, 1.12, 0], earSize: .75, horn: [.2, 1.22, 0], crown: [0, 1.28, 0], tail: null, tailRadius: 0, wing: [[.38, .85, -.2], .7, .1], ridge: [],
    hat: [0, 1.25, -.02, .84], hand: { at: [0, .5, .72], withHead: true },
  }),
};

export function planCreature(look: CreatureLook): Plan {
  const b = BODY[look.body](look), prims = [...b.prims];
  const from = (o: Vec3, s = 1) => (x: number, y: number, z: number): Vec3 => [o[0] + x * s, o[1] + y * s, o[2] + z * s];
  const s = b.earSize, e = from(b.ear, s);
  switch (look.ears) {
    case 'round': prims.push(...mirror([blob(e(.02, .12, 0), [.17 * s, .17 * s, .1 * s], { k: .1 })])); break;
    case 'pointy': prims.push(...mirror([limb(e(-.06, -.02, 0), e(.12, .3, -.02), .13 * s, .045 * s, { k: .13 })])); break;
    case 'floppy': prims.push(...mirror([blob(e(.13, -.12, 0), [.13 * s, .27 * s, .09 * s], { k: .12, rz: .4, ch: 'wing' })])); break;
    case 'leaf': prims.push(...mirror([blob(e(.2, .06, -.02), [.3 * s, .13 * s, .07 * s], { k: .12, rz: .42, ry: .25, ch: 'leaf' })])); break;
    case 'antennae': prims.push(...mirror([...noodle([e(-.12, 0, 0), e(-.04, .24, .02), e(.12, .4, .08)], .05, .035, { k: .1, ch: 'accent' }), blob(e(.13, .43, .09), [.09, .09, .09], { k: .05, ch: 'accent' })])); break;
    case 'frills': prims.push(...mirror([[-.08, .19, .21, .38], [0, 0, .37, .06], [-.03, -.18, .29, -.26]].flatMap(([x, y, X, Y]) => noodle([e(x, y, 0), e((x + X) / 2, (y + Y) / 2 + .02, -.05), e(X, Y, -.07)], .1 * s, .065 * s, { k: .12, ch: 'accent' })))); break;
  }
  let shell: Plan['shell'] = null;
  if (look.back === 'shell') { // a round snail shell that swells out of the back
    const [y, z, q] = ({ long: [.72, -.42, 1.06], fourLegged: [.92, -.5, 1], round: [.72, -.5, .85], tall: [.9, -.45, .9], winged: [.66, -.44, .8], floating: [.95, -.42, .8] } as const)[look.body];
    shell = { at: [0, y, z], r: [.4 * q, .52 * q, .52 * q] };
    prims.push(blob(shell.at, shell.r, { k: .08, ch: 'wing' }));
  }
  const c = from(b.crown);
  if (look.horns === 'nubs') { const h = from(b.horn); prims.push(...mirror([limb(h(0, 0, 0), h(.1, .25, -.02), .1, .055, { k: .12, ch: 'accent' })])); }
  if (look.horns === 'unicorn') prims.push(limb(c(0, -.04, .12), c(0, .4, .22), .1, .03, { k: .1, ch: 'accent' }));
  if (look.horns === 'sprout') prims.push(...noodle([c(0, 0, 0), c(.02, .14, -.01), c(-.02, .29, 0)], .085, .05, { k: .16, ch: 'leaf' }), blob(c(.17, .37, .01), [.21, .1, .065], { k: .09, ch: 'leaf', rz: .5 }), blob(c(-.18, .33, .01), [.18, .09, .06], { k: .09, ch: 'leaf', rz: -.45 }));

  let can: Plan['can'] = look.held === 'wateringCan' ? { ...b.hand, turn: b.hand.withHead ? Math.PI : Math.PI - .3 } : null;
  if (b.tail && look.tail !== 'none') {
    const t = from(b.tail), r = b.tailRadius, k: PrimOptions = { k: .3 };
    if (look.tail === 'puff') prims.push(blob(t(0, .06, -.12), [r * .85, r * .85, r * .8], { k: .08, ch: 'belly' }));
    if (look.tail === 'curl') {
      prims.push(...noodle([t(0, 0, 0), t(.03, 0, -.35), t(.2, .28, -.52), t(.42, .58, -.34)], r, .09, k), blob(t(.44, .64, -.31), [.12, .12, .12], { k: .1, ch: 'accent' }));
      if (can) can = { at: t(.45, .38, -.32), turn: -.4, withHead: false };
    }
    if (look.tail === 'long') prims.push(...noodle([t(0, 0, 0), t(.12, -.14, -.45), t(.42, -.1, -.67), t(.66, .16, -.63)], r, .1, k), blob(t(.7, .26, -.62), [.15, .17, .13], { k: .12, ch: 'accent' }));
    if (look.tail === 'leaf') prims.push(...noodle([t(0, 0, 0), t(.1, -.1, -.3), t(.36, -.03, -.43), t(.5, .17, -.39)], r * .8, .06, k), blob(t(.55, .31, -.38), [.11, .19, .06], { k: .1, ch: 'leaf', rz: -.35 }));
    for (const [y, z, q] of b.ridge) prims.push(blob([0, y, z], [.062 * q, .1 * q, .1 * q], { k: .1, ch: 'accent' }));
  }
  if (b.wing && look.wings !== 'none' && !shell) {
    const [[x, y, z], size, tilt] = b.wing, w = size * (look.wings === 'big' ? 1.25 : 1), o: PrimOptions = { ch: 'wing', wing: true };
    const q = (a: number, d: number, f = 0): Vec3 => [x + a * w, y + (d + tilt * a) * w, z + f * w];
    prims.push(...mirror([limb(q(0, 0), q(.3, .16, -.06), .115 * w, .1 * w, { ...o, k: .16 }), blob(q(.5, .3, -.12), [.4 * w, .21 * w, .075 * w], { ...o, k: .16, rz: .62 }), blob(q(.6, .1, -.14), [.23 * w, .13 * w, .065 * w], { ...o, k: .13, rz: .12 }), blob(q(.4, -.04, -.1), [.18 * w, .11 * w, .065 * w], { ...o, k: .13, rz: -.3 })]));
  }
  return { ...b, prims, can, wingRoot: b.wing ? b.wing[0][2] : -.04, glow: look.body === 'floating', shell };
}
