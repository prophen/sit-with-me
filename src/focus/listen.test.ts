import { expect, it, vi } from 'vitest';
vi.stubGlobal('navigator', {});
const { trailsOff } = await import('./listen');
it('knows an unfinished sentence from a finished one', () => {
  for (const s of ['I really need to', 'I really need to.', 'Um,', 'so I have to call my', 'It’s just', 'I should']) expect(trailsOff(s), s).toBe(true);
  for (const s of ['Call the dentist.', 'I need to do my taxes', 'Reply to Sam’s email.', 'Clean the kitchen']) expect(trailsOff(s), s).toBe(false);
});
