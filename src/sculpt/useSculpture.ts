import { useEffect, useState } from 'react';
import type { CreatureLook } from '../../shared/appearance';
import { shapeKey, type Sculpture } from './sculpt';

/** Sculpting takes a fraction of a second, so it happens off the main thread and each shape is made once. */
const cache = new Map<string, Promise<Sculpture>>(), waiting = new Map<string, (s: Sculpture) => void>();
let workers: Worker[] = [], next = 0;

function request(look: CreatureLook): Promise<Sculpture> {
  const key = shapeKey(look), hit = cache.get(key);
  if (hit) return hit;
  if (!workers.length) workers = Array.from({ length: Math.min(6, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) }, () => {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<{ key: string; sculpture: Sculpture }>) => { waiting.get(e.data.key)?.(e.data.sculpture); waiting.delete(e.data.key); };
    return w;
  });
  const p = new Promise<Sculpture>(done => { waiting.set(key, done); });
  cache.set(key, p);
  workers[next++ % workers.length].postMessage({ key, look });
  return p;
}

/** Starts sculpting before anything needs the shape. */
export const sculptEarly = (looks: CreatureLook[]) => looks.forEach(l => void request(l));

export function useSculpture(look: CreatureLook): Sculpture | null {
  const [made, setMade] = useState<Sculpture | null>(null), key = shapeKey(look);
  useEffect(() => { let live = true; void request(look).then(s => live && setMade(s)); return () => { live = false; }; }, [key]); // eslint-disable-line
  return made;
}
