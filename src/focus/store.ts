import { z } from 'zod';
import type { Entry, Session } from '../../shared/session';

/** Everything stays in this browser for now. Goals are private. */
const session = z.object({ goal: z.string(), step: z.string(), rung: z.number(), who: z.string(), minutes: z.number(), startedAt: z.number(), endsAt: z.number(), ladder: z.array(z.string()).default([]) });
const entries = z.array(z.object({ id: z.string(), goal: z.string(), who: z.string(), outcome: z.enum(['done', 'started', 'later']), at: z.number(), x: z.number(), z: z.number() }));
function read<T>(key: string, shape: z.ZodType<T>, otherwise: T): T { try { return shape.parse(JSON.parse(localStorage.getItem(key)!)); } catch { return otherwise; } }
function write(key: string, v: unknown) { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* private browsing: the session still works, it just will not survive a reload */ } }

export const loadConnected = () => read('island.connected', z.boolean(), true);
export const saveConnected = (on: boolean) => write('island.connected', on);
export const loadSession = () => read<Session | null>('island.session', session, null);
export const saveSession = (s: Session | null) => write('island.session', s);
export const loadEntries = (): Entry[] => read('island.garden', entries, []);
/** The island has room for about this many. Older plants make way. */
export const isShared = (e: { id: string }) => !e.id.startsWith('yours-');
export const saveEntries = (e: Entry[]) => write('island.garden', e.slice(-40));
