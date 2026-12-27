import { z } from 'zod';

/** Every option here has a matching scene in life.ts. If it is not animated, it does not go on the menu. */
export const LOVES = ['flowers', 'mushrooms', 'pond', 'snacks', 'lanterns', 'friends'] as const;
export const FEARS = ['butterflies', 'dark', 'crowds', 'alone', 'birds', 'pond'] as const;
export const HABITS = ['waters', 'naps', 'spins', 'follows', 'hides', 'gifts'] as const;
export const TEMPERS = ['calm', 'nervous', 'grumpy', 'cheerful', 'sleepy', 'bold'] as const;

export const quirkSchema = z.object({ love: z.enum(LOVES), fear: z.enum(FEARS), habit: z.enum(HABITS), temper: z.enum(TEMPERS), line: z.string().min(1).max(90) });
export type Quirk = z.infer<typeof quirkSchema>;
export type Temper = Quirk['temper'];

const HABIT_LINE: Record<Quirk['habit'], Record<Temper, string>> = {
  gifts: { calm: 'Brings everyone presents.', nervous: 'Brings everyone presents, then panics.', grumpy: 'Brings presents. Denies it.', cheerful: 'Brings presents and stays for the reaction.', sleepy: 'Brings presents between naps.', bold: 'Your present is not optional.' },
  waters: { calm: 'Waters every flower on the island.', nervous: 'Waters the flowers in case they are upset.', grumpy: 'Waters the flowers. They should be grateful.', cheerful: 'Knows every flower by name.', sleepy: 'Waters the flowers, mostly awake.', bold: 'In charge of the garden, apparently.' },
  naps: { calm: 'Can sleep anywhere, and does.', nervous: 'Naps with one eye open.', grumpy: 'Was asleep. Is now awake. Noted.', cheerful: 'Has rated every nap spot on the island.', sleepy: 'Has seen very little of the island.', bold: 'Naps in the middle of the path. Go around.' },
  spins: { calm: 'Spins when words are not enough.', nervous: 'Spins to calm down. It does not work.', grumpy: 'Spins angrily.', cheerful: 'Cannot be happy and stand still.', sleepy: 'Spins once, then needs to sit.', bold: 'Undefeated at spinning.' },
  follows: { calm: 'Likes to walk near someone.', nervous: 'Follows at a very careful distance.', grumpy: 'Is not following you. You are both going this way.', cheerful: 'Your new best friend. No appeals.', sleepy: 'Follows, eventually.', bold: 'Follows closely, for your protection.' },
  hides: { calm: 'Enjoys standing behind things.', nervous: 'Is hiding. Please do not mention it.', grumpy: 'Hides so nobody asks questions.', cheerful: 'Best hider here. Everyone can see.', sleepy: 'Hid once and fell asleep there.', bold: 'On a stakeout.' },
};
export const quirkLine = (habit: Quirk['habit'], temper: Temper) => HABIT_LINE[habit][temper];

export const LIKES_TEXT: Record<Quirk['love'], string> = { flowers: 'flowers', mushrooms: 'mushrooms', pond: 'the pond', snacks: 'snacks', lanterns: 'lanterns', friends: 'making friends' };
export const FEARS_TEXT: Record<Quirk['fear'], string> = { butterflies: 'butterflies', dark: 'the dark', crowds: 'crowds', alone: 'being alone', birds: 'birds', pond: 'the pond' };
