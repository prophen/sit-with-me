/**
 * Demo-mode interpreter: turns a sentence into a creature with keywords, no AI needed.
 * The language model in step 3 returns this same shape, and this stays as the fallback.
 */
import { PALETTE as C, type CreatureLook } from './appearance';
import type { CreatureEntity } from './entities';
import { FEARS, HABITS, LOVES, quirkLine, TEMPERS, type Quirk } from './quirks';
import { seeded } from './random';

type Parts = Partial<Omit<CreatureLook, 'colors'>>;
type Colors = [body: string, belly: string, accent: string, wing: string];
const cream = '#fff0dc';

/** First animal word in the sentence wins, so "a caterpillar scared of birds" is a caterpillar. */
const KINDS: [RegExp, Parts & Pick<CreatureLook, 'body'>, Colors][] = [
  [/snail|slug/, { body: 'long', ears: 'antennae', back: 'shell' }, ['#ffc9a3', cream, '#ffe9b8', '#ff8f9c']],
  [/turtle|tortoise/, { body: 'fourLegged', back: 'shell', tail: 'puff' }, ['#a9dd7c', cream, '#d8f0a0', '#4fae7a']],
  [/caterpillar|worm|centipede|snake|eel|noodle/, { body: 'long', ears: 'antennae' }, ['#a8e05f', cream, '#ffcf45', C.pink]],
  [/dragon|lizard|axolotl|salamander|crocodile|newt/, { body: 'fourLegged', ears: 'frills', tail: 'curl', wings: 'small' }, ['#7fd6c2', cream, '#ffb04a', '#ff94bd']],
  [/bunny|rabbit|hare/, { body: 'round', ears: 'pointy', tail: 'puff' }, ['#fbe3d6', '#ffffff', '#ffb3c4', C.pink]],
  [/bear|panda|hamster|mouse|monster|robot|gnome|potato/, { body: 'round', ears: 'round', tail: 'puff' }, ['#d9a273', cream, '#ffcf45', C.pink]],
  [/frog|toad/, { body: 'round', pattern: 'spots' }, ['#8fdc6a', cream, '#57b84c', C.butter]],
  [/sheep|lamb|goat|cow|pig|hedgehog/, { body: 'fourLegged', ears: 'floppy', horns: 'nubs', tail: 'puff' }, ['#fff1e2', '#ffffff', '#e9bd93', '#d9a99a']],
  [/dog|puppy|otter|badger/, { body: 'fourLegged', ears: 'floppy', tail: 'curl' }, ['#eab67c', cream, '#b9794a', '#b9794a']],
  [/cat|kitten|fox|tiger|lion|raccoon/, { body: 'fourLegged', ears: 'pointy', tail: 'curl', pattern: 'stripes' }, ['#ffab63', cream, '#e87d3a', C.pink]],
  [/duck|bird|owl|penguin|chick|chicken|parrot|pigeon|robin|bee|butterfly|moth/, { body: 'winged', tail: 'puff' }, ['#ffd447', cream, '#ff9f45', '#ffb938']],
  [/cloud|ghost|jellyfish|jelly|balloon|star|moon|fish|octopus|whale|bubble/, { body: 'floating' }, ['#e3ecff', '#ffffff', '#ffd9a0', '#b9c8ff']],
  [/giraffe|dinosaur|dino|llama|alpaca|horse|swan|flamingo|ostrich/, { body: 'tall', ears: 'pointy', horns: 'nubs', tail: 'long', pattern: 'spots' }, ['#ffc65c', cream, '#d98b3f', C.sky]],
  [/unicorn|pony/, { body: 'tall', ears: 'pointy', horns: 'unicorn', tail: 'long' }, ['#fbe9ff', '#ffffff', '#ffcf45', '#ff9fd0']],
];
const COLORS: [RegExp, string][] = [[/\b(red|crimson)\b/, C.coral], [/\bpink\b/, C.pink], [/\borange\b/, '#ff9d52'], [/\b(yellow|gold|golden)\b/, '#ffd447'], [/\bgreen\b/, '#8fdc6a'], [/\b(mint|teal)\b/, C.mint], [/\bblue\b/, C.sky], [/\b(purple|violet|lavender)\b/, C.lavender], [/\b(white|snowy)\b/, '#fff6ee'], [/\b(black|dark grey|midnight)\b/, '#5b5078'], [/\b(grey|gray|silver)\b/, '#c3c0d6'], [/\bbrown\b/, '#c98f62']];

const TEMPER: [RegExp, Quirk['temper']][] = [[/nervous|anxious|shy|timid|scared|afraid|terrified|worried|frightened|awkward|convinced|suspicious|paranoid/, 'nervous'], [/grumpy|angry|cranky|cross|moody|grouchy|secretly|annoyed/, 'grumpy'], [/sleepy|tired|lazy|drowsy|can't sleep|cannot sleep/, 'sleepy'], [/thinks|in charge|boss|bossy|brave|bold|proud|king|queen|lifeguard|captain|fearless|guard|detective/, 'bold'], [/happy|cheerful|excited|friendly|bouncy|joyful|silly/, 'cheerful'], [/polite|calm|gentle|quiet|wise|kind/, 'calm']];
const HABIT: [RegExp, Quirk['habit']][] = [[/present|gift|gives|deliver|post|mail|shares/, 'gifts'], [/garden|water(s|ing)|plants|grow/, 'waters'], [/follow|counts|friend|clingy|copies|protect|guard|patrol|lifeguard/, 'follows'], [/hid(e|es|ing)|spy|spies|sneak|secret|detective/, 'hides'], [/nap|sleep|snooze|dream|lazy/, 'naps'], [/spin|danc|twirl|dizzy|party|sing/, 'spins']];
const THINGS_LOVED: [RegExp, Quirk['love']][] = [[/flower|garden|rose|daisy/, 'flowers'], [/mushroom/, 'mushrooms'], [/pond|water\b|swim|lifeguard|puddle|sea/, 'pond'], [/snack|food|eat|cake|cookie|hungry|cheese/, 'snacks'], [/lantern|light|lamp|glow|shiny/, 'lanterns'], [/friend|everyone|everybody|people|company/, 'friends']];
const THINGS_FEARED: [RegExp, Quirk['fear']][] = [[/butterfl/, 'butterflies'], [/dark|night|shadow/, 'dark'], [/crowd|people|everyone|everybody|parties|strangers/, 'crowds'], [/alone|lonely/, 'alone'], [/bird|gull|pigeon/, 'birds'], [/pond|water\b|sea|swim/, 'pond']];

/** Names have a joke or a job in them. No Pips. */
const NAMES: Record<Quirk['habit'], string[]> = {
  gifts: ['Parcel', 'Postage', 'Bubblewrap', 'Receipt'], waters: ['Drizzle', 'Gutters', 'Trowel', 'Compost'], naps: ['Duvet', 'Tuesday', 'Snorkel', 'Mattress'],
  spins: ['Teacup', 'Whisk', 'Carousel', 'Colander'], follows: ['Plus One', 'Tailgate', 'Gravy', 'Velcro'], hides: ['Whereabouts', 'Curtains', 'Incognito', 'Alibi'],
};
const pick = <T,>(list: [RegExp, T][], text: string) => list.find(([re]) => re.test(text))?.[1];

export function parseSentence(input: string, taken: string[] = []): Pick<CreatureEntity, 'name' | 'look' | 'size' | 'quirk' | 'sentence'> {
  const sentence = input.replace(/\s+/g, ' ').trim().slice(0, 160), s = sentence.toLowerCase(), r = seeded(s), any = <T,>(list: readonly T[]) => list[Math.floor(r() * list.length)];
  const kind = KINDS.map(k => ({ k, at: s.search(k[0]) })).filter(o => o.at >= 0).sort((a, b) => a.at - b.at)[0]?.k ?? any(KINDS);
  const worry = s.match(/(?:scared|afraid|terrified|frightened|suspicious|fears?|hates?|convinced|worried about|avoids?)(.*)/)?.[1] ?? '', rest = worry ? s.replace(worry, '') : s;
  const temper = TEMPER.map(([re, t]) => ({ t, at: s.search(re) })).filter(o => o.at >= 0).sort((a, b) => a.at - b.at)[0]?.t ?? any(TEMPERS), does = (t: string) => pick(HABIT, t.match(/\b(?:who|that|which)\b(.*)/)?.[1] ?? ''), habit = does(rest) ?? does(s) ?? pick(HABIT, rest) ?? pick(HABIT, s) ?? any(HABITS);
  const fear = pick(THINGS_FEARED, worry) ?? (temper === 'nervous' ? 'crowds' : any(FEARS));
  let love = pick(THINGS_LOVED, rest) ?? any(LOVES); if (love === fear || (love === 'friends' && fear === 'crowds')) love = fear === 'pond' ? 'flowers' : 'lanterns';
  const [body, belly, accent, wing] = kind[2], named = COLORS.find(([re]) => re.test(s))?.[1];
  const look: CreatureLook = { ears: 'none', horns: 'none', tail: 'none', wings: 'none', back: 'none', pattern: 'plain', hat: 'none', held: 'none', ...kind[1], colors: { body: named ?? body, belly, accent, wing } };
  if (/\b(spotty|spotted|spots|dotty)\b/.test(s)) look.pattern = 'spots'; if (/strip(ey|ed|es)/.test(s)) look.pattern = 'stripes'; if (/wing|flying/.test(s) && look.wings === 'none') look.wings = 'big';
  if (/horn/.test(s) && look.horns === 'none') look.horns = 'nubs'; if (/\bbow\b/.test(s)) look.hat = 'bow'; else if (/\bhat\b/.test(s)) look.hat = 'strawHat'; else if (/flower|fancy|princess/.test(s)) look.hat = 'flower';
  if (habit === 'waters') look.held = 'wateringCan';
  if (habit === 'gifts' && look.hat === 'none') look.hat = 'bow'; // the bow is the first present
  const size = /\b(tiny|small|little|mini|wee)\b/.test(s) ? 0.56 : /\b(big|giant|huge|enormous|large)\b/.test(s) ? 1 : 0.72;
  const given = sentence.match(/\b(?:named|called)\s+([A-Z][\w'-]{0,18})/)?.[1], free = NAMES[habit].filter(n => !taken.includes(n));
  return { name: given ?? (free.length ? any(free) : `${any(NAMES[habit])} ${taken.length}`), look, size, sentence, quirk: { love, fear, habit, temper, line: quirkLine(habit, temper) } };
}
