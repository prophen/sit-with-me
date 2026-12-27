import { Canvas, type RootState } from '@react-three/fiber';
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { NeutralToneMapping, PCFShadowMap } from 'three';
import { plot, sizeAmong } from '../shared/garden';
import { lookUp, plantOf, sitDown, standUp, type Entry, type Outcome, type Session } from '../shared/session';
import { cleanGoal, ladderFor, outcomeOf, unstick, type Stuck } from '../shared/steps';
import { bookChime, cancelChime, clock, useNow } from './focus/clock';
import { companion } from './focus/companions';
import { canListen } from './focus/listen';
import { canFloat, Floating, openFloating } from './focus/Floating';
import { isShared, loadConnected, loadEntries, loadSession, saveConnected, saveEntries, saveSession } from './focus/store';
import { useIsland } from './life/useIsland';
import { useShared } from './live/useShared';
import { CameraRig } from './scene/CameraRig';
import { Creature } from './scene/Creature';
import { Desk } from './scene/Desk';
import { Effects } from './scene/Effects';
import { GiftBox, SnackBerry } from './scene/Extras';
import { Guests } from './scene/Guests';
import { Land } from './scene/Land';
import { Plant } from './scene/Plant';
import { Daylight, Sky, SmallLife } from './scene/Sky';
import { Warm } from './scene/Warm';
import { Water } from './scene/Water';
import { AskPanel, CarePanel, CheckPanel, Company, Memory, PlanPanel, PlantedPanel, Theirs, WorkPanel } from './ui/Session';

/** Phones and small tablets get fewer pixels and no lens effects. */
const low = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const NAME = 'Sit With Me';

class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="notice"><section className="panel" role="alert"><h1>The island could not load</h1><p>It needs WebGL for 3D graphics. Turn on hardware acceleration in your browser settings, or try another browser.</p><button className="main" onClick={() => location.reload()}>Try again</button></section></div> : this.props.children; }
}

/** The session matters more than the shared island, so a failed write never interrupts it. */
const quietly = (e: unknown) => { if (import.meta.env.DEV) console.info('Island:', e); };

type Phase = 'care' | 'ask' | 'plan' | 'work' | 'check' | 'planted';

function Island() {
  const [session, setSession] = useState<Session | null>(loadSession), [entries, setEntries] = useState<Entry[]>(loadEntries);
  const { world, apply, feed } = useIsland(w => { const g = { ...w, plants: [...w.plants, ...entries.filter(e => !isShared(e)).map(e => plantOf(e))] }; return session ? sitDown(g, session.who, Date.now(), true) : g; });
  const shared = useShared(), { garden, waves } = shared, [planting, setPlanting] = useState(false), [note, setNote] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>(session ? 'work' : 'ask'), now = useNow();
  const [goal, setGoal] = useState(''), [step, setStep] = useState(''), [rung, setRung] = useState(0), [who, setWho] = useState(session?.who ?? 'loaf'), [say, setSay] = useState<string | null>(null);
  const [focusId, setFocus] = useState<string | null>(session?.who ?? null), [memory, setMemory] = useState<string | null>(null), [three, setThree] = useState<RootState | null>(null), [lit, setLit] = useState(false), [win, setWin] = useState<Window | null>(null);
  const [connected, setConnected] = useState(loadConnected), [ladder, setLadder] = useState<string[]>(session?.ladder ?? []), [stock, setStock] = useState(false), [thinking, setThinking] = useState(false), asked = useRef(0);
  const online = connected && shared.status === 'live', coach = online && shared.able.coach, pass = online && shared.able.voice && canListen ? shared.pass : null;
  const focus = world.creatures.find(c => c.id === focusId) ?? null, yours = entries.at(-1), remembered = entries.find(e => e.id === memory), theirs = !remembered && garden?.find(p => p.id === memory);

  const pick = useCallback((id: string) => { if (phase === 'ask') { setWho(id); setFocus(id); setMemory(null); } }, [phase]), release = useCallback(() => setFocus(null), []), light = useCallback(() => setLit(true), []), sink = useCallback(() => setWin(null), []);
  const keep = (s: Session | null) => { setSession(s); saveSession(s); };
  /** Waits for a helper, but not for long, and ignores the answer if you have moved on. Null means carry on without it. */
  const help = async <T extends { care: boolean }>(call: () => Promise<T>): Promise<T | null | 'moved on'> => {
    const n = ++asked.current; setThinking(true); let got: T | null = null;
    try { got = await Promise.race([call(), new Promise<never>((_, no) => setTimeout(no, 13_000))]); } catch (e) { quietly(e); }
    if (n !== asked.current) return 'moved on'; setThinking(false); if (got?.care) { cancelChime(); keep(null); setFocus(null); setPhase('care'); return 'moved on'; } return got;
  };
  const drop = () => { asked.current++; setThinking(false); };
  const plan = async (said = goal) => {
    const g = cleanGoal(said); if (!g) return; const use = (title: string, steps: string[], ready: boolean) => { setGoal(title); setLadder(steps); setStock(ready); setRung(0); setStep(steps[0]); };
    use(g, ladderFor(g), true); setFocus(who); setMemory(null); setPhase('plan'); if (!coach) return;
    const p = await help(() => shared.plan(who, g)); if (p && p !== 'moved on') use(p.title, p.steps, false);
  };
  // Never queued while offline: arriving late would seat you after you had finished
  const sit = (minutes: number) => { if (shared.status === 'live') shared.sit(minutes).catch(quietly); };
  const start = (minutes: number) => { const t = Date.now(), endsAt = t + minutes * 60_000; keep({ goal, step: step.trim(), rung, who, minutes, startedAt: t, endsAt, ladder }); bookChime(endsAt); apply(w => sitDown(w, who, t)); sit(minutes); setSay(null); setNote(null); setFocus(who); setPhase('work'); };
  const stuck = (why: Stuck) => { if (!session) return; const u = unstick(why, session.ladder, session.rung); keep({ ...session, rung: u.rung, step: u.step ?? session.step }); setSay(u.say); };
  const tell = async (said: string) => {
    if (!session) return; const s = session, a = coach ? await help(() => shared.unstick(s.who, s.goal, s.step, said)) : null; if (a === 'moved on') return;
    if (a) { keep({ ...s, step: a.step ?? s.step }); setSay(a.say); } else stuck('big');
  };
  const reflect = async (said: string) => {
    if (!session) return; const s = session, a = coach ? await help(() => shared.reflect(s.who, s.goal, said)) : null; if (a === 'moved on') return;
    void finish(a ? a.outcome : outcomeOf(said), a?.say ?? null);
  };
  const check = useCallback(() => { asked.current++; setThinking(false); cancelChime(); setSession(s => { if (s) apply(w => lookUp(w, s.who, Date.now())); return s; }); setSay(null); setPhase('check'); }, [apply]);
  const more = () => { if (!session) return; const t = Date.now(), endsAt = t + 600_000; keep({ ...session, minutes: 10, startedAt: t, endsAt }); bookChime(endsAt); apply(w => sitDown(w, session.who, t, true)); sit(10); setPhase('work'); };
  const finish = async (outcome: Outcome, words: string | null = null) => {
    if (!session || planting) return; drop(); setSay(words); setPlanting(true); const goal = session.goal, who = session.who; let e: Entry | null = null;
    if (shared.status === 'live') try { const p = await Promise.race([shared.plant(outcome), new Promise<never>((_, no) => setTimeout(no, 6000))]); e = { id: p.id, goal, who, outcome, at: p.at, x: p.x, z: p.z }; } catch (err) { quietly(err); }
    const t = Date.now(); if (!e) { const id = `yours-${t}`; e = { id, goal, who, outcome, at: t, ...plot(world.plants, id) }; } // still yours, only on this browser
    const mine = e, all = [...entries, mine]; setEntries(all); saveEntries(all); apply(w => standUp(w, mine, t)); setGoal(goal); setStep(''); keep(null); setFocus(who); setPhase('planted'); setPlanting(false); win?.close();
  };
  const wave = (id: string) => { shared.wave(id).then(() => setNote('You waved.'), () => setNote('That’s enough waving for now.')); };
  const dig = (e: Entry) => { const gone = () => { const all = entries.filter(o => o.id !== e.id); setEntries(all); saveEntries(all); apply(w => ({ ...w, plants: w.plants.filter(p => p.id !== e.id) })); setMemory(null); }; if (isShared(e)) shared.remove(e.id).then(gone, quietly); else gone(); };
  const again = () => { void plan(); }, fresh = () => { setSay(null); setGoal(''); setFocus(null); setPhase('ask'); };

  // Visitors' plants come and go with the shared garden. Your new one waits for your companion to get there.
  useEffect(() => {
    if (!garden || planting) return; const ids = new Set(garden.map(p => p.id));
    apply(w => {
      const have = new Map(w.plants.map(p => [p.id, p])), first = !w.plants.some(p => garden.some(g => g.id === p.id)), stay = w.plants.filter(p => p.plantedAt === undefined || p.id.startsWith('yours-') || ids.has(p.id)), fresh = garden.filter(g => !have.has(g.id));
      return fresh.length || stay.length !== w.plants.length ? { ...w, plants: [...stay, ...fresh.map(g => plantOf({ ...g, goal: '', who: '' }, first ? 0 : Date.now()))] } : w;
    });
  }, [garden, planting, apply]);
  const [seen, setSeen] = useState(0); useEffect(() => { if (waves > seen && phase === 'work') setNote('Someone waved at you.'); if (waves !== seen) setSeen(waves); }, [waves, seen, phase]);
  useEffect(() => { if (!note) return; const id = setTimeout(() => setNote(null), 6000); return () => clearTimeout(id); }, [note]);

  // The chime is booked on the audio clock and rings by itself. This only moves the screen along.
  const over = phase === 'work' && session !== null && now >= session.endsAt;
  useEffect(() => { if (over) { asked.current++; setThinking(false); setSay(null); apply(w => lookUp(w, session!.who, Date.now())); setPhase('check'); } }, [over, session, apply]);
  // After a reload, browsers allow sound only once you click something
  useEffect(() => { if (!session || Date.now() >= session.endsAt) return; const f = () => bookChime(session.endsAt); addEventListener('pointerdown', f, { once: true }); return () => removeEventListener('pointerdown', f); }, []);
  useEffect(() => { document.title = phase === 'work' && session ? `${clock(session.endsAt - now)} · ${companion(session.who).name} is with you` : phase === 'check' ? 'How did it go?' : NAME; }, [phase, session, now]);
  const crowd = sizeAmong(world.plants.filter(p => p.plantedAt !== undefined).length);
  const work = (tight: boolean) => session && phase === 'work' && <WorkPanel session={session} say={say} note={note} now={now} thinking={thinking} pass={pass} tight={tight} onStuck={stuck} onTell={tell} onFinish={check} onFloat={!tight && canFloat && !win && three ? () => { openFloating().then(setWin, () => setSay('This browser wouldn’t open the small window.')); } : undefined} />;

  return (
    <>
      <main className="island" data-ready={lit} aria-label="A 3D island where small creatures live and work. Drag to look around, scroll or pinch to zoom.">
        <Canvas frameloop={lit ? 'always' : 'never'} shadows={{ type: PCFShadowMap }} dpr={[1, low ? 1.5 : 2]} camera={{ fov: 30, near: 0.5, far: 220, position: [-22, 19, 36] }} gl={{ antialias: low, powerPreference: 'high-performance', toneMapping: NeutralToneMapping }} onCreated={state => { if (import.meta.env.DEV) Object.assign(window, { island: state.get }); setThree(state); }}>
          <Daylight low={low} /><Sky /><Water /><SmallLife />
          <Land low={low} onGround={phase === 'work' ? () => {} : feed} />
          <Desk worker={world.creatures.find(c => c.id === who) ?? null} />
          {world.plants.map((p, i) => <Plant key={p.id} plant={p} scale={p.plantedAt === undefined ? 1 : crowd} delay={p.plantedAt ? 0 : 0.1 + Math.min(i, 50) * 0.012} onPick={p.plantedAt === undefined || phase === 'work' ? undefined : setMemory} />)}
          {world.creatures.map(c => <Creature key={c.id} creature={c} onPick={pick} />)}
          <Guests people={shared.status === 'live' ? shared.people : []} onWave={wave} />
          {world.gifts.map(g => <GiftBox key={g.id} gift={g} />)}
          {world.snacks.map(s => <SnackBerry key={s.id} snack={s} />)}
          <CameraRig focus={focus} panel={phase === 'work' ? 'strip' : 'sheet'} onTakeOver={release} />
          {!low && <Effects />}
          <Warm low={low} onReady={light} />
        </Canvas>
      </main>
      <h1 className="title">{NAME}</h1>
      <Company status={shared.status} count={shared.people.length} />
      {remembered && phase !== 'work' && <Memory entry={remembered} onRemove={() => dig(remembered)} onClose={() => setMemory(null)} />}
      {theirs && phase !== 'work' && <Theirs outcome={theirs.outcome} at={theirs.at} onClose={() => setMemory(null)} />}
      {note && phase !== 'work' && <p className="note" role="status">{note}</p>}
      <div className={phase === 'work' ? 'dock' : 'side'}>
        {phase === 'ask' && <AskPanel goal={goal} who={who} pass={pass} helper={shared.able.voice || shared.able.coach} connected={connected} onConnected={on => { setConnected(on); saveConnected(on); }} onGoal={setGoal} onWho={id => { setWho(id); setFocus(id); }} onNext={plan} />}
        {phase === 'care' && <CarePanel onBack={fresh} />}
        {phase === 'plan' && <PlanPanel goal={goal} step={step} who={who} thinking={thinking} stock={stock && shared.able.coach && connected} canShrink={rung < ladder.length - 1} onStep={setStep} onShrink={() => { setRung(rung + 1); setStep(ladder[rung + 1]); }} onBack={() => { drop(); setPhase('ask'); }} onStart={start} />}
        {work(false)}
        {phase === 'check' && session && <CheckPanel session={session} now={now} pass={pass} thinking={thinking} onTell={reflect} onOutcome={o => void finish(o)} onMore={more} />}
        {phase === 'planted' && yours && <PlantedPanel entry={yours} say={say} total={entries.filter(e => world.plants.some(p => p.id === e.id)).length} onAgain={again} onNew={fresh} />}
      </div>
      {win && three && <Floating win={win} three={three} onClose={sink}>{work(true) || <section className="work tight"><p className="step">{phase === 'check' ? 'Time’s up. Tell me how it went in the main window.' : 'Nice work.'}</p></section>}</Floating>}
    </>
  );
}
export const App = () => <Fallback><Island /></Fallback>;
