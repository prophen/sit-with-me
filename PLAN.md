# Plan: company for the thing you're avoiding

Say what you've been putting off. The island suggests a tiny first step, and a creature sits down and works beside you until it's done.

**Who it's for:** anyone who finds a task easier with someone else in the room, and who doesn't want a stranger on a webcam.

## The session
1. **What have you been putting off?** Type it (later: say it). Pick one of six companions.
2. **Just this much first.** A first step you can edit or make smaller. 2, 10 or 25 minutes.
3. **Work.** Your companion runs to the desk and works. "I'm stuck" asks what's in the way and answers that. A small floating window keeps your companion beside your other work.
4. **How did it go?** Did it, made a start, or not this time. Something gets planted every time.

No streaks, scores or guilt. Two minutes counts.

## Build order
| Step | What | State |
|---|---|---|
| 1 | Solo sessions in one browser, typed, ready-made first steps | Built |
| 2 | Convex: shared island, server timers, one desk per person working now, waves, shared garden, limits | Built on a development deployment |
| 3 | AssemblyAI: say the goal, "I'm stuck" and the finish. A model writes the first steps, with the ready-made ones as the fallback | Built on a development deployment |
| 4 | Next. Deploy, build log, demo video | |

## Rules for the shared version
- Others see that you are working, never on what. The first screen says where words go, and has a switch to keep them in the browser.
- Everyone at a desk is a real person, apart from the resident sitting with you.
- If the island cannot be reached, a session still works from start to finish.

## Cut
Matching with a chosen partner, accounts, streaks, chat, making new creatures (`shared/parse.ts`, `shared/recipe.ts` and `src/ui/Panels.tsx` still hold that work and are not used).
