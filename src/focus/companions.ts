import { STARTER_CREATURES } from '../../shared/starters';

const MANNER: Record<string, string> = {
  loaf: 'Calm. Never in a hurry.', gherkin: 'Thinks you’re doing great.', mezzanine: 'Easily distracted, so no judgment.',
  butterbean: 'Will stay awake for you. Probably.', bosun: 'Wants to get it over with.', hush: 'Won’t say a word.',
};
export const COMPANIONS = STARTER_CREATURES.map(c => ({ id: c.id, name: c.name, color: c.look.colors.body, manner: MANNER[c.id] }));
export const companion = (id: string) => COMPANIONS.find(c => c.id === id) ?? COMPANIONS[0];
