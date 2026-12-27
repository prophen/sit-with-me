// @vitest-environment edge-runtime
/// <reference types="vite/client" />
import rateLimiter from '@convex-dev/rate-limiter/test';
import { convexTest } from 'convex-test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';

const setup = () => { const t = convexTest(schema, import.meta.glob('./**/*.ts')); rateLimiter.register(t); return t; };
const ann = 'a'.repeat(64), ben = 'b'.repeat(64), numbered = (i: number) => String(i).padStart(64, '0');
beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });

describe('desks', () => {
  it('gives each visitor one desk, and overflows politely', async () => {
    const t = setup(); await t.mutation(api.desks.sit, { secret: ann, minutes: 2 }); await t.mutation(api.desks.sit, { secret: ann, minutes: 10 });
    expect(await t.query(api.desks.list)).toHaveLength(1);
    for (let i = 0; i < 7; i++) await t.mutation(api.desks.sit, { secret: numbered(i), minutes: 25 });
    const spots = (await t.query(api.desks.list)).map(p => p.spot); expect(spots).toHaveLength(8); expect(new Set(spots.filter(s => s !== null)).size).toBe(6); expect(spots.filter(s => s === null)).toHaveLength(2);
  });
  it('never sends out anything that identifies an owner', async () => {
    const t = setup(); await t.mutation(api.desks.sit, { secret: ann, minutes: 2 });
    const owner = await t.run(async ctx => (await ctx.db.query('sessions').first())!.owner), [p] = await t.query(api.desks.list);
    expect(owner).not.toContain(ann); expect(Object.keys(p).sort()).toEqual(['face', 'id', 'spot', 'waves']); expect(owner.includes(p.face)).toBe(false);
  });
  it('frees the desk when time is up, but not if they stayed longer', async () => {
    const t = setup(); await t.mutation(api.desks.sit, { secret: ann, minutes: 2 }); vi.advanceTimersByTime(60_000); await t.mutation(api.desks.sit, { secret: ann, minutes: 10 });
    vi.advanceTimersByTime(3 * 60_000); await t.finishInProgressScheduledFunctions(); expect(await t.query(api.desks.list)).toHaveLength(1);
    vi.advanceTimersByTime(9 * 60_000); await t.finishInProgressScheduledFunctions(); expect(await t.query(api.desks.list)).toHaveLength(0);
    expect((await t.mutation(api.garden.add, { secret: ann, outcome: 'done' })).outcome).toBe('done'); // late answers still count
  });
  it('lets people wave at each other, not at themselves, and not forever', async () => {
    const t = setup(), id = await t.mutation(api.desks.sit, { secret: ann, minutes: 2 });
    await t.mutation(api.desks.wave, { secret: ben, id }); expect((await t.query(api.desks.list))[0].waves).toBe(1);
    await expect(t.mutation(api.desks.wave, { secret: ann, id })).rejects.toThrow('yourself');
    await expect((async () => { for (let i = 0; i < 20; i++) await t.mutation(api.desks.wave, { secret: ben, id }); })()).rejects.toThrow('slow_down');
  });
});
describe('garden', () => {
  it('needs a session for every plant', async () => {
    const t = setup(); await expect(t.mutation(api.garden.add, { secret: ann, outcome: 'done' })).rejects.toThrow('no_session');
    await t.mutation(api.desks.sit, { secret: ann, minutes: 2 }); await t.mutation(api.garden.add, { secret: ann, outcome: 'started' });
    await expect(t.mutation(api.garden.add, { secret: ann, outcome: 'started' })).rejects.toThrow('no_session'); expect(await t.query(api.garden.list)).toHaveLength(1);
  });
  it('lets only the owner remove a plant', async () => {
    const t = setup(); await t.mutation(api.desks.sit, { secret: ann, minutes: 2 }); const { id } = await t.mutation(api.garden.add, { secret: ann, outcome: 'done' });
    await expect(t.mutation(api.garden.remove, { secret: ben, id })).rejects.toThrow('not_yours'); await expect(t.mutation(api.garden.remove, { secret: 'ann', id })).rejects.toThrow('bad_secret');
    await t.mutation(api.garden.remove, { secret: ann, id }); expect(await t.query(api.garden.list)).toHaveLength(0);
  });
  it('slows down anyone planting a forest', async () => {
    const t = setup(); await expect((async () => { for (let i = 0; i < 12; i++) { await t.mutation(api.desks.sit, { secret: ann, minutes: 2 }); await t.mutation(api.garden.add, { secret: ann, outcome: 'done' }); } })()).rejects.toThrow('slow_down');
  });
});
describe('voice and coach', () => {
  it('says so when there are no keys, instead of failing later', async () => {
    const t = setup(); expect(await t.query(api.voice.able)).toEqual({ voice: false, coach: false });
    await expect(t.action(api.voice.pass, { secret: ann })).rejects.toThrow('no_voice'); await expect(t.action(api.coach.plan, { secret: ann, who: 'loaf', goal: 'x' })).rejects.toThrow('no_coach');
  });
  it('limits paid calls and refuses anyone without a proper secret', async () => {
    vi.stubEnv('ASSEMBLYAI_API_KEY', 'test'); const calls = vi.fn(async () => Response.json({ token: 'pass' })); vi.stubGlobal('fetch', calls);
    try {
      const t = setup(); await expect(t.action(api.voice.pass, { secret: 'nope' })).rejects.toThrow('bad_secret'); expect(calls).not.toHaveBeenCalled();
      await expect((async () => { for (let i = 0; i < 15; i++) expect(await t.action(api.voice.pass, { secret: ann })).toBe('pass'); })()).rejects.toThrow('slow_down'); expect(calls).toHaveBeenCalledTimes(10);
    } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
  });
});
