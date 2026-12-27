import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { CreatureEntity, IslandEvent } from '../../shared/entities';
import { FIRST_MIX, nextOption, RECIPE, sentenceOf, shuffle, type Slot } from '../../shared/recipe';
import { FEARS_TEXT, LIKES_TEXT } from '../../shared/quirks';

const SLOTS: Record<Slot, string> = { mood: 'mood', animal: 'creature', habit: 'habit' };

/** Opens with a finished silly sentence. Tap a part to swap it, shuffle the lot, or write your own. */
export function CreatePanel({ onCreate, onClose }: { onCreate: (sentence: string) => void; onClose: () => void }) {
  const [mix, setMix] = useState(FIRST_MIX), [own, setOwn] = useState<string | null>(null), field = useRef<HTMLTextAreaElement>(null), first = useRef<HTMLButtonElement>(null), writing = own !== null;
  const sentence = own ?? sentenceOf(mix), part = (slot: Slot) => <button type="button" className="swap" ref={slot === 'mood' ? first : undefined} key={slot + mix[slot]} aria-label={`${RECIPE[slot][mix[slot]]}. Change the ${SLOTS[slot]}`} onClick={() => setMix(m => nextOption(m, slot))}>{RECIPE[slot][mix[slot]]}</button>;
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, [onClose]);
  useEffect(() => { if (writing) { field.current?.focus(); field.current?.select(); } else first.current?.focus({ preventScroll: true }); }, [writing]);
  const submit = (e: FormEvent) => { e.preventDefault(); if (sentence.trim().length > 2) onCreate(sentence); };
  return (
    <form className="panel create" onSubmit={submit} aria-labelledby="create-title">
      <h2 id="create-title">Who should live here?</h2>
      {writing
        ? <><textarea ref={field} aria-label="Describe your creature" rows={2} maxLength={160} value={own} onChange={e => setOwn(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }} /><p className="hint">Give it a mood and a strange habit. A fear helps too.</p></>
        : <><p className="mix">{sentence.split(' ')[0]} {part('mood')} {part('animal')} who {part('habit')}</p><p className="hint">Tap any part to change it.</p></>}
      <div className="row">
        <div className="options">{writing ? <button type="button" className="quiet" onClick={() => setOwn(null)}>Give me ideas</button> : <><button type="button" className="quiet" onClick={() => setMix(m => shuffle(m))}>Shuffle</button><button type="button" className="quiet" onClick={() => setOwn(sentence)}>Write my own</button></>}</div>
        <button type="submit" className="main" disabled={sentence.trim().length < 3}>Lay the egg</button>
      </div>
      <button type="button" className="close" onClick={onClose} aria-label="Close">×</button>
    </form>
  );
}

export function CreatureCard({ creature, events, now, onClose }: { creature: CreatureEntity; events: IslandEvent[]; now: number; onClose: () => void }) {
  const diary = events.filter(e => e.at <= now && e.who.includes(creature.id)).slice(-4).reverse(), { love, fear, line } = creature.quirk;
  return (
    <aside className="panel card" aria-label={`About ${creature.name}`}>
      <button className="close" onClick={onClose} aria-label="Close">×</button>
      <h2>{creature.name}</h2>
      <p className="line">{line}</p>
      {creature.sentence && <p className="said">“{creature.sentence}”</p>}
      <p className="facts">Loves {LIKES_TEXT[love]}. Afraid of {FEARS_TEXT[fear]}.</p>
      {diary.length > 0 && <ul>{diary.map(e => <li key={e.id}>{e.text}</li>)}</ul>}
    </aside>
  );
}
