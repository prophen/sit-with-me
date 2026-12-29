# Hackathon log

- **Project:** Sit With Me
- **Event:** Build Break
- **What it does:** Body doubling for things you've been putting off: say what you're avoiding, get a tiny first step, and a creature on a shared 3D island works beside you until it's done.
- **Live app:** https://tremendous-marten-78.convex.site
- **Repo:** https://github.com/prophen/sit-with-me
- **Frontend:** Convex static hosting
- **Convex deployment:** https://tremendous-marten-78.convex.cloud
- **Components:** @convex-dev/rate-limiter, @convex-dev/static-hosting
- **Partner stack:** convex, assemblyai
- **Convex features:** schema, tables, indexes, queries, realtime queries, mutations, actions, scheduled functions, registered components
- **Auth:** none
- **AI models:** gpt-6.1-terra (OpenAI), assemblyai-stt-3-7-realtime-agent (AssemblyAI speech to text)
- **Started:** 2026-12-27T03:07:04Z
- **Last updated:** 2026-12-29T17:27:27Z

## Partner evidence

- **Convex:** live desks and waves, shared garden, desks freed by scheduled functions, rate limits, AI calls and website hosting (`convex/schema.ts`, `convex/desks.ts`, `convex/garden.ts`, `convex/visitor.ts`, `convex/coach.ts`, `convex/convex.config.ts`, `src/live/useShared.ts`)
- **AssemblyAI:** live speech to text for the goal, "I'm stuck" and how it went, streamed from the browser with a 30-second pass from a Convex action; optional, with typing as the fallback (`convex/voice.ts`, `src/focus/listen.ts`, `src/ui/Mic.tsx`)

## Log

### 2026-12-27 - b8652fe
Set the look and built the 3D island: a toy-box world with day and night, and
creatures sculpted as one continuous skin in a web worker instead of parts
stuck together (`src/scene/`, `src/sculpt/`, `design/ART_DIRECTION.md`).

### 2026-12-27 - 89f5b60
Turned the island into body doubling. A session goes from what you're putting
off, to a tiny first step, to a companion working beside you, to a plant for
how it went. Convex shares it: people at desks, waves and the garden update
live, and a scheduled function frees a desk when time is up. Goals are never
sent to the database. Convex features: schema, indexes, queries, mutations,
scheduled functions, rate limiter component (`convex/desks.ts`,
`convex/garden.ts`, `convex/visitor.ts`, `shared/session.ts`).

### 2026-12-27 - 904bd5c
Added voice and AI. AssemblyAI turns speech into live words, and an OpenAI
model called from a Convex action writes three sizes of first step, answers
"I'm stuck" and reads how it went. Calls are limited per visitor and per day,
and one switch turns both off (`convex/voice.ts`, `convex/coach.ts`,
`src/focus/listen.ts`).

### 2026-12-27 - 9f8acf2
Put the site online with the Convex static hosting component. Fixed listening
that ended during a hesitant pause: turns are now joined, and a sentence that
trails off gets more time (`convex/convex.config.ts`, `src/focus/listen.ts`,
`src/focus/listen.test.ts`).

### 2026-12-27 - 3ee4aec
Renamed the app from The Island That Never Sleeps to Sit With Me, which says what
it does. Added an icon of Loaf the dragon, a share image and link preview details
(`index.html`, `public/icon.svg`, `public/og.jpg`).

### 2026-12-27 - 16597f5
Fixed the timer running into the step text at ten minutes and up. Made room for
a full garden of 40 visitor plants: the server now looks for space across more of
the island, plants shrink a little past a dozen, and companions can walk to every
new one. The count of your plants now leaves out any that have made way for newer
ones (`src/styles.css`, `shared/garden.ts`, `shared/session.ts`,
`src/scene/Plant.tsx`, `src/App.tsx`, `shared/island.test.ts`).

### 2026-12-27 - dd91578
Made the first visit faster. A soft still of the island, matched to its time of
day, shows while the 3D one loads. Materials are now prepared side by side
before the first frame, and creatures start being sculpted as soon as the code
arrives (`index.html`, `public/first/`, `src/scene/Warm.tsx`,
`src/sculpt/useSculpture.ts`, `src/scene/CameraRig.tsx`).

### 2026-12-29 - 8ede076
Kept the suggested tasks on screen next to the voice button. They used to vanish
once voice was ready. On phones they are now one row that scrolls sideways
(`src/ui/Session.tsx`, `src/styles.css`).
