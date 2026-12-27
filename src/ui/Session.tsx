import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Entry, Outcome, Session } from '../../shared/session';
import { MAX_GOAL, STUCK, type Stuck } from '../../shared/steps';
import type { Shared } from '../live/useShared';
import { clock } from '../focus/clock';
import { companion, COMPANIONS } from '../focus/companions';
import { Mic } from './Mic';

/** Mints a listening pass, or null when voice is unavailable or switched off. */
export type Pass = (() => Promise<string>) | null;
/** Hush never speaks, so lines about Hush already start with the name. */
function Says({ who, children }: { who: string; children: string }) { const { name } = companion(who); return <p className="say" role="status">{!children.startsWith(name) && <b>{name}</b>} {children}</p>; }

const IDEAS = ['Reply to that email', 'Tidy the kitchen', 'Start my taxes', 'Finish the slides'];

/** People at desks are always real. Residents only wander, except the one sitting with you. */
export function Company({ status, count: here }: { status: Shared['status']; count: number }) {
  const count = status === 'live' ? here : 0, text = status === 'solo' ? 'Demo mode. Just you and the residents.' : status === 'joining' ? 'Finding the island…' : status === 'away' ? 'Not connected. You can still work.' : count === 0 ? 'Nobody else is at a desk right now' : count === 1 ? '1 other person is at a desk' : `${count} other people are at their desks`;
  return <p className="company" role="status"><i className={count ? 'on' : ''} />{text}</p>;
}

export function AskPanel({ goal, who, pass, helper, connected, onConnected, onGoal, onWho, onNext }: { goal: string; who: string; pass: Pass; helper: boolean; connected: boolean; onConnected: (on: boolean) => void; onGoal: (g: string) => void; onWho: (id: string) => void; onNext: (goal?: string) => void }) {
  const submit = (e: FormEvent) => { e.preventDefault(); if (goal.trim()) onNext(); };
  return (
    <form className="panel sheet" onSubmit={submit}>
      <h2><label htmlFor="goal">What have you been putting off?</label></h2>
      <textarea id="goal" rows={2} maxLength={MAX_GOAL} value={goal} placeholder="Call the dentist" onChange={e => onGoal(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e); }} />
      {pass && <Mic label="Say it out loud" pass={pass} onText={onGoal} onSaid={t => { onGoal(t); onNext(t); }} />}
      {!goal && !pass && <div className="chips">{IDEAS.map(i => <button type="button" className="chip" key={i} onClick={() => onGoal(i)}>{i}</button>)}</div>}
      <fieldset><legend>Who should sit with you?</legend>
        <div className="friends">{COMPANIONS.map(c => <label key={c.id} className="friend"><input type="radio" name="who" checked={who === c.id} onChange={() => onWho(c.id)} /><i style={{ background: c.color }} />{c.name}</label>)}</div>
        <p className="hint" aria-live="polite">{companion(who).manner}</p>
      </fieldset>
      <button className="main" disabled={!goal.trim()}>Find a first step</button>
      {helper ? <label className="switch"><input type="checkbox" checked={connected} onChange={e => onConnected(e.target.checked)} /><i /><span>{connected ? 'Voice goes to AssemblyAI and words go to OpenAI, to find your step. Other visitors never see them.' : 'Voice and AI are off. What you type stays in this browser.'}</span></label>
        : <p className="hint">What you type stays in this browser.</p>}
    </form>
  );
}

const LENGTHS = [2, 10, 25];
export function PlanPanel({ goal, step, who, thinking, stock, canShrink, onStep, onShrink, onBack, onStart }: { goal: string; step: string; who: string; thinking: boolean; stock: boolean; canShrink: boolean; onStep: (s: string) => void; onShrink: () => void; onBack: () => void; onStart: (minutes: number) => void }) {
  const [minutes, setMinutes] = useState(2), { name } = companion(who);
  if (thinking) return <section className="panel sheet" role="status"><p className="goal">{goal}</p><h2>{name} is thinking<span className="dots" aria-hidden="true"><i /><i /><i /></span></h2><button type="button" className="quiet" onClick={onBack}>Back</button></section>;
  return (
    <form className="panel sheet" onSubmit={e => { e.preventDefault(); if (step.trim()) onStart(minutes); }}>
      <p className="goal">{goal}</p>
      <h2><label htmlFor="step">Just this much first</label></h2>
      <textarea id="step" rows={2} maxLength={200} value={step} onChange={e => onStep(e.target.value)} />
      {canShrink ? <button type="button" className="quiet" onClick={onShrink}>Make it smaller</button> : <p className="hint">That’s as small as it gets. You can edit it.</p>}
      {stock && <p className="hint">This is a ready-made step, so change it to fit.</p>}
      <fieldset><legend>For how long?</legend><div className="lengths">{LENGTHS.map(m => <label key={m} className="length"><input type="radio" name="minutes" checked={minutes === m} onChange={() => setMinutes(m)} />{m} min</label>)}</div></fieldset>
      <button className="main" disabled={!step.trim()}>Sit down with {name}</button>
      <button type="button" className="quiet" onClick={onBack}>Back</button>
    </form>
  );
}

/** `tight` is the version for the small floating window. */
export function WorkPanel({ session, say, note, now, thinking, pass, tight = false, onStuck, onTell, onFinish, onFloat }: { session: Session; say: string | null; note: string | null; now: number; thinking: boolean; pass: Pass; tight?: boolean; onStuck: (why: Stuck) => void; onTell: (said: string) => void; onFinish: () => void; onFloat?: () => void }) {
  const [asking, setAsking] = useState(false), left = session.endsAt - now, { name } = companion(session.who);
  return (
    <section className={tight ? 'work tight' : 'panel work'} aria-label="Work session">
      <div className="bar" aria-hidden="true"><i style={{ width: `${100 * (1 - Math.max(0, left) / (session.minutes * 60_000))}%` }} /></div>
      {asking ? <>
        <p className="step">What’s in the way?</p>
        {pass && <Mic label={`Tell ${name}`} pass={pass} onSaid={t => { onTell(t); setAsking(false); }} />}
        <div className="reasons">{(Object.keys(STUCK) as Stuck[]).map(k => <button key={k} className="chip" onClick={() => { onStuck(k); setAsking(false); }}>{STUCK[k]}</button>)}</div>
        <button className="quiet" onClick={() => setAsking(false)}>Never mind</button>
      </> : <>
        <div className="line"><time role="timer" className={left > 599_000 ? 'long' : undefined}>{clock(left)}</time><div><p className="step">{session.step}</p></div></div>
        {note && <p className="say" role="status"><b>{note}</b></p>}
        {thinking ? <p className="say" role="status"><b>{name}</b> is thinking…</p> : say && <Says who={session.who}>{say}</Says>}
        <div className="acts"><button className="main" onClick={onFinish}>I’m finished</button><button className="soft" onClick={() => setAsking(true)}>I’m stuck</button>{onFloat && <button className="quiet" onClick={onFloat}>Keep {name} on screen</button>}</div>
      </>}
    </section>
  );
}

export function CheckPanel({ session, now, pass, thinking, onTell, onOutcome, onMore }: { session: Session; now: number; pass: Pass; thinking: boolean; onTell: (said: string) => void; onOutcome: (o: Outcome) => void; onMore: () => void }) {
  const first = useRef<HTMLHeadingElement>(null); useEffect(() => first.current?.focus(), []);
  return (
    <section className="panel sheet" aria-label="How it went">
      <p className="goal">{session.goal}</p>
      <h2 ref={first} tabIndex={-1}>{now >= session.endsAt ? 'Time’s up. How did it go?' : 'How did it go?'}</h2>
      {thinking ? <p role="status">{companion(session.who).name} is taking that in…</p> : pass && <Mic label={`Tell ${companion(session.who).name}`} pass={pass} onSaid={onTell} />}
      <div className="stack"><button className="main" onClick={() => onOutcome('done')}>I did it</button><button className="soft" onClick={() => onOutcome('started')}>I made a start</button><button className="soft" onClick={() => onOutcome('later')}>Not this time</button></div>
      <button className="quiet" onClick={onMore}>Keep going for 10 more minutes</button>
    </section>
  );
}

const CHEER: Record<Outcome, [string, string]> = {
  done: ['You did it', 'planted a flower for it.'], started: ['You started', 'planted a tulip. Starting was the hard part.'], later: ['You showed up', 'planted a little mushroom anyway. It can wait here for you.'],
};
export function PlantedPanel({ entry, say, total, onAgain, onNew }: { entry: Entry; say: string | null; total: number; onAgain: () => void; onNew: () => void }) {
  const [title, line] = CHEER[entry.outcome];
  return (
    <section className="panel sheet" role="status">
      <h2>{title}</h2>{say && <Says who={entry.who}>{say}</Says>}<p>{companion(entry.who).name} {line}</p>
      {total > 1 && <p className="hint">{total} plants on the island are yours. Tap one to remember what it was.</p>}
      {entry.outcome !== 'done' && <button className="main" onClick={onAgain}>Take one more step</button>}
      <button className={entry.outcome === 'done' ? 'main' : 'quiet'} onClick={onNew}>Do something else</button>
    </section>
  );
}
/** Some things are too heavy for a timer. */
export function CarePanel({ onBack }: { onBack: () => void }) {
  return (
    <section className="panel sheet" role="status">
      <h2>This sounds heavier than a task</h2>
      <p>You don’t have to carry it alone, and a small creature isn’t the right help. A real person can talk with you now.</p>
      <p>In the US and Canada, call or text <a href="tel:988">988</a>. Anywhere else, <a href="https://findahelpline.com" target="_blank" rel="noreferrer">findahelpline.com</a> lists free lines by country. If you’re in danger right now, call your local emergency number.</p>
      <button className="quiet" onClick={onBack}>Back to the island</button>
    </section>
  );
}

const WAS: Record<Outcome, string> = { done: 'You did this', started: 'You started this', later: 'You sat down with this' };
export function Memory({ entry, onRemove, onClose }: { entry: Entry; onRemove: () => void; onClose: () => void }) {
  return <aside className="panel memory" aria-label="Your plant"><button className="close" aria-label="Close" onClick={onClose}>×</button><h2>{entry.goal}</h2><p>{WAS[entry.outcome]} with {companion(entry.who).name} on {new Date(entry.at).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}.</p><button className="quiet" onClick={onRemove}>Dig it up</button></aside>;
}
const THEIRS: Record<Outcome, string> = { done: 'Someone finished a thing they’d been putting off.', started: 'Someone made a start on something.', later: 'Someone showed up. That counts.' };
/** Another visitor's plant. What they were doing stays with them. */
export function Theirs({ outcome, at, onClose }: { outcome: Outcome; at: number; onClose: () => void }) {
  return <aside className="panel memory" aria-label="Someone’s plant"><button className="close" aria-label="Close" onClick={onClose}>×</button><p className="theirs">{THEIRS[outcome]}</p><p className="hint">{new Date(at).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</p></aside>;
}
