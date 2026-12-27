import { PALETTE as C, type CreatureLook, type PlantLook } from './appearance';
import type { CreatureEntity, PlantEntity, World } from './entities';
import { quirkLine, type Quirk } from './quirks';

const look = (o: Partial<Omit<CreatureLook, 'colors'>> & Pick<CreatureLook, 'body' | 'colors'>): CreatureLook => ({ ears: 'none', horns: 'none', tail: 'none', wings: 'none', back: 'none', pattern: 'plain', hat: 'none', held: 'none', ...o });

/** Loaf, the gardening dragon, is the island's star. Its look was chosen in the character study. */
export const LOAF: CreatureLook = look({ body: 'fourLegged', ears: 'frills', tail: 'curl', wings: 'small', hat: 'strawHat', held: 'wateringCan', colors: { body: C.lavender, belly: '#fff0e0', accent: '#ffcf45', wing: '#ff94bd' } });

const creature = (id: string, name: string, sentence: string, l: CreatureLook, x: number, z: number, facing: number, size: number, [love, fear, habit, temper]: [Quirk['love'], Quirk['fear'], Quirk['habit'], Quirk['temper']], line = quirkLine(habit, temper)): CreatureEntity =>
  ({ id, kind: 'creature', name, sentence, look: l, size, quirk: { love, fear, habit, temper, line }, laidAt: 0, hatchesAt: 0, scenes: 3, busyUntil: 0, script: [{ act: 'idle', gait: 'walk', from: { x, z }, to: { x, z }, facing, startedAt: 0, arrivesAt: 0, endsAt: 0 }] });

export const STARTER_CREATURES: CreatureEntity[] = [
  creature('loaf', 'Loaf', 'A calm dragon who waters everyone’s flowers', LOAF, -1.5, 4.1, 0.35, 0.92, ['flowers', 'alone', 'waters', 'calm']),
  creature('gherkin', 'Gherkin', 'A cheerful sprout who follows people home', look({ body: 'round', ears: 'leaf', horns: 'sprout', tail: 'puff', colors: { body: C.mint, belly: '#fff4d8', accent: '#ffb04a', wing: '#ff91ad' } }), -0.3, 2.5, -0.3, 0.68, ['friends', 'dark', 'follows', 'cheerful']),
  creature('mezzanine', 'Mezzanine', 'A giraffe who’s bad at hide and seek', look({ body: 'tall', ears: 'pointy', horns: 'nubs', tail: 'long', pattern: 'spots', colors: { body: C.peach, belly: '#fff2d6', accent: '#ff7f6e', wing: '#58c3f2' } }), -0.6, 1.0, 0.5, 0.74, ['lanterns', 'crowds', 'hides', 'cheerful']),
  creature('butterbean', 'Butterbean', 'A sleepy caterpillar who will wake up for snacks', look({ body: 'long', ears: 'antennae', colors: { body: '#ffd447', belly: C.cream, accent: '#ff9f45', wing: C.pink } }), -0.7, 5.6, 0.5, 0.72, ['snacks', 'birds', 'naps', 'sleepy']),
  creature('bosun', 'Bosun', 'A bold bird who’s terrified of butterflies', look({ body: 'winged', tail: 'puff', hat: 'bow', colors: { body: C.sky, belly: C.cream, accent: '#ffb938', wing: '#2f98e8' } }), -3.4, 4.6, 0.6, 0.66, ['pond', 'butterflies', 'spins', 'bold']),
  creature('hush', 'Hush', 'A quiet jellyfish who leaves presents and floats away', look({ body: 'floating', hat: 'flower', colors: { body: '#ff9fd0', belly: C.cream, accent: C.butter, wing: C.lavender } }), 0.2, -0.9, 0.1, 0.78, ['mushrooms', 'crowds', 'gifts', 'calm'], 'Leaves small gifts, then drifts away.'),
];

const plant = (type: PlantLook['type'], x: number, z: number, size: number, color: string, accent: string = C.butter): PlantEntity =>
  ({ id: `${type}-${x}-${z}`, kind: 'plant', name: type[0].toUpperCase() + type.slice(1), look: { type, color, accent }, x, z, size });

export const STARTER_PLANTS: PlantEntity[] = [
  { ...plant('tree', -5.35, -0.6, 1, C.leaf, C.coral), variant: 2 }, { ...plant('tree', -0.1, -5.3, 1.12, C.leafLight, C.leafLight), variant: 1 }, { ...plant('tree', 1.6, -5.4, 0.85, C.leaf), variant: 0 }, { ...plant('tree', 5.2, -2.6, 0.9, C.leafLight, C.leafLight), variant: 1 }, { ...plant('tree', -5.6, 1.4, 0.68, C.pink, C.pink), variant: 0 },
  plant('mushroom', 2.7, -3.1, 1.75, C.coral, C.cream), plant('mushroom', 3.75, -2.3, 1.15, C.lavender, C.cream), plant('mushroom', 1.75, -2.35, 0.95, C.sky, C.cream), plant('mushroom', 3.8, -3.7, 1.2, C.sky, C.cream), plant('mushroom', 0.8, -2.5, 0.55, C.coral, C.cream), plant('mushroom', 2.75, -2,  0.6, C.sky, C.cream), plant('mushroom', 4.7, -2.1, 0.7, C.coral, C.cream), plant('mushroom', 1.3, -3.4, 0.8, C.lavender, C.cream),
  plant('flower', -4.6, 2.5, 1.1, C.pink), plant('flower', -3.8, 1.5, 1.25, C.white), plant('flower', -4.7, 3.5, 0.95, C.sky), plant('flower', -3.3, 2.5, 1.05, C.coral), plant('flower', -2.7, 1.3, 0.9, C.butter, C.coral), plant('flower', -3.9, 4.1, 1.05, C.butter, C.coral), plant('flower', -5.5, 2.9, 0.85, C.white), plant('flower', -2.4, 3.3, 0.95, C.sky), plant('flower', -1.9, 2.3, 0.85, C.pink), plant('flower', 5.6, 1.9, 0.9, C.lavender), plant('flower', 5.6, 3, 0.8, C.pink), plant('flower', 3.1, 4.7, 0.85, C.white),
  plant('tulip', -4.2, 2.9, 1, C.coral), plant('tulip', -3.1, 3.2, 0.85, C.lavender), plant('tulip', -4.4, 0.9, 0.95, C.butter), plant('tulip', -5.2, 4, 0.8, C.pink), plant('tulip', -3.4, 0.5, 0.8, C.coral), plant('tulip', 5.1, 3.9, 0.85, C.butter), plant('tulip', 4, 4.9, 0.75, C.coral),
  plant('bush', 2.6, 6, 0.75, C.leafLight, C.coral), plant('bush', -5.9, 0.2, 0.7, C.leaf, C.pink), plant('bush', 0.7, -4.3, 0.8, C.leafLight, C.butter), plant('vine', 6.1, 0.2, 0.9, C.pink), plant('vine', -1.7, -5.6, 0.95, C.butter),
];

export function starterWorld(now: number): World {
  return { creatures: STARTER_CREATURES.map((c, i) => ({ ...c, script: c.script.map(b => ({ ...b, startedAt: now, arrivesAt: now, endsAt: now + 2500 + i * 1600 })) })), plants: STARTER_PLANTS, gifts: [], snacks: [], events: [] };
}
