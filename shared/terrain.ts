/** The island's shape. Pure math, shared by the renderer now and the server simulation later. */
const { sin, cos, atan2, hypot, exp } = Math;

export const GROUND = 0.95;
export const HILL_TOP = 1.95;
export const HILL = { x: -2.9, z: -2.9 };
export const POND = { x: 3.35, z: 1.7 };
export const LIGHTHOUSE = { x: 8.75, z: -2.9 };

const near = (a: number, c: number, w: number) => {
  const d = atan2(sin(a - c), cos(a - c));
  return exp((-d * d) / w);
};
export const grassRadius = (a: number) => 7.1 + 0.4 * sin(2 * a + 0.6) + 0.28 * sin(3 * a + 2) + 0.12 * sin(5 * a);
export const sandRadius = (a: number) => grassRadius(a) + 1.15 + 0.3 * sin(2 * a + 2.4) + 2.5 * near(a, -0.32, 0.07) + 0.6 * near(a, 1.7, 0.15);
export const hillRadius = (a: number) => 2.45 + 0.16 * sin(3 * a);
export const pondRadius = (a: number) => 1.5 + 0.12 * sin(2 * a + 1) + 0.08 * sin(3 * a);

export const STEPPING_STONES: [number, number][] = [[0.1, 6.35], [-0.15, 5.5], [0.1, 4.65], [-0.05, 3.8], [-0.05, 3], [-0.45, 2.15], [-0.6, 1.3], [-0.75, 0.45], [-1, -0.35]];

/** The work desk. Creatures reach the seat from the side. */
export const DESK = { x: 1.3, z: 4.1 };
export const SEAT = { x: 1.3, z: 3.3 };
export const DESK_SIDE = { x: 0, z: 3.45 };
/** Where other people sit. Everyone at one of these is a real person. The easiest to see from your own desk fill first. */
export const GUEST_DESKS = [{ x: 3.7, z: -0.75 }, { x: -1.9, z: -1.3 }, { x: 5.4, z: -0.75 }, { x: 2, z: -0.75 }, { x: -2.1, z: 5.5 }, { x: -3.8, z: -1.25 }];

/** Solid things creatures walk around: x, z, radius. */
export const OBSTACLES: [number, number, number][] = [
  [HILL.x, HILL.z, 2.95], [POND.x, POND.z, 2.15], [1.3, 3.7, 1.05], [2, -1, 0.9], [3.7, -1, 0.9], [5.4, -1, 0.9], [-2.1, 5.2, 0.9],
  [2.7, -3.1, 1.2], [3.75, -2.3, 0.9], [1.75, -2.35, 0.8], [3.8, -3.7, 0.9], [1.3, -3.4, 0.7],
  [-5.35, -0.6, 0.7], [-0.1, -5.3, 0.8], [1.6, -5.4, 0.7], [5.2, -2.6, 0.7], [-5.6, 1.4, 0.6],
];

export function isWalkable(x: number, z: number, margin = 0.7): boolean {
  if (hypot(x, z) > grassRadius(atan2(z, x)) - margin) return false;
  return OBSTACLES.every(([ox, oz, r]) => hypot(x - ox, z - oz) > r);
}

export function isPathClear(ax: number, az: number, bx: number, bz: number): boolean {
  const steps = Math.ceil(hypot(bx - ax, bz - az) / 0.08);
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0;
    if (!isWalkable(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
  }
  return true;
}

export function heightAt(x: number, z: number): number {
  const hx = x - HILL.x, hz = z - HILL.z;
  if (hypot(hx, hz) < hillRadius(atan2(hz, hx)) - 0.3) return HILL_TOP;
  const r = hypot(x, z), a = atan2(z, x);
  return r < grassRadius(a) - 0.15 ? GROUND : 0.24;
}

export const LANTERNS: [x: number, z: number, turn: number][] = [[4.35, 4.35, 0.2], [0.55, 1.9, -0.3], [-1.55, 0.9, 0.3]];
