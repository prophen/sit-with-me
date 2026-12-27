# Art direction: Toy Box Island

Status: approved. Finish: Toy box. Star: Loaf, the gardening dragon, in lavender.

References (real-time Three.js, need internet for the CDN imports and fonts): `design/look-dev/index.html` for the world, `design/look-dev/dragons.html` for character sculpting. The creatures in `index.html` predate the one-skin rule; the app in `src` has the current ones.

**In one line:** a storybook island made of brand-new vinyl toys, small enough to pick up, where everything you poke reacts.

## What we take from Astro Bot, and what stays ours

Take the qualities: smooth chunky toy materials, clean saturated color, dense tactile detail, and squash-and-stretch on everything. Do not use its characters or signatures: no robots, visors, glowing blue eyes, or PlayStation shapes. Our signatures are glossy bead eyes, blushing cheeks, stacked rounded land, and gardens growing on creatures.

## Change from the original brief

The brief asked for soft clay and warm pastels. This keeps the storybook diorama and the same hues, but moves the finish from matte clay to toy vinyl and raises the saturation.

## Rules

1. **Contrast of finish.** Creatures are shiny (clearcoat vinyl), plants are satin, and the ground is matte foam. The eye goes to what is alive.
2. **No sharp edges.** Every edge has a fat bevel. Land is stacked slabs: sand, soil, grass, hill.
3. **One skin.** A creature is a single continuous mesh. Limbs, wings, horns, ears, and tails melt into the body with soft blends, never visible joins. Belly and blush are painted on, not separate parts. Eyes sit in shallow sockets. Only things a creature wears or carries are separate objects.
4. **One face system.** Black bead eyes, two highlights, pink cheeks, tiny mouth. Eyes sit low and wide on a large head.
5. **Few colors per creature.** One body color, one belly color, up to two accents. Green belongs to the land and plants.
6. **Shadows carry the scale.** Warm key light, visible soft-edged shadows, and a slight miniature lens blur at the top and bottom.
7. **Night glows.** Mushrooms, lanterns, windows, and the jelly light up against deep violet. Never a gray night.
8. **Motion:** anticipate, overshoot, settle. Hop about 0.5 s; hatch is wobble, pop, confetti, overshoot. Honor reduced motion.

## Palette

| Name | Hex | Use |
| --- | --- | --- |
| Grass | `#79cf4a` | Main land |
| Moss | `#a6de58` | Hill, soft growth |
| Leaf | `#3fa95a` | Stems, trees |
| Sand | `#ffdf9e` | Beach |
| Butter | `#ffd03f` | Accents, main button |
| Coral | `#ff705e` | Roofs, caps, petals |
| Rosy | `#ff8a8f` | Dragon |
| Lavender | `#b193ff` | Creatures, petals |
| Sky | `#4dbdf5` | Props, creatures |
| Cream | `#fff3dc` | Bellies, buildings |
| Ink | `#1c1430` | Eyes |

## Interface

Display: Mochiy Pop One. Text: Zen Maru Gothic. One butter-yellow pill button with a solid lower edge, like a toy button. Panels are cream and rounded, and stay at the screen edges.

## For the build

The study issues about 1,200 draw calls and 1.6 million triangles per frame, including shadows. That is too heavy to assume for phones. Milestone 1 should merge each creature and plant by material, instance repeated flowers, and lower sphere detail with distance. Bloom and lens blur should be optional on mobile.

One-skin creatures are blended in a distance field and turned into a mesh in the browser. The study takes about 0.7 seconds per dragon on a desktop Mac, so the app should sculpt in a web worker while the egg wobbles, cache the result, and use a coarser mesh for distant creatures.
