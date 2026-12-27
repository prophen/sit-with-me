import { BufferAttribute, BufferGeometry, Color, Euler, Quaternion, Vector3 } from 'three';
import { PALETTE as C, type PlantLook } from '../../shared/appearance';
import { seeded } from '../../shared/random';
import { blob, bounds, field, limb, noodle, normalAt, smooth, toMesh, type Prim } from '../sculpt/sdf';
import { Kit } from './kit';

/** Trees and bushes are sculpted like the creatures: one soft form each, never a pile of balls. */
function form(prims: Prim[], paint: (y: number, ny: number) => Color, size: number): BufferGeometry {
  const f = field(prims), [lo, hi] = bounds(prims, size * 2.5), { pos, idx } = toMesh(f, lo, hi, size), n = pos.length / 3, nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    const q = normalAt(f, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]), e = Math.max(-0.03, Math.min(0.03, f(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2])));
    for (let k = 0; k < 3; k++) pos[v * 3 + k] -= q[k] * e;
    nor.set(q, v * 3); paint(pos[v * 3 + 1], q[1]).toArray(col, v * 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setAttribute('color', new BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

const CROWNS: { crown: Prim[]; trunk: Prim[] }[] = [
  { // Gumdrop: plump at the bottom, with a tip that flops to one side
    crown: [blob([0, 1.28, 0], [0.86, 0.6, 0.82]), blob([0.02, 1.85, 0], [0.58, 0.62, 0.56], { k: 0.5 }), blob([0.1, 2.42, 0], [0.27, 0.42, 0.27], { k: 0.45 }), blob([0.27, 2.78, 0.02], [0.14, 0.15, 0.14], { k: 0.32 })],
    trunk: [limb([0, 0.1, 0], [0.02, 1.1, 0], 0.2, 0.15)],
  },
  { // Toy pine: three soft skirts, poured one over the next
    crown: [[1.02, 0.92, 0.3], [1.62, 0.7, 0.28], [2.16, 0.46, 0.27]].map(([y, r, h]) => blob([0, y, 0], [r, h, r], { k: 0.14 })).concat([blob([0, 1.35, 0], [0.52, 0.5, 0.52], { k: 0.2 }), blob([0, 1.92, 0], [0.36, 0.45, 0.36], { k: 0.2 }), blob([0, 2.52, 0], [0.17, 0.36, 0.17], { k: 0.26 })]),
    trunk: [limb([0, 0.1, 0], [0, 0.95, 0], 0.18, 0.15)],
  },
  { // Windswept: one long leaning crown on a curved trunk
    crown: [blob([0.12, 1.75, 0], [0.98, 0.5, 0.74], { rz: 0.16 }), blob([0.5, 2.1, 0], [0.62, 0.42, 0.56], { k: 0.5, rz: 0.2 }), blob([-0.55, 1.6, 0.06], [0.46, 0.32, 0.46], { k: 0.4 })],
    trunk: noodle([[-0.12, 0.05, 0], [-0.2, 0.55, 0], [0.02, 1.05, 0], [0.16, 1.55, 0]], 0.19, 0.14),
  },
];

/** Little raised leaves and fruit, laid flat against the surface. */
function dress(g: BufferGeometry, r: () => number, count: number, apart: number, ok: (p: Vector3, n: Vector3) => boolean, place: (at: [number, number, number], turn: [number, number, number]) => void) {
  const P = g.attributes.position, N = g.attributes.normal, put: Vector3[] = [], p = new Vector3(), n = new Vector3(), up = new Vector3(0, 0, 1), q = new Quaternion(), e = new Euler();
  for (let i = 0; i < 900 && put.length < count; i++) {
    const v = Math.floor(r() * P.count); p.fromBufferAttribute(P as BufferAttribute, v); n.fromBufferAttribute(N as BufferAttribute, v);
    if (!ok(p, n) || put.some(o => o.distanceTo(p) < apart)) continue;
    put.push(p.clone()); e.setFromQuaternion(q.setFromUnitVectors(up, n)); place([p.x, p.y, p.z], [e.x, e.y, e.z]);
  }
}

export function treeGeometry(look: PlantLook, variant: number): BufferGeometry {
  const { crown, trunk } = CROWNS[variant % CROWNS.length], r = seeded(`tree${variant}`), base = new Color(look.color), light = base.clone().lerp(new Color('#f4ff9a'), 0.42), shade = base.clone().lerp(new Color('#2f6fa0'), 0.22), c = new Color(), k = new Kit();
  const top = form(crown, (y, ny) => c.copy(shade).lerp(base, smooth(0.8, 1.5, y + ny * 0.3)).lerp(light, smooth(1.5, 2.9, y + ny * 0.45)), 0.062), roots = [0, 1, 2, 3].map(i => { const a = i * 1.57 + 0.6, x = trunk[0].t === 'c' ? trunk[0].a[0] : 0; return limb([x, 0.12, 0], [x + Math.cos(a) * 0.27, 0.01, Math.sin(a) * 0.27], 0.12, 0.07, { k: 0.12 }); });
  k.paint(form([...trunk, ...roots], () => c.set(C.wood), 0.05)).paint(top);
  const leaf = `#${light.clone().lerp(new Color('#ffffff'), 0.12).getHexString()}`;
  dress(top, r, 22, 0.34, (_, n) => n.y > -0.25, (at, turn) => k.within(at, turn, 1, () => { k.ball(leaf, [0, 0, 0.005], [0.085, 0.045, 0.02], [0, 0, r() * 6]); }));
  if (look.accent !== look.color) dress(top, r, 7, 0.55, (_, n) => n.y > -0.3 && n.y < 0.75, (at, turn) => k.within(at, turn, 1, () => { k.ball(look.accent, [0, 0, 0.045], 0.105); }));
  return k.build();
}

export function bushGeometry(look: PlantLook, variant: number): BufferGeometry {
  const r = seeded(`bush${variant}`), base = new Color(look.color), light = base.clone().lerp(new Color('#f4ff9a'), 0.4), shade = base.clone().lerp(new Color('#2f6fa0'), 0.2), c = new Color(), k = new Kit(), s = variant % 2 ? 1 : -1;
  const g = form([blob([0, 0.3, 0], [0.62, 0.36, 0.5]), blob([0.2 * s, 0.52, 0], [0.38, 0.34, 0.36], { k: 0.35 })], (y, ny) => c.copy(shade).lerp(base, smooth(0, 0.4, y + ny * 0.15)).lerp(light, smooth(0.4, 1.05, y + ny * 0.25)), 0.05);
  const leaf = `#${light.getHexString()}`; k.paint(g);
  dress(g, r, 14, 0.24, (p, n) => p.y > 0.12 && n.y > -0.2, (at, turn) => k.within(at, turn, 1, () => { k.ball(leaf, [0, 0, 0.004], [0.07, 0.038, 0.018], [0, 0, r() * 6]); }));
  dress(g, r, 6, 0.32, (p, n) => p.y > 0.18 && n.y < 0.85, (at, turn) => k.within(at, turn, 1, () => { k.ball(look.accent, [0, 0, 0.03], 0.068); }));
  return k.build();
}
