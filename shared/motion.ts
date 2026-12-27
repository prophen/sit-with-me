import type { Activity, Spot } from './entities';

export const WALK_SPEED = 0.55; // island units per second

export interface Pose extends Spot { heading: number | null; moving: boolean; done: boolean }

/** Where a creature is right now, worked out from its stored activity. */
export function poseAt(a: Activity, now: number): Pose {
  const span = a.arrivesAt - a.startedAt, raw = span <= 0 ? 1 : (now - a.startedAt) / span, t = Math.min(1, Math.max(0, raw));
  const dx = a.to.x - a.from.x, dz = a.to.z - a.from.z, far = Math.hypot(dx, dz) > 0.02, moving = far && t > 0 && t < 1;
  const eased = t < 0.1 ? (5 * t * t) / 0.9 : t > 0.9 ? 1 - (5 * (1 - t) ** 2) / 0.9 : (t - 0.05) / 0.9; // soft start and stop
  return { x: a.from.x + dx * eased, z: a.from.z + dz * eased, heading: moving ? Math.atan2(dx, dz) : t >= 1 ? a.facing ?? (far ? Math.atan2(dx, dz) : null) : null, moving, done: now >= a.endsAt };
}

export function walk(kind: Activity['kind'], from: Spot, to: Spot, now: number, stayMs: number, extra: Partial<Activity> = {}): Activity {
  const arrivesAt = now + (Math.hypot(to.x - from.x, to.z - from.z) / WALK_SPEED) * 1000;
  return { kind, from, to, startedAt: now, arrivesAt, endsAt: arrivesAt + stayMs, ...extra };
}
