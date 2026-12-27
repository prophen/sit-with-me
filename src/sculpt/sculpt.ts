import type { CreatureLook } from '../../shared/appearance';
import { planCreature } from './bodies';
import { blob, bounds, field, frontOf, limb, normalAt, smooth, toMesh, type Prim, type Vec3 } from './sdf';

const PAINTS = 6; // belly, accent, wing, blush, leaf, pattern

export interface Sculpture {
  position: Float32Array; normal: Float32Array; index: Uint32Array;
  /** x: follows the head, y: follows the wings (signed by side) */
  rig: Float32Array; paint: Float32Array;
  eyes: { at: Vec3; normal: Vec3 }[]; eyeSize: number; mouth: Vec3[];
  pivot: Vec3; wingRoot: number; glow: boolean;
  hat: [number, number, number, number]; can: { at: Vec3; turn: number; withHead: boolean } | null;
  radius: number;
}

/** Only these fields change the mesh; colors are painted afterwards. */
export const shapeKey = (l: CreatureLook) => [l.body, l.ears, l.horns, l.tail, l.wings, l.back, l.pattern, l.held].join('-');

const cell = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export function sculpt(look: CreatureLook, size = 0.034): Sculpture {
  const plan = planCreature(look), raw = field(plan.prims), [ex, ey, es] = plan.eyes, cuts: Prim[] = [];
  const eyes = [-1, 1].map(s => { const z = frontOf(raw, ex * s, ey); return { at: [ex * s, ey, z] as Vec3, normal: normalAt(raw, ex * s, ey, z) }; });
  for (const { at, normal: n } of eyes) cuts.push(blob([at[0] + n[0] * .012, at[1] + n[1] * .012, at[2] + n[2] * .012], [es * .78, es, es * .36], { k: .05, ry: Math.atan2(n[0], n[2]) }));
  if (plan.mouth) for (const s of [-1, 1]) { const x = s * .075, y = plan.mouth[0] + .1; const z = frontOf(raw, x, y); cuts.push(limb([x, y, z + .02], [x, y, z + .005], .02, .018, { k: .02 })); }

  const f = field(plan.prims, cuts), [lo, hi] = bounds(plan.prims, size * 2.5), { pos, idx } = toMesh(f, lo, hi, size), n = pos.length / 3;
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), rig = new Float32Array(n * 2), paint = new Float32Array(n * PAINTS), w = new Float64Array(6);
  const cheeks = [-1, 1].map(s => [plan.cheek[0] * s, plan.cheek[1], frontOf(raw, plan.cheek[0] * s, plan.cheek[1])]);
  let radius = 0;
  for (let v = 0; v < n; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    const q = normalAt(f, x, y, z), e = Math.max(-.014, Math.min(.014, f(x, y, z)));
    x -= q[0] * e; y -= q[1] * e; z -= q[2] * e;
    position.set([x, y, z], v * 3); normal.set(q, v * 3); f(x, y, z, w);
    radius = Math.max(radius, Math.hypot(x, z));
    if (plan.belly) { const [c, r] = plan.belly; w[0] = Math.max(w[0], (1 - smooth(.93, 1.05, Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]))) * smooth(-.1, .02, q[2])); }
    if (plan.shell && w[2] > .5) { // painted spiral
      const dy = y - plan.shell.at[1], dz = z - plan.shell.at[2], rho = Math.hypot(dy, dz) / plan.shell.r[1], swirl = smooth(.45, .7, Math.sin(Math.atan2(dy, dz) - rho * 9)) * smooth(.06, .16, rho);
      w[1] = 0; w[2] *= 1 - swirl; w[5] = 0; if (swirl > 0) w[1] = swirl;
    }
    let blush = 0;
    for (const c of cheeks) blush = Math.max(blush, (1 - smooth(.35, 1.1, Math.hypot((x - c[0]) / .12, (y - c[1]) / .08, (z - c[2]) / .13))) * .62);
    let mark = 0;
    if (look.pattern === 'spots' && q[2] < .75) { // rounded dots on a jittered grid
      const g = .3, gx = Math.floor(x / g), gy = Math.floor(y / g), gz = Math.floor(z / g);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const i = gx + a, j = gy + b, k = gz + c, h = i * 7.3 + j * 31.7 + k * 57.1; if (cell(h) < .45) continue; mark = Math.max(mark, 1 - smooth(.075, .095, Math.hypot(x - (i + .25 + cell(h + 1) * .5) * g, y - (j + .25 + cell(h + 2) * .5) * g, z - (k + .25 + cell(h + 3) * .5) * g))); }
    }
    if (look.pattern === 'stripes') mark = smooth(.35, .6, Math.sin(z * 15 + y * 3)) * smooth(.15, .5, q[1] + .25);
    paint.set([w[0], w[1], w[2], blush, w[4], mark], v * PAINTS);
    rig.set([plan.head(x, y, z) * (1 - Math.min(1, w[5])), Math.min(1, w[5]) * (x < 0 ? -1 : 1)], v * 2);
  }
  const mouth: Vec3[] = [];
  if (plan.mouth) { const [my, mw] = plan.mouth; for (let k = -6; k <= 6; k++) { const x = (k / 6) * mw, y = my - .55 * mw * (1 - (k / 6) ** 2); mouth.push([x, y, frontOf(f, x, y) + .001]); } }
  return { position, normal, index: new Uint32Array(idx), rig, paint, eyes, eyeSize: es, mouth, pivot: plan.pivot, wingRoot: plan.wingRoot, glow: plan.glow, hat: plan.hat, can: plan.can, radius };
}
