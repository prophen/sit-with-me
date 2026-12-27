import type { Spot } from './entities';
import { gap } from './motion';
import { seeded } from './random';
import { DESK, GUEST_DESKS, isWalkable, STEPPING_STONES } from './terrain';

/** How many visitor plants the island shows. Older ones make way. */
export const GARDEN_SIZE = 40;
/** A dozen plants at full size, then a little smaller each time so a full garden still has gaps in it. */
export const sizeAmong = (visitorPlants: number) => 1 - 0.38 * Math.min(1, Math.max(0, visitorPlants - 12) / (GARDEN_SIZE - 12));

const isOpen = (p: Spot) => isWalkable(p.x, p.z, 0.5) && STEPPING_STONES.every(([x, z]) => gap({ x, z }, p) >= 0.6) && gap(p, DESK) >= 1.6
  && !(Math.abs(p.x - DESK.x) < 1.25 && p.z > DESK.z) /* keep the view of the desk clear */ && GUEST_DESKS.every(d => gap(d, p) >= 1.3);
/** Somewhere open that is not already growing something: near the desk while there is room, then the emptiest spot in view that a companion can walk to (not behind the pond). Runs on the server, and in the browser when offline. */
export function plot(plants: Spot[], seed: string): Spot {
  const r = seeded(seed), room = (p: Spot) => Math.min(99, ...plants.map(o => gap(o, p))); let best: Spot = { x: -0.9, z: 5.4 }, most = -1;
  for (let i = 0; i < 160; i++) { const p = { x: r(-4.6, 4.8), z: r(2.3, 6.3) }; if (isOpen(p) && room(p) > 0.85) return p; }
  for (let i = 0; i < 400; i++) { const p = { x: r(-6.2, 5), z: r(-0.6, 6.8) }; if (!isOpen(p)) continue; const n = room(p); if (n > most) { most = n; best = p; } }
  return best;
}
