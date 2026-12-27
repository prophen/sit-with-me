<img src="assets/icon.svg" width="64" height="64" alt="">

# Sit With Me

Company for the thing you've been putting off. Say what you're avoiding, get a tiny first step, and a creature on a 3D island sits down and works beside you until it's done. No camera, no chat, no streaks. Made for Build Break Week 2, and first called The Island That Never Sleeps.

**[Visit the island](https://tremendous-marten-78.convex.site)**

![Loaf, a lavender dragon in a straw hat, works at a small desk on the island](public/og.jpg)

## Status

| Step | State |
| --- | --- |
| 1. Sessions, typed | Live |
| 2. Shared island (Convex) | Live |
| 3. Voice (AssemblyAI) and AI steps (OpenAI) | Live |
| 4. Deployment | Live on [Convex](https://tremendous-marten-78.convex.site) |

The full plan is in [PLAN.md](PLAN.md), and the build log is in [hackathon.md](hackathon.md).

Convex never stores what you say or type. It only keeps that someone sat down, for how long, and what kind of plant they left. With voice and AI on, your voice goes to AssemblyAI and your words go to OpenAI through a Convex action. A switch on the first screen turns both off, and then your words stay in the browser and first steps come from a ready-made list (`shared/steps.ts`). The floating window needs a desktop browser with Document Picture-in-Picture, such as Chrome.

## Run it

Requires a current version of Node.js. 

```sh
npm install
npx convex dev   # sign in, create a project, and keep running
npm run dev      # in a second terminal
```

`npx convex dev` writes `CONVEX_DEPLOYMENT` and `VITE_CONVEX_URL` to `.env.local`. Without them the app runs in demo mode: sessions work, but nobody else is there. See `.env.example`.

For voice and AI, set two keys on the Convex deployment. The browser never sees them. Without a key, that part falls back to typing or ready-made steps.

```sh
npx convex env set ASSEMBLYAI_API_KEY   # paste when asked
npx convex env set OPENAI_API_KEY
```

`npm test` runs the tests and `npm run build` makes a production build. Add `?time=day`, `?time=golden`, `?time=night`, or `?time=dawn` to the address to hold the time of day. Otherwise a full island day lasts 24 minutes.

## Put it online

Convex hosts the website too. This deploys the functions, builds the site against production and uploads it:

```sh
npm run deploy
```

Production has its own keys. Set them the same way with `--prod`: `npx convex env set ASSEMBLYAI_API_KEY --prod`.

## How it uses Convex

- **The website itself** is served by the static hosting component (`convex/convex.config.ts`).
- **People working now** are a live query (`convex/desks.ts`), so sitting down, waving and leaving show up in every browser at once.
- **A scheduled function frees your desk** when time is up, whether or not your browser is still open.
- **The garden** is shared (`convex/garden.ts`). The server picks each plant's place, allows one plant per session, and lets only its owner remove it.
- **Visitors are known by a random secret** kept in their browser. Convex stores only its hash and never sends it back.
- **The rate limiter component** caps sitting, planting, waving, listening and AI calls, per visitor and for the whole island (`convex/visitor.ts`). Paid calls also have a daily ceiling.

## How it uses AssemblyAI

- **You can talk at all three moments**: what you're putting off, what's in the way, and how it went.
- **Live words as you speak.** The browser streams from the microphone straight to AssemblyAI's real-time speech-to-text (`src/focus/listen.ts`).
- **Short-lived passes.** A Convex action mints a token that lasts 30 seconds, opens streaming only, and caps a session at one minute (`convex/voice.ts`).
- **It waits for hesitation.** Turn detection is set to allow long pauses, because people stall when they talk about things they dread. A sentence that trails off ("I really need to…") gets extra time to finish.
- **No recordings.** The app never makes an audio file. What AssemblyAI keeps depends on the account's data settings.

OpenAI then turns the words into a title and three sizes of first step, answers "I'm stuck", and reads how it went (`convex/coach.ts`). Speech is passed to it as data, replies must match a fixed shape, and a message that sounds like a crisis shows help lines instead of a timer.

## How it works

- **A session is one script.** Your companion's whole session is written ahead as timed beats (`shared/session.ts`), so it survives a reload.
- **The timer keeps time in a background tab.** A worker does the counting and the chime is booked on the audio clock (`src/focus/clock.ts`).
- **Creatures are sculpted, not assembled.** Body parts blend together in a distance field, which a web worker turns into one continuous mesh (`src/sculpt`). Every body fits every kind of ears, horns, tail, and wings.
- **Movement is not stored frame by frame.** A creature has a start, a destination, and times. The browser fills in the rest (`shared/motion.ts`).
- **Art direction** and the original look studies are in [`design`](design/ART_DIRECTION.md).

Built with React, TypeScript, Vite, Three.js, and React Three Fiber.
