import { useCallback, useEffect, useRef, useState } from 'react';
import type { World } from '../../shared/entities';
import { step, toss } from '../../shared/life';
import { starterWorld } from '../../shared/starters';
import { uniforms } from '../scene/materials';

/** Runs the island in this browser. Convex queries and mutations replace this hook once the island is shared. */
export function useIsland(prepare: (w: World) => World) {
  const [world, set] = useState<World>(() => prepare(starterWorld(Date.now()))), ref = useRef(world);
  const apply = useCallback((f: (w: World) => World) => { const next = f(ref.current); if (next !== ref.current) { ref.current = next; set(next); } }, []);
  const night = () => uniforms.uNight.value > 0.7;
  useEffect(() => { const id = setInterval(() => apply(w => step(w, Date.now(), night())), 250); return () => clearInterval(id); }, [apply]);
  const feed = useCallback((x: number, z: number) => apply(w => toss(w, { x, z }, Date.now(), night())), [apply]);
  return { world, apply, feed };
}
