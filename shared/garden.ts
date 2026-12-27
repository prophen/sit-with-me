import type { Spot } from './entities';
import { gap } from './motion';
import { seeded } from './random';
import { DESK, GUEST_DESKS, isWalkable, STEPPING_STONES } from './terrain';

/** How many visitor plants the island shows. Older ones make way. */
export const GARDEN_SIZE = 40;
/** Somewhere open that is not already growing something. Runs on the server, and in the browser when offline. */
export function plot(plants: Spot[], seed: string): Spot {
  const r = seeded(seed); let best: Spot = { x: -0.9, z: 5.4 }, most = -1;
  for (let i = 0; i < 160; i++) {
    const p = { x: r(-4.6, 4.8), z: r(2.3, 6.3) }; if (!isWalkable(p.x, p.z, 0.5) || STEPPING_STONES.some(([x, z]) => gap({ x, z }, p) < 0.6) || gap(p, DESK) < 1.6 || (Math.abs(p.x - DESK.x) < 1.25 && p.z > DESK.z) /* keep the view of the desk clear */ || GUEST_DESKS.some(d => gap(d, p) < 1.3)) continue;
    const room = Math.min(99, ...plants.map(o => gap(o, p))); if (room > 0.75) return p; if (room > most) { most = room; best = p; }
  }
  return best;
}
