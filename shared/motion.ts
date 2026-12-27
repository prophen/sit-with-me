import type { Beat, Spot } from './entities';

/** Island units per second. */
export const SPEED: Record<Beat['gait'], number> = { creep: 0.42, walk: 0.6, run: 1.9 };

export interface Pose extends Spot { heading: number | null; moving: boolean }

/** The beat playing right now. Before the first it holds the first, after the last it holds the last. */
export function beatAt(script: Beat[], now: number): Beat {
  for (const b of script) if (now < b.endsAt) return b;
  return script[script.length - 1];
}
export const endOf = (script: Beat[]) => script[script.length - 1].endsAt;

/** Where a creature is during a beat. Nothing about movement is stored except this beat. */
export function poseAt(a: Beat, now: number): Pose {
  const span = a.arrivesAt - a.startedAt, t = span <= 0 ? 1 : Math.min(1, Math.max(0, (now - a.startedAt) / span));
  const dx = a.to.x - a.from.x, dz = a.to.z - a.from.z, far = Math.hypot(dx, dz) > 0.02, moving = far && t > 0 && t < 1;
  const eased = t < 0.1 ? (5 * t * t) / 0.9 : t > 0.9 ? 1 - (5 * (1 - t) ** 2) / 0.9 : (t - 0.05) / 0.9; // soft start and stop
  return { x: a.from.x + dx * eased, z: a.from.z + dz * eased, heading: moving ? Math.atan2(dx, dz) : t >= 1 ? a.facing ?? (far ? Math.atan2(dx, dz) : null) : null, moving };
}
export const towards = (a: Spot, b: Spot) => Math.atan2(b.x - a.x, b.z - a.z);
export const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
