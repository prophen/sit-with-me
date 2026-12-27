import { ConvexError, v } from 'convex/values';
import { GUEST_DESKS } from '../shared/terrain';
import { internal } from './_generated/api';
import { internalMutation, mutation, query, type MutationCtx } from './_generated/server';
import { identify, limit } from './visitor';

const DAY = 86_400_000;
export const sessionOf = (ctx: MutationCtx, owner: string) => ctx.db.query('sessions').withIndex('by_owner', q => q.eq('owner', owner)).unique();

/** Everyone working right now. */
export const list = query({
  args: {}, returns: v.array(v.object({ id: v.id('sessions'), face: v.string(), spot: v.union(v.number(), v.null()), waves: v.number() })),
  handler: async ctx => (await ctx.db.query('sessions').withIndex('by_working', q => q.eq('working', true)).take(200)).map(s => ({ id: s._id, face: s.face, spot: s.spot, waves: s.waves })),
});

/** Sit down, or stay longer. A visitor has one desk however many tabs are open. */
export const sit = mutation({
  args: { secret: v.string(), minutes: v.union(v.literal(2), v.literal(10), v.literal(25)) }, returns: v.id('sessions'),
  handler: async (ctx, { secret, minutes }) => {
    const { owner, face } = await identify(secret); await limit(ctx, 'sit', owner);
    const mine = await sessionOf(ctx, owner), endsAt = Date.now() + minutes * 60_000; let spot = mine?.working ? mine.spot : null;
    if (spot === null) { const taken = new Set((await ctx.db.query('sessions').withIndex('by_working', q => q.eq('working', true)).take(200)).map(s => s.spot)); const free = GUEST_DESKS.findIndex((_, i) => !taken.has(i)); spot = free < 0 ? null : free; }
    const row = { owner, face, spot, endsAt, working: true, waves: mine?.working ? mine.waves : 0 };
    let id = mine?._id; if (id) await ctx.db.replace('sessions', id, row); else id = await ctx.db.insert('sessions', row);
    await ctx.scheduler.runAt(endsAt + 20_000, internal.desks.clockOut, { id, endsAt }); return id;
  },
});

/** Frees the desk when time is up, whether or not the browser is still open. Does nothing if the visitor stayed longer. */
export const clockOut = internalMutation({
  args: { id: v.id('sessions'), endsAt: v.number() }, returns: v.null(),
  handler: async (ctx, { id, endsAt }) => {
    const s = await ctx.db.get('sessions', id); if (!s || s.endsAt !== endsAt) return null;
    if (s.working) { await ctx.db.patch('sessions', id, { working: false, spot: null }); await ctx.scheduler.runAfter(DAY, internal.desks.clockOut, { id, endsAt }); } // a day to come back and say how it went
    else await ctx.db.delete('sessions', id);
    return null;
  },
});

export const wave = mutation({
  args: { secret: v.string(), id: v.id('sessions') }, returns: v.null(),
  handler: async (ctx, { secret, id }) => {
    const { owner } = await identify(secret), s = await ctx.db.get('sessions', id);
    if (!s?.working) throw new ConvexError({ code: 'gone' }); if (s.owner === owner) throw new ConvexError({ code: 'yourself' });
    await limit(ctx, 'wave', owner); await ctx.db.patch('sessions', id, { waves: s.waves + 1 }); return null;
  },
});
