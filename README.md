<img src="assets/icon.svg" width="64" height="64" alt="">

# The Island That Never Sleeps

A whimsical 3D island where plants and creatures go about their lives. The goal is a shared world where anyone can speak or type something into existence, and it keeps growing after they leave. Made for Build Break Week 2.

![The island by day](design/look-dev/stills/app-day.jpg)

## Status

| Milestone | State |
| --- | --- |
| 1. The island itself | In progress: scene, creatures, plants, day and night, camera |
| 2. A shared island (Convex) | Not started |
| 3. A living island (scheduled growth, weather, friendships) | Not started |
| 4. Voice and AI creation (AssemblyAI) | Not started |
| 5. Interaction and sharing | Not started |
| 6. Polish | Not started |

For now the island runs entirely in the browser. Creature behavior comes from a local stand-in for the server simulation.

## Run it

Requires a current version of Node.js. No environment variables are needed yet.

```sh
npm install
npm run dev
```

`npm test` runs the tests and `npm run build` makes a production build. Add `?time=day`, `?time=golden`, `?time=night`, or `?time=dawn` to the address to hold the time of day. Otherwise a full island day lasts 24 minutes.

## How it works

- **Creatures are sculpted, not assembled.** Body parts blend together in a distance field, which a web worker turns into one continuous mesh (`src/sculpt`). Every body fits every kind of ears, horns, tail, and wings.
- **Movement is not stored frame by frame.** A creature has a start, a destination, and times. The browser fills in the rest (`shared/motion.ts`).
- **Art direction** and the original look studies are in [`design`](design/ART_DIRECTION.md).

Built with React, TypeScript, Vite, Three.js, and React Three Fiber.
