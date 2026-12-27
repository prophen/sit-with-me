import { useEffect, useRef, useState } from 'react';
import { listen, type Listening } from '../focus/listen';

/** Tap, talk, stop. Shows your words as they arrive. */
export function Mic({ label, pass, onText, onSaid }: { label: string; pass: () => Promise<string>; onText?: (text: string) => void; onSaid: (text: string) => void }) {
  const [state, setState] = useState<'idle' | 'on' | 'ending'>('idle'), [heard, setHeard] = useState(''), [trouble, setTrouble] = useState(''), live = useRef<Listening>(null), bars = useRef<HTMLSpanElement>(null);
  useEffect(() => () => live.current?.cancel(), []);
  const start = () => {
    setTrouble(''); setHeard(''); setState('on');
    live.current = listen({ pass, onText: t => { setHeard(t); onText?.(t); }, onLevel: l => bars.current?.style.setProperty('--level', l.toFixed(2)),
      onDone: t => { setState('idle'); if (t) onSaid(t); else setTrouble('I didn’t catch that. Try again, or type it.'); },
      onFail: why => { setState('idle'); setTrouble(why === 'blocked' ? 'The microphone is blocked. Allow it in your browser, or type instead.' : 'Listening isn’t working right now. You can type instead.'); } });
  };
  return (
    <div className="talk">
      {state === 'idle' ? <button type="button" className="mic" onClick={start}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" /><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>{label}</button>
        : <button type="button" className="mic on" disabled={state === 'ending'} onClick={() => { setState('ending'); live.current?.finish(); }}><span className="bars" ref={bars} aria-hidden="true"><i /><i /><i /><i /></span>{state === 'ending' ? 'One moment…' : 'Listening. Tap when done'}</button>}
      {!onText && heard && state !== 'idle' && <p className="heard">{heard}</p>}
      {trouble && <p className="hint" role="alert">{trouble}</p>}
    </div>
  );
}
