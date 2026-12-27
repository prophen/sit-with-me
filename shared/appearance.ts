import { z } from 'zod';

/** The full menu of looks. Anything a visitor describes is mapped onto these options. */
export const BODIES = ['round', 'long', 'tall', 'winged', 'fourLegged', 'floating'] as const;
export const EARS = ['none', 'round', 'pointy', 'floppy', 'leaf', 'frills', 'antennae'] as const;
export const HORNS = ['none', 'nubs', 'unicorn', 'sprout'] as const;
export const TAILS = ['none', 'puff', 'curl', 'long', 'leaf'] as const;
export const WINGS = ['none', 'small', 'big'] as const;
export const BACKS = ['none', 'shell'] as const;
export const PATTERNS = ['plain', 'spots', 'stripes'] as const;
export const HATS = ['none', 'strawHat', 'bow', 'flower'] as const;
export const HELD = ['none', 'wateringCan'] as const;
export const PLANT_TYPES = ['flower', 'tulip', 'mushroom', 'tree', 'bush', 'vine'] as const;

const color = z.string().regex(/^#[0-9a-f]{6}$/i);

export const creatureLook = z.object({
  body: z.enum(BODIES),
  ears: z.enum(EARS),
  horns: z.enum(HORNS),
  tail: z.enum(TAILS),
  wings: z.enum(WINGS),
  back: z.enum(BACKS),
  pattern: z.enum(PATTERNS),
  hat: z.enum(HATS),
  held: z.enum(HELD),
  colors: z.object({ body: color, belly: color, accent: color, wing: color }),
});
export type CreatureLook = z.infer<typeof creatureLook>;

export const plantLook = z.object({ type: z.enum(PLANT_TYPES), color, accent: color });
export type PlantLook = z.infer<typeof plantLook>;

export const PALETTE = {
  grass: '#79cf4a', moss: '#a6de58', leaf: '#3fa95a', leafLight: '#5cc060', sand: '#ffdf9e', butter: '#ffd03f', peach: '#ffa66e', coral: '#ff705e',
  rosy: '#ff8a8f', pink: '#ff8fb8', lavender: '#b79bff', plum: '#7d5bd6', sky: '#4dbdf5', mint: '#62dcb4', cream: '#fff3dc', wood: '#c98350',
  stone: '#cfc8e6', white: '#ffffff', ink: '#1c1430', straw: '#ffcd6a', blush: '#ff6fae', sprout: '#5cc95c',
} as const;
