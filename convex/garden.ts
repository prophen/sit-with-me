import { ConvexError, v } from 'convex/values';
import { GARDEN_SIZE, plot } from '../shared/garden';
import { STARTER_PLANTS } from '../shared/starters';
import { mutation, query } from './_generated/server';
import { sessionOf } from './desks';
import { outcome } from './schema';
import { identify, limit } from './visitor';

const plant = v.object({ id: v.id('plants'), outcome, x: v.number(), z: v.number(), at: v.number() });
export const list = query({
  args: {}, returns: v.array(plant),
  handler: async ctx => (await ctx.db.query('plants').order('desc').take(GARDEN_SIZE)).map(p => ({ id: p._id, outcome: p.outcome, x: p.x, z: p.z, at: p._creationTime })),
});

/** One plant per session. The server picks the place. */
export const add = mutation({
  args: { secret: v.string(), outcome }, returns: plant,
  handler: async (ctx, { secret, outcome }) => {
    const { owner } = await identify(secret), s = await sessionOf(ctx, owner); if (!s) throw new ConvexError({ code: 'no_session' });
    await limit(ctx, 'plant', owner);
    const at = plot([...STARTER_PLANTS, ...(await ctx.db.query('plants').order('desc').take(GARDEN_SIZE))], `${s._id}${s.endsAt}`), id = await ctx.db.insert('plants', { owner, outcome, ...at });
    await ctx.db.delete('sessions', s._id); return { id, outcome, ...at, at: Date.now() };
  },
});

export const remove = mutation({
  args: { secret: v.string(), id: v.id('plants') }, returns: v.null(),
  handler: async (ctx, { secret, id }) => {
    const { owner } = await identify(secret), p = await ctx.db.get('plants', id);
    if (!p || p.owner !== owner) throw new ConvexError({ code: 'not_yours' });
    await ctx.db.delete('plants', id); return null;
  },
});
