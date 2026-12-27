/**
 * Sculpting in a distance field. Shapes melt into each other, then the result becomes one mesh,
 * which is why creatures look molded in one piece rather than assembled. No Three.js here, so it runs in a worker.
 */
const { sqrt, min, max, abs, ceil, cos, sin } = Math;
export type Vec3 = [number, number, number];

export const CHANNELS = { belly: 0, accent: 1, wing: 2, blush: 3, leaf: 4 } as const;
export type Channel = keyof typeof CHANNELS;

interface Base { /** blend softness */ k: number; /** paint channel, or -1 for body color */ ch: number; /** follows the wing flap */ wing: boolean }
interface Ellipsoid extends Base { t: 'e'; c: Vec3; r: Vec3; rz: number; ry: number; m: number[] | null }
interface Capsule extends Base { t: 'c'; a: Vec3; b: Vec3; ra: number; rb: number }
export type Prim = Ellipsoid | Capsule;
export interface PrimOptions { k?: number; ch?: Channel; wing?: boolean; rz?: number; ry?: number }

const base = (o: PrimOptions, k: number): Base => ({ k: o.k ?? k, ch: o.ch ? CHANNELS[o.ch] : -1, wing: !!o.wing });

export function blob(c: Vec3, r: Vec3, o: PrimOptions = {}): Prim {
  const rz = o.rz ?? 0, ry = o.ry ?? 0;
  // Inverse of (rotate about z, then about y), row-major
  const cy = cos(ry), sy = sin(ry), cz = cos(rz), sz = sin(rz);
  const m = rz || ry ? [cy * cz, sz, -sy * cz, -cy * sz, cz, sy * sz, sy, 0, cy] : null;
  return { t: 'e', c, r, rz, ry, m, ...base(o, 0.15) };
}
export const limb = (a: Vec3, b: Vec3, ra: number, rb: number, o: PrimOptions = {}): Prim => ({ t: 'c', a, b, ra, rb, ...base(o, 0.12) });

/** A tapering tube through points (Catmull-Rom). */
export function noodle(pts: Vec3[], r0: number, r1: number, o: PrimOptions = {}): Prim[] {
  const n = 7, at = (t: number): Vec3 => {
    const f = min(t * (pts.length - 1), pts.length - 1 - 1e-6), i = Math.floor(f), u = f - i;
    const p = [pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(pts.length - 1, i + 2)]];
    return [0, 1, 2].map(d => 0.5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * u + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * u * u + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * u ** 3)) as Vec3;
  };
  return Array.from({ length: n }, (_, i) => limb(at(i / n), at((i + 1) / n), r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n, { ...o, k: i ? 0.05 : o.k ?? 0.2 }));
}

const flip = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
export const mirror = (ps: Prim[]): Prim[] =>
  ps.flatMap(p => [p, p.t === 'c' ? { ...p, a: flip(p.a), b: flip(p.b) } : blobLike(p)]);
function blobLike(p: Ellipsoid): Prim {
  const q = blob(flip(p.c), p.r, { rz: -p.rz, ry: -p.ry }) as Ellipsoid;
  return { ...q, k: p.k, ch: p.ch, wing: p.wing };
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function distance(p: Prim, x: number, y: number, z: number): number {
  if (p.t === 'c') {
    const { a, b } = p, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], ax = x - a[0], ay = y - a[1], az = z - a[2];
    const h = clamp01((ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz + 1e-9)), qx = ax - bx * h, qy = ay - by * h, qz = az - bz * h;
    return sqrt(qx * qx + qy * qy + qz * qz) - (p.ra + (p.rb - p.ra) * h);
  }
  x -= p.c[0]; y -= p.c[1]; z -= p.c[2];
  if (p.m) { const m = p.m, X = m[0] * x + m[1] * y + m[2] * z, Y = m[3] * x + m[4] * y + m[5] * z; z = m[6] * x + m[7] * y + m[8] * z; x = X; y = Y; }
  const [a, b, c] = p.r;
  x /= a; y /= b; z /= c; const k0 = sqrt(x * x + y * y + z * z);
  x /= a; y /= b; z /= c; const k1 = sqrt(x * x + y * y + z * z);
  return k1 < 1e-6 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
}

/** Signed distance. When `w` is given it receives paint weights 0-4 and the wing weight at 5. */
export type Field = (x: number, y: number, z: number, w?: Float64Array) => number;

export function field(prims: Prim[], cuts: Prim[] = []): Field {
  return (x, y, z, w) => {
    let d = 1e3;
    if (w) w.fill(0);
    for (const p of prims) {
      const e = distance(p, x, y, z), h = clamp01(0.5 + (0.5 * (d - e)) / p.k);
      if (h <= 0) continue;
      d = d * (1 - h) + e * h - p.k * h * (1 - h);
      if (w) {
        const q = smooth(0.25, 0.75, h);
        for (let i = 0; i < 5; i++) w[i] *= 1 - q;
        w[5] *= 1 - h;
        if (p.ch >= 0) w[p.ch] += q;
        if (p.wing) w[5] += h;
      }
    }
    for (const p of cuts) { const e = -distance(p, x, y, z), h = clamp01(0.5 - (0.5 * (d - e)) / p.k); d = d * (1 - h) + e * h + p.k * h * (1 - h); }
    return d;
  };
}

export function normalAt(f: Field, x: number, y: number, z: number, e = 0.006): Vec3 {
  const nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e), l = sqrt(nx * nx + ny * ny + nz * nz) || 1;
  return [nx / l, ny / l, nz / l];
}

/** Walk in from the front until the surface is hit. */
export function frontOf(f: Field, x: number, y: number): number {
  let z = 1.8;
  for (let i = 0; i < 120; i++) { const d = f(x, y, z); if (d < 0.0006) break; z -= max(0.0015, d * 0.6); if (z < -2) return 0; }
  return z;
}

export function bounds(prims: Prim[], pad: number): [Vec3, Vec3] {
  const lo: Vec3 = [9, 9, 9], hi: Vec3 = [-9, -9, -9];
  const grow = (c: Vec3, r: number) => { for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], c[i] - r - pad); hi[i] = max(hi[i], c[i] + r + pad); } };
  for (const p of prims) if (p.t === 'c') { grow(p.a, p.ra); grow(p.b, p.rb); } else if (p.m) grow(p.c, max(...p.r)); else for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], p.c[i] - p.r[i] - pad); hi[i] = max(hi[i], p.c[i] + p.r[i] + pad); }
  return [lo, hi];
}

const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

/** Surface nets: turns the field into an even, closed mesh. */
export function toMesh(f: Field, lo: Vec3, hi: Vec3, s: number): { pos: number[]; idx: number[] } {
  const nx = ceil((hi[0] - lo[0]) / s) + 2, ny = ceil((hi[1] - lo[1]) / s) + 2, nz = ceil((hi[2] - lo[2]) / s) + 2, B = 4;
  const D = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) {
    const far = f(lo[0] + (I + 1.5) * s, lo[1] + (J + 1.5) * s, lo[2] + (K + 1.5) * s), skip = abs(far) > s * B * 2.2;
    for (let k = K; k < min(K + B, nz); k++) for (let j = J; j < min(J + B, ny); j++) for (let i = I; i < min(I + B, nx); i++) D[id(i, j, k)] = skip ? far : f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  }
  const offs = CORNERS.map(([a, b, c]) => a + nx * (b + ny * c)), at = new Int32Array(D.length).fill(-1), pos: number[] = [], idx: number[] = [], v = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const n0 = id(i, j, k); let inside = 0;
    for (let q = 0; q < 8; q++) { v[q] = D[n0 + offs[q]]; if (v[q] < 0) inside++; }
    if (inside === 0 || inside === 8) continue;
    let c = 0, x = 0, y = 0, z = 0;
    for (const [a, b] of EDGES) if (v[a] < 0 !== v[b] < 0) {
      const t = v[a] / (v[a] - v[b]), A = CORNERS[a], C = CORNERS[b];
      x += A[0] + (C[0] - A[0]) * t; y += A[1] + (C[1] - A[1]) * t; z += A[2] + (C[2] - A[2]) * t; c++;
    }
    at[n0] = pos.length / 3; pos.push(lo[0] + (i + x / c) * s, lo[1] + (j + y / c) * s, lo[2] + (k + z / c) * s);
  }
  const quad = (a: number, b: number, c: number, d: number, rev: boolean) => { if (min(a, b, c, d) >= 0) rev ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = D[id(i, j, k)] < 0;
    if (q !== D[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !q);
    if (q !== D[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !q);
    if (q !== D[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !q);
  }
  return { pos, idx };
}
