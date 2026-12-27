import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export const outcome = v.union(v.literal('done'), v.literal('started'), v.literal('later'));

/** What people are working on is never sent here. The island only knows that somebody sat down. */
export default defineSchema({
  sessions: defineTable({
    /** Hash of the visitor's secret. Never returned to a browser. */
    owner: v.string(),
    /** Picks which small creature stands in for this visitor. Cannot be turned back into the secret or the owner. */
    face: v.string(),
    /** Which guest desk, or null when they are all taken. */
    spot: v.union(v.number(), v.null()),
    endsAt: v.number(),
    /** Turned off by a scheduled function when time is up. */
    working: v.boolean(),
    waves: v.number(),
  }).index('by_owner', ['owner']).index('by_working', ['working']),
  plants: defineTable({ owner: v.string(), outcome, x: v.number(), z: v.number() }),
});
