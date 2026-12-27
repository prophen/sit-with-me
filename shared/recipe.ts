/**
 * The sentence people start from: "A [nervous] [snail] who [brings everyone presents]". It teaches the recipe by example,
 * so nobody faces a blank box. Every option must be understood by parse.ts, which the tests check.
 */
export const RECIPE = {
  mood: ['nervous', 'grumpy', 'sleepy', 'bossy', 'overexcited', 'very polite', 'tiny', 'suspicious'],
  animal: ['snail', 'dragon', 'duck', 'cloud', 'sheep', 'caterpillar', 'frog', 'giraffe', 'ghost', 'potato', 'turtle', 'cat', 'octopus'],
  habit: ['brings everyone presents', 'thinks it’s the lifeguard', 'secretly wants a friend', 'waters everyone’s flowers', 'hides behind things, badly', 'naps in the middle of everything', 'spins when anyone looks', 'delivers mail nobody ordered', 'follows people for their own safety', 'is convinced butterflies are spies'],
} as const;
export type Slot = keyof typeof RECIPE;
export type Mix = Record<Slot, number>;

export const sentenceOf = (m: Mix) => { const mood = RECIPE.mood[m.mood]; return `${/^[aeiou]/.test(mood) ? 'An' : 'A'} ${mood} ${RECIPE.animal[m.animal]} who ${RECIPE.habit[m.habit]}`; };
export const nextOption = (m: Mix, slot: Slot): Mix => ({ ...m, [slot]: (m[slot] + 1) % RECIPE[slot].length });
/** Changes every slot, so a shuffle never looks like nothing happened. */
export const shuffle = (m: Mix, random: () => number = Math.random): Mix => Object.fromEntries((Object.keys(RECIPE) as Slot[]).map(k => { const n = RECIPE[k].length; return [k, (m[k] + 1 + Math.floor(random() * (n - 1))) % n]; })) as Mix;
export const FIRST_MIX: Mix = { mood: 0, animal: 0, habit: 0 };
