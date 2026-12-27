import { BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, Euler, ExtrudeGeometry, LatheGeometry, Matrix4, Quaternion, Shape, SphereGeometry, SplineCurve, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';

type V3 = [number, number, number];
const BALL = new SphereGeometry(1, 28, 20), PEBBLE = new SphereGeometry(1, 14, 10);

/** Collects small rounded parts and merges them into one mesh, so a whole flower is one draw call. */
export class Kit {
  private parts: { g: BufferGeometry; m: Matrix4; c: Color | null }[] = [];
  private stack = [new Matrix4()];

  within(at: V3, turn: V3, scale: number, draw: () => void) {
    this.stack.push(this.matrix(at, turn, [scale, scale, scale])); draw(); this.stack.pop(); return this;
  }
  private matrix(at: V3, turn: V3, scale: V3) { return this.stack.at(-1)!.clone().multiply(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...scale))); }
  add(g: BufferGeometry, color: string, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0], scale: number | V3 = 1) {
    this.parts.push({ g, m: this.matrix(at, turn, typeof scale === 'number' ? [scale, scale, scale] : scale), c: new Color(color) }); return this;
  }
  ball(color: string, at: V3, r: number | V3, turn: V3 = [0, 0, 0]) { return this.add((typeof r === 'number' ? r : Math.max(...r)) < 0.24 ? PEBBLE : BALL, color, at, turn, r); }
  capsule(color: string, r: number, length: number, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0]) { return this.add(new CapsuleGeometry(r, length, 6, 14), color, at, turn); }
  /** Add a geometry that already carries its own vertex colors. */
  paint(g: BufferGeometry) { this.parts.push({ g, m: this.stack.at(-1)!.clone(), c: null }); return this; }
  /** Spin a profile of [radius, height] points into a rounded solid. */
  spin(color: string, profile: [number, number][], at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0], scale: number | V3 = 1) { return this.add(spin(profile), color, at, turn, scale); }
  tube(color: string, pts: V3[], r0: number, r1 = r0) { return this.add(taper(pts, r0, r1), color); }
  ring(color: string, r: number, thick: number, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0], arc = Math.PI * 2) { return this.add(new TorusGeometry(r, thick, 10, 32, arc), color, at, turn); }

  build(): BufferGeometry {
    let nv = 0, ni = 0;
    for (const { g } of this.parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni);
    let v = 0, i = 0; const p = new Vector3(), q = new Matrix4();
    for (const { g, m, c } of this.parts) {
      const P = g.attributes.position, N = g.attributes.normal, n = P.count; q.copy(m).invert().transpose();
      for (let k = 0; k < n; k++) {
        p.fromBufferAttribute(P as BufferAttribute, k).applyMatrix4(m).toArray(pos, (v + k) * 3);
        p.fromBufferAttribute(N as BufferAttribute, k).transformDirection(q).toArray(nor, (v + k) * 3);
        if (c) c.toArray(col, (v + k) * 3); else { const K = g.attributes.color; col[(v + k) * 3] = K.getX(k); col[(v + k) * 3 + 1] = K.getY(k); col[(v + k) * 3 + 2] = K.getZ(k); }
      }
      if (g.index) for (let k = 0; k < g.index.count; k++) idx[i++] = v + g.index.getX(k); else for (let k = 0; k < n; k++) idx[i++] = v + k;
      v += n;
    }
    const out = new BufferGeometry();
    out.setAttribute('position', new BufferAttribute(pos, 3)); out.setAttribute('normal', new BufferAttribute(nor, 3)); out.setAttribute('color', new BufferAttribute(col, 3)); out.setIndex(new BufferAttribute(idx, 1));
    return out;
  }
}

export function spin(profile: [number, number][], segments = 44): BufferGeometry {
  const pts = profile[0][1] > profile.at(-1)![1] ? [...profile].reverse() : profile; // bottom to top keeps the outside facing out
  return new LatheGeometry(new SplineCurve(pts.map(p => new Vector2(...p))).getPoints(32).map(p => new Vector2(Math.max(p.x, 0.0001), p.y)), segments);
}
export function taper(points: V3[], r0: number, r1: number, segments = 20): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p))), g = new TubeGeometry(curve, segments, 1, 12), a = g.attributes.position as BufferAttribute, v = new Vector3();
  for (let i = 0; i <= segments; i++) {
    const o = curve.getPointAt(i / segments), r = r0 + ((r1 - r0) * i) / segments;
    for (let j = 0; j <= 12; j++) { const k = i * 13 + j; v.fromBufferAttribute(a, k).sub(o).multiplyScalar(r).add(o); a.setXYZ(k, v.x, v.y, v.z); }
  }
  return g;
}
export function puff(draw: (s: Shape) => void, depth: number, bevel: number): BufferGeometry {
  const s = new Shape(); draw(s);
  return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 18 });
}
/** A chunky slab of land with a fat rounded lip. */
export function slab(radius: (a: number) => number, bottom: number, top: number, bevel: number, seg = 144): BufferGeometry {
  const rings: ((r: number) => [number, number])[] = [];
  for (let i = 0; i <= 3; i++) rings.push(r => [((r - bevel) * i) / 3, top]);
  for (let i = 1; i <= 10; i++) { const t = ((i / 10) * Math.PI) / 2; rings.push(r => [r - bevel + Math.sin(t) * bevel, top - bevel + Math.cos(t) * bevel]); }
  rings.push(r => [r - 0.02, top - bevel - 0.05], r => [r - 0.12, bottom]);
  const pos: number[] = [], idx: number[] = [];
  for (const f of rings) for (let j = 0; j <= seg; j++) { const a = (j / seg) * 2 * Math.PI, [r, y] = f(radius(a)); pos.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; if (i) idx.push(a, a + 1, b); idx.push(b, a + 1, b + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
