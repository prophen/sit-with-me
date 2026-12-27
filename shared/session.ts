/** A work session: your companion sits down with you, stays, and plants something afterwards. Pure functions over the world. */
import { PALETTE as C } from './appearance';
import type { CreatureEntity, PlantEntity, Spot, World } from './entities';
import { placeOf, route, Writer } from './life';
import { gap, towards } from './motion';
import { seeded } from './random';
import type { Outcome } from './steps';
import { DESK_SIDE, SEAT } from './terrain';

export type { Outcome };
export interface Session { goal: string; step: string; rung: number; who: string; minutes: number; startedAt: number; endsAt: number; /** Smaller and smaller steps for this goal. */ ladder: string[] }
export interface Entry { id: string; goal: string; who: string; outcome: Outcome; at: number; x: number; z: number }

const DAY = 86_400_000;
const put = (w: World, c: CreatureEntity, s: Writer, busyUntil: number): World => ({ ...w, creatures: w.creatures.map(o => (o.id === c.id ? { ...o, script: s.beats, scenes: o.scenes + 1, busyUntil } : o)) });
/** Long creatures need more room between their chair and the desk. */
export const seatFor = (c: CreatureEntity): Spot => ({ x: SEAT.x, z: SEAT.z - (c.look.body === 'fourLegged' ? 0.3 : c.look.body === 'long' ? 0.2 : 0) });

export function sitDown(world: World, who: string, now: number, already = false): World {
  const c = world.creatures.find(o => o.id === who); if (!c) return world;
  const seat = seatFor(c), here = already ? seat : placeOf(c, now), s = new Writer(here, now);
  if (gap(here, seat) > 0.05) s.go([...(gap(here, DESK_SIDE) < 0.1 || gap(here, seat) < 0.8 ? [] : route(here, DESK_SIDE, seeded(`${who}${now}`)) ?? [DESK_SIDE]), seat], 'run');
  s.do('work', DAY, { facing: 0 });
  return put(world, c, s, s.t);
}
/** Looks up from the desk and waits for your answer. */
export function lookUp(world: World, who: string, now: number): World {
  const c = world.creatures.find(o => o.id === who); if (!c) return world;
  const s = new Writer(placeOf(c, now), now).do('look', DAY); return put(world, c, s, s.t);
}

const BLOOMS = [C.coral, C.pink, C.sky, C.lavender, C.white, C.butter];
/** Finished things bloom. Starts become tulips. Showing up still leaves a mushroom. */
export function plantOf(e: Entry, plantedAt = 0): PlantEntity {
  const r = seeded(e.id), color = BLOOMS[Math.floor(r() * BLOOMS.length)], kind = ({ done: 'flower', started: 'tulip', later: 'mushroom' } as const)[e.outcome];
  return { id: e.id, kind: 'plant', name: e.goal, x: e.x, z: e.z, size: { done: 1.35, started: 1.15, later: 0.5 }[e.outcome], look: { type: kind, color, accent: kind === 'mushroom' ? C.cream : color === C.butter ? C.coral : C.butter }, plantedAt };
}

/** Gets up, runs to the new plant, and is glad about it whatever the outcome was. */
export function standUp(world: World, e: Entry, now: number): World {
  const c = world.creatures.find(o => o.id === e.who); if (!c) return world;
  const s = new Writer(placeOf(c, now), now).go([DESK_SIDE], 'walk');
  // Beside the plant, never behind it, so both are in view
  const near = 0.75 + c.size * 0.55; const r = seeded(e.id); for (const turn of [1.45, -1.45, 1, -1, 2, -2, 2.6, -2.6, 0, 3.1, 1.45, -1.45, 1, -1, 2, -2]) { const to = { x: e.x + Math.sin(turn) * near, z: e.z + Math.cos(turn) * near }, way = route(DESK_SIDE, to, r); if (way) { s.go(way, 'run', 'music'); break; } }
  const planted = s.t + 500, facing = towards(s.at, e);
  s.do('give', 1100, { facing }).do(e.outcome === 'later' ? 'look' : c.quirk.habit === 'spins' ? 'spin' : 'celebrate', 3200, { facing, emote: 'heart' }).do('look', 5000);
  return { ...put(world, c, s, s.t), plants: [...world.plants, plantOf(e, planted)] };
}
