<img src="assets/icon.svg" width="64" height="64" alt="">

# The Island That Never Sleeps

Company for the thing you've been putting off. Say what you're avoiding, get a tiny first step, and a creature on a 3D island sits down and works beside you until it's done. No camera, no chat, no streaks. Made for Build Break Week 2.

![The island by day](design/look-dev/stills/app-day.jpg)

## Status

| Step | State |
| --- | --- |
| 1. Sessions, typed | Working |
| 2. Shared island (Convex) | Working on a development deployment |
| 3. Voice and AI (AssemblyAI) | Not started |
| 4. Deployment | Not started |

The full plan is in [PLAN.md](PLAN.md).

What you type stays in your browser. Convex only learns that someone sat down, for how long, and what kind of plant they left. First steps come from a ready-made list (`shared/steps.ts`), not AI. The floating window needs a desktop browser with Document Picture-in-Picture, such as Chrome.

## Run it

Requires a current version of Node.js. 

```sh
npm install
npx convex dev   # sign in, create a project, and keep running
npm run dev      # in a second terminal
```

`npx convex dev` writes `CONVEX_DEPLOYMENT` and `VITE_CONVEX_URL` to `.env.local`. Without them the app runs in demo mode: sessions work, but nobody else is there. See `.env.example`.

`npm test` runs the tests and `npm run build` makes a production build. Add `?time=day`, `?time=golden`, `?time=night`, or `?time=dawn` to the address to hold the time of day. Otherwise a full island day lasts 24 minutes.

## How it uses Convex

- **People working now** are a live query (`convex/desks.ts`), so sitting down, waving and leaving show up in every browser at once.
- **A scheduled function frees your desk** when time is up, whether or not your browser is still open.
- **The garden** is shared (`convex/garden.ts`). The server picks each plant's place, allows one plant per session, and lets only its owner remove it.
- **Visitors are known by a random secret** kept in their browser. Convex stores only its hash and never sends it back.
- **The rate limiter component** caps sitting, planting and waving, per visitor and for the whole island (`convex/visitor.ts`).

## How it works

- **A session is one script.** Your companion's whole session is written ahead as timed beats (`shared/session.ts`), so it survives a reload.
- **The timer keeps time in a background tab.** A worker does the counting and the chime is booked on the audio clock (`src/focus/clock.ts`).
- **Creatures are sculpted, not assembled.** Body parts blend together in a distance field, which a web worker turns into one continuous mesh (`src/sculpt`). Every body fits every kind of ears, horns, tail, and wings.
- **Movement is not stored frame by frame.** A creature has a start, a destination, and times. The browser fills in the rest (`shared/motion.ts`).
- **Art direction** and the original look studies are in [`design`](design/ART_DIRECTION.md).

Built with React, TypeScript, Vite, Three.js, and React Three Fiber.
