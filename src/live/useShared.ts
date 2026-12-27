import { ConvexReactClient, useConvexConnectionState, useMutation, useQuery } from 'convex/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import type { Outcome } from '../../shared/session';

export interface Person { id: string; face: string; spot: number | null; waves: number }
export interface Planted { id: string; outcome: Outcome; x: number; z: number; at: number }
export interface Shared {
  /** solo: built without Convex. away: cannot reach it. Sessions work in every state. */
  status: 'solo' | 'joining' | 'away' | 'live';
  /** Everyone else working right now. */
  people: Person[];
  /** How many waves this visitor has had this session. */
  waves: number;
  garden: Planted[] | null;
  sit(minutes: number): Promise<unknown>; wave(id: string): Promise<unknown>; plant(outcome: Outcome): Promise<Planted>; remove(id: string): Promise<unknown>;
}

const url = import.meta.env.VITE_CONVEX_URL as string | undefined;
export const client = url ? new ConvexReactClient(url) : null;

/** A random secret that proves later writes come from the same visitor. It is sent only to the server, which keeps only its hash. */
const secret = (() => {
  const make = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { const old = localStorage.getItem('island.secret'); if (old && /^[0-9a-f]{64}$/.test(old)) return old; const s = make(); localStorage.setItem('island.secret', s); return s; } catch { return make(); }
})();
/** Matches convex/visitor.ts, so this browser can tell which person is itself. */
async function myFace() { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`face:${secret}`)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 12); }

const nobody: Person[] = [], no = () => Promise.reject(new Error('Not connected'));
const solo: Shared = { status: 'solo', people: nobody, waves: 0, garden: null, sit: no, wave: no, plant: no, remove: no };

function useLive(): Shared {
  const all = useQuery(api.desks.list), garden = useQuery(api.garden.list), { isWebSocketConnected, hasEverConnected } = useConvexConnectionState(), [face, setFace] = useState<string | null>(null), [late, setLate] = useState(false);
  const sit = useMutation(api.desks.sit), wave = useMutation(api.desks.wave), add = useMutation(api.garden.add), remove = useMutation(api.garden.remove);
  useEffect(() => { void myFace().then(setFace); }, []);
  useEffect(() => { const id = setTimeout(() => setLate(true), 5000); return () => clearTimeout(id); }, []);
  const people = useMemo(() => (face && all ? all.filter(p => p.face !== face) : nobody), [all, face]);
  return {
    status: isWebSocketConnected && all && garden ? 'live' : hasEverConnected ? (isWebSocketConnected ? 'joining' : 'away') : late ? 'away' : 'joining', people, waves: all?.find(p => p.face === face)?.waves ?? 0, garden: garden ?? null,
    sit: useCallback(m => sit({ secret, minutes: m as 2 | 10 | 25 }), [sit]), wave: useCallback(id => wave({ secret, id: id as Id<'sessions'> }), [wave]),
    plant: useCallback(outcome => add({ secret, outcome }), [add]), remove: useCallback(id => remove({ secret, id: id as Id<'plants'> }), [remove]),
  };
}
/** Chosen once when the page loads, so hooks always run in the same order. */
export const useShared: () => Shared = client ? useLive : () => solo;
