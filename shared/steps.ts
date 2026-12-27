/**
 * Turns something you are avoiding into a first step you could do right now. Ready-made for the demo.
 * Each ladder goes from small to almost nothing, because the point is to begin.
 */
const LADDERS: [RegExp, string[]][] = [
  [/\b(tax(es)?|irs|accountant)\b/i, ['Find last year’s return and open it.', 'Make a folder called Taxes and put one thing in it.', 'Write down one document you know you need.']],
  [/\b(resume|résumé|cv|cover letter|job application|apply(ing)? (for|to))\b/i, ['Open the file and change one line.', 'Write one thing you did at your last job, in plain words.', 'Open the file. Only that.']],
  [/\b(e-?mails?|inbox|repl(y|ies|ying)|respond|messages?|text back)\b/i, ['Open the oldest one and write a two-line reply.', 'Write only the first sentence. You don’t have to send it.', 'Open it and read it once.']],
  [/\b(call|phone|ring|dentist|doctor|appointment|book|schedule)\b/i, ['Find the number or booking page and keep it in front of you.', 'Write the first sentence you’ll say.', 'Write down who you need to reach.']],
  [/\b(dish(es)?|laundry|clean(ing)?|tidy|kitchen|bathroom|bedroom|room|vacuum|declutter|garage|closet)\b/i, ['Clear one surface, and stop there.', 'Put away five things.', 'Pick up one thing that’s near you.']],
  [/\b(bills?|pay|invoices?|budget|bank|expenses?|insurance|paperwork|forms?)\b/i, ['Open the first one and find the amount or the due date.', 'Put everything you need in one pile or one tab.', 'Open one of them. Only look.']],
  [/\b(study(ing)?|exam|revis(e|ion)|homework|read(ing)?|chapter|course|learn(ing)?|assignment)\b/i, ['Read one page and write down one thing from it.', 'Open to the right page and read the first paragraph.', 'Put the book or tab in front of you.']],
  [/\b(code|coding|bugs?|deploy|refactor|tests?|pull request|pr|app|website|repo)\b/i, ['Open the file and write a one-line comment about what should change.', 'Run it once and see what happens.', 'Open the project. Only that.']],
  [/\b(slides?|deck|presentation|talk|speech|pitch)\b/i, ['Write the one thing people should remember.', 'Type three rough slide titles.', 'Open a blank deck and give it a bad title.']],
  [/\b(writ(e|ing)|essay|report|draft|article|blog|thesis|paper|proposal|novel|letter)\b/i, ['Write three messy sentences. Bad ones are fine.', 'Write one sentence that starts “What I want to say is…”', 'Open the document and type the title.']],
  [/\b(exercise|work ?out|gym|run(ning)?|yoga|stretch(ing)?|walk)\b/i, ['Put on your shoes and stand by the door.', 'Stretch your arms over your head for ten seconds.', 'Put your shoes where you can see them.']],
  [/\b(pack(ing)?|unpack(ing)?|suitcase|moving|trip|travel)\b/i, ['Put the bag on the bed and add three things.', 'List five things you can’t go without.', 'Get the bag out.']],
];
const ANYTHING = ['Put the one thing you need for it in front of you.', 'Write down the very next thing you’d have to do.', 'Look at it for ten seconds. That’s all.'];
export const MAX_GOAL = 140;

export const cleanGoal = (goal: string) => goal.replace(/\s+/g, ' ').trim().slice(0, MAX_GOAL);
/** The earliest match in the sentence wins: "write to the bank" is about writing. */
export function ladderFor(goal: string): string[] {
  let best = Infinity, found = ANYTHING;
  for (const [words, ladder] of LADDERS) { const i = goal.search(words); if (i >= 0 && i < best) { best = i; found = ladder; } }
  return found;
}

export const STUCK = {
  big: 'It feels too big', dread: 'I’m dreading it', drift: 'I got distracted', bored: 'I’m bored',
} as const;
export type Stuck = keyof typeof STUCK;
/** What your companion says, plus a new step when one would help. */
export function unstick(why: Stuck, l: string[], rung: number): { say: string; step?: string; rung: number } {
  if (why === 'big') { const next = Math.min(rung + 1, l.length - 1); return next > rung ? { say: 'Then let’s make it smaller.', step: l[next], rung: next } : { say: 'Do any one part of it, as badly as you like.', rung }; }
  if (why === 'dread') return { say: 'You only have to do this one step. You’re allowed to stop after it.', rung };
  if (why === 'drift') return { say: 'You came back, and that’s the hard part. Pick up the last thing you touched.', rung };
  return { say: 'Fair, it’s dull. Do the next minute as fast and as badly as you can.', rung };
}

export type Outcome = 'done' | 'started' | 'later';
/** Reads "how did it go" when no model is available. */
export function outcomeOf(said: string): Outcome {
  if (/\b(started|start|some|half|part(ly)?|almost|bit|begun|began|progress)\b/i.test(said)) return 'started';
  if (/\b(no|not|nope|didn.?t|couldn.?t|can.?t|nothing|later|tomorrow|never|gave up)\b/i.test(said)) return 'later';
  return /\b(did|done|finished|yes|yep|yeah|sent|called|complete[d]?|made it)\b/i.test(said) ? 'done' : 'started';
}
