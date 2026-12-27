import { HOUR, MINUTE, RateLimiter } from '@convex-dev/rate-limiter';
import { ConvexError } from 'convex/values';
import { components } from './_generated/api';
import type { ActionCtx, MutationCtx } from './_generated/server';

/** Each limit is checked per visitor, then for the whole island, because making a new visitor is free. */
const DAY = 24 * HOUR;
const limiter = new RateLimiter(components.rateLimiter, {
  sit: { kind: 'token bucket', rate: 20, period: HOUR, capacity: 8 }, sitAll: { kind: 'token bucket', rate: 1500, period: HOUR, capacity: 200 },
  plant: { kind: 'token bucket', rate: 20, period: HOUR, capacity: 8 }, plantAll: { kind: 'token bucket', rate: 1500, period: HOUR, capacity: 200 },
  wave: { kind: 'token bucket', rate: 20, period: MINUTE, capacity: 6 }, waveAll: { kind: 'token bucket', rate: 600, period: MINUTE, capacity: 200 },
  // These two cost money, so the island also has a daily ceiling
  voice: { kind: 'token bucket', rate: 30, period: HOUR, capacity: 10 }, voiceAll: { kind: 'fixed window', rate: 1500, period: DAY },
  coach: { kind: 'token bucket', rate: 40, period: HOUR, capacity: 12 }, coachAll: { kind: 'fixed window', rate: 3000, period: DAY },
});
export async function limit(ctx: MutationCtx | ActionCtx, name: 'sit' | 'plant' | 'wave' | 'voice' | 'coach', owner: string) {
  for (const s of [await limiter.limit(ctx, name, { key: owner }), await limiter.limit(ctx, `${name}All`)]) if (!s.ok) throw new ConvexError({ code: 'slow_down', retryAfter: s.retryAfter });
}

async function digest(text: string) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join(''); }
/** A visitor is whoever holds the secret. Only its hash is stored, so reading the database does not let anyone pose as a visitor. */
export async function identify(secret: string) {
  if (!/^[0-9a-f]{64}$/.test(secret)) throw new ConvexError({ code: 'bad_secret' });
  return { owner: await digest(`owner:${secret}`), face: (await digest(`face:${secret}`)).slice(0, 12) };
}
