import { useEffect, useRef, useState } from 'react';
import type { Activity, CreatureEntity, PlantEntity } from '../../shared/entities';
import { poseAt, walk } from '../../shared/motion';
import { seeded } from '../../shared/random';
import { isPathClear, isWalkable } from '../../shared/terrain';
import { uniforms } from '../scene/materials';
import { STARTER_CREATURES } from '../../shared/starters';
import { wateringStance } from './stance';

function choose(c: CreatureEntity, all: CreatureEntity[], plants: PlantEntity[], now: number, night: boolean): Activity {
  const r = seeded(`${c.id}:${Math.floor(now / 1000)}`), here = poseAt(c.activity, now), from = { x: here.x, z: here.z };
  if (night && r() < 0.8) return walk('nap', from, from, now, r(12, 20) * 1000);
  if (c.traits.includes('gardener') && r() < 0.75) {
    const beds = plants.filter(p => (p.look.type === 'flower' || p.look.type === 'tulip') && p.id !== c.activity.targetId);
    for (let i = 0; i < 40; i++) {
      const p = beds[Math.floor(r() * beds.length)], facing = r(-0.6, 1.4), to = wateringStance(p, c.size, facing);
      if (isWalkable(to.x, to.z) && isPathClear(from.x, from.z, to.x, to.z) && Math.hypot(to.x - from.x, to.z - from.z) < 5) return walk('tend', from, to, now, 7000, { facing, targetId: p.id });
    }
  }
  if (r() < 0.45) return walk('idle', from, from, now, r(3, 7) * 1000);
  for (let i = 0; i < 30; i++) {
    const a = r(0, Math.PI * 2), d = r(1, 3.2), to = { x: from.x + Math.cos(a) * d, z: from.z + Math.sin(a) * d };
    const crowded = all.some(o => o.id !== c.id && Math.hypot(o.activity.to.x - to.x, o.activity.to.z - to.z) < 1.5);
    if (!crowded && to.z > -1.8 && isPathClear(from.x, from.z, to.x, to.z)) return walk('wander', from, to, now, r(3, 8) * 1000, { facing: r(-0.7, 0.7) });
  }
  return walk('idle', from, from, now, 4000);
}

/**
 * Milestone 1 stand-in for the server simulation. It writes the same kind of activity records Convex will,
 * so the renderer does not change when the island becomes shared.
 */
export function useLocalLife(plants: PlantEntity[]): CreatureEntity[] {
  const [creatures, set] = useState(() => { const now = Date.now(); return STARTER_CREATURES.map((c, i) => ({ ...c, activity: { ...c.activity, startedAt: now, arrivesAt: now, endsAt: now + 3500 + i * 1700 } })); });
  const ref = useRef(creatures);
  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now(), list = ref.current;
      if (!list.some(c => now >= c.activity.endsAt)) return;
      const next = [...list];
      next.forEach((c, i) => { if (now >= c.activity.endsAt) next[i] = { ...c, activity: choose(c, next, plants, now, uniforms.uNight.value > 0.7) }; });
      ref.current = next; set(next);
    }, 400);
    return () => clearInterval(id);
  }, [plants]);
  return creatures;
}
