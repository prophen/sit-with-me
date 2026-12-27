import { GROUND } from './terrain';

/** Butterflies and gulls follow the clock, so a creature that is scared of one is scared of it on every screen. */
const { sin, cos } = Math;
const seconds = (now: number) => (now % 86_400_000) / 1000;
const HOMES = [[-3.4, 2.6], [-1.2, 4.6], [3.6, 4.4]];

export function butterflyAt(i: number, now: number) {
  const t = seconds(now), a = t * 0.42 + i * 2;
  return { x: HOMES[i][0] + sin(a) * 1.7, y: GROUND + 1.3 + sin(t * 1.7 + i) * 0.22, z: HOMES[i][1] + sin(a * 2) * 0.9, turn: a };
}
/** Gulls drift in a wide figure of eight that passes low over the meadow. */
export function gullAt(i: number, now: number) {
  const a = seconds(now) * 0.11 + i * 0.42, x = 10.5 * sin(a), z = 7 * sin(2 * a) + 0.5, vx = 10.5 * cos(a), vz = 14 * cos(2 * a);
  return { x, y: 4.1 + i * 0.5 + 2.4 * Math.min(1, (x * x + z * z) / 60), z, turn: Math.atan2(vx, vz) };
}
export const BUTTERFLIES = HOMES.length, GULLS = 3;
