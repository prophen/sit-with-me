/**
 * How creatures live. Pure functions over plain data: the browser runs this today and the Convex tick can run it as is.
 * Every scene must be readable with the sound off.
 */
import { planCreature } from '../src/sculpt/bodies';
import { BUTTERFLIES, butterflyAt, GULLS, gullAt } from './ambient';
import type { Beat, CreatureEntity, Emote, IslandEvent, Spot, World } from './entities';
import { beatAt, endOf, gap, poseAt, SPEED, towards } from './motion';
import { seeded } from './random';
import { isPathClear, isWalkable, DESK, LANTERNS, POND } from './terrain';

type Rand = ReturnType<typeof seeded>;
export const EGG_MS = 5200;
const LOOK_MS = 3400;

export const isHatched = (c: CreatureEntity, now: number) => now >= c.hatchesAt;
export const placeOf = (c: CreatureEntity, now: number): Spot => { const p = poseAt(beatAt(c.script, now), now); return { x: p.x, z: p.z }; };
/** Available to join someone else's scene. Newcomers are not, until they have had their own moment. */
const free = (c: CreatureEntity, now: number) => isHatched(c, now) && now >= c.busyUntil && c.scenes > 1;
const room = (a: CreatureEntity, b: CreatureEntity) => (a.size + b.size) * 0.62 + 0.35;

/** Straight there if possible, otherwise around one corner. */
export function route(from: Spot, to: Spot, r: Rand): Spot[] | null {
  if (!isWalkable(to.x, to.z)) return null;
  if (isPathClear(from.x, from.z, to.x, to.z)) return [to];
  for (let i = 0; i < 40; i++) {
    const a = r(0, Math.PI * 2), d = r(1, 5), via = { x: from.x + Math.cos(a) * d, z: from.z + Math.sin(a) * d };
    if (isPathClear(from.x, from.z, via.x, via.z) && isPathClear(via.x, via.z, to.x, to.z)) return [via, to];
  }
  return null;
}

/** Writes beats one after another. */
export class Writer {
  beats: Beat[] = [];
  constructor(public at: Spot, public t: number) {}
  go(stops: Spot[], gait: Beat['gait'], emote?: Emote) {
    for (const to of stops) { const arrivesAt = this.t + (gap(this.at, to) / SPEED[gait]) * 1000; this.beats.push({ act: 'idle', gait, from: this.at, to, startedAt: this.t, arrivesAt, endsAt: arrivesAt, emote }); this.at = to; this.t = arrivesAt; }
    return this;
  }
  do(act: Beat['act'], ms: number, o: { facing?: number; emote?: Emote; targetId?: string } = {}) { this.beats.push({ act, gait: 'walk', from: this.at, to: this.at, startedAt: this.t, arrivesAt: this.t, endsAt: this.t + ms, ...o }); this.t += ms; return this; }
}

/** Mutable copy used while planning one step. */
class Draft {
  changed = false;
  w: World;
  constructor(world: World, readonly now: number, readonly night: boolean) { this.w = { ...world, creatures: [...world.creatures], gifts: [...world.gifts], snacks: [...world.snacks], events: [...world.events] }; }
  /** `lead` is whose idea it was. Only their scene count moves on. */
  act(c: CreatureEntity, s: Writer, busy: boolean, lead = true) {
    const i = this.w.creatures.findIndex(o => o.id === c.id);
    this.w.creatures[i] = { ...this.w.creatures[i], script: s.beats, scenes: c.scenes + (lead ? 1 : 0), busyUntil: busy ? s.t : 0 }; this.changed = true;
  }
  tell(at: number, who: CreatureEntity[], text: string) { this.w.events.push({ id: `${who[0].id}-${who[0].scenes}-${this.w.events.length}-${Math.round(at)}`, at, who: who.map(c => c.id), text }); }
  others(c: CreatureEntity) { return this.w.creatures.filter(o => o.id !== c.id && isHatched(o, this.now)); }
  spotFor(c: CreatureEntity, near: Spot, min: number, max: number, r: Rand, from = placeOf(c, this.now)): Spot[] | null {
    for (let i = 0; i < 36; i++) {
      const a = r(0, Math.PI * 2), d = r(min, max), to = { x: near.x + Math.cos(a) * d, z: near.z + Math.sin(a) * d };
      if (to.z < -1.9 && min > 0.8) continue; // stay where people can see
      if (Math.abs(to.x - DESK.x) < 1.5 && to.z > DESK.z) continue; // not between you and the desk
      if (this.w.plants.some(p => gap(p, to) < 0.4) || this.others(c).some(o => gap(o.script.at(-1)!.to, to) < room(c, o))) continue;
      const way = route(from, to, r); if (way) return way;
    }
    return null;
  }
}

/** The reaction shot is where temperament shows. */
function react(s: Writer, c: CreatureEntity, ms: number, facing: number) {
  switch (c.quirk.temper) {
    case 'nervous': return s.do('startle', 700, { facing, emote: 'startle' }).do('celebrate', Math.max(600, ms - 700), { facing, emote: 'heart' });
    case 'grumpy': return s.do('sulk', ms * 0.55, { facing: facing + 2.2, emote: 'sulk' }).do('celebrate', ms * 0.45, { facing, emote: 'heart' });
    case 'sleepy': return s.do('idle', ms * 0.5, { facing }).do('celebrate', ms * 0.5, { facing, emote: 'heart' });
    default: return s.do(c.quirk.habit === 'spins' ? 'spin' : 'celebrate', ms, { facing, emote: 'heart' });
  }
}

/** Creep up, set down a present, realize what just happened, run, hide. */
function gift(d: Draft, c: CreatureEntity, r: Rand): boolean {
  const here = placeOf(c, d.now), lately = d.w.events.filter(e => e.who[0] === c.id && e.text.includes('left a present')).slice(-3).map(e => e.who[1]); // spread presents around
  const people = d.others(c).filter(o => free(o, d.now)).sort((a, b) => Number(lately.includes(a.id)) - Number(lately.includes(b.id)) || gap(here, placeOf(a, d.now)) - gap(here, placeOf(b, d.now)));
  for (const p of people.slice(0, 4)) {
    const there = placeOf(p, d.now), reach = room(c, p) + 0.5, a0 = Math.atan2(here.z - there.z, here.x - there.x);
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
      const stand = { x: there.x + Math.cos(a0 + turn) * reach, z: there.z + Math.sin(a0 + turn) * reach }, way = route(here, stand, r); if (!way) continue;
      const nervous = c.quirk.temper === 'nervous', to = towards(stand, there), back = towards(there, stand), s = new Writer(here, d.now);
      s.go(way, nervous ? 'creep' : 'walk', nervous ? 'sweat' : 'music');
      const arrived = s.t; if (arrived - d.now > 14000) break;
      s.do('give', 1500, { facing: to, targetId: p.id }); const dropped = arrived + 750, opened = dropped + (nervous ? 2300 : 1500);
      if (nervous) {
        s.do('startle', 850, { facing: to, emote: 'startle' }); d.tell(s.t, [c], `${c.name} panicked and hid.`);
        const away = d.spotFor(c, stand, 1.8, 3.2, r, stand); if (away) s.go(away, 'run', 'sweat'); s.do('hide', 4200, { facing: towards(s.at, there) + 0.5 }).do('peek', 1800, { facing: towards(s.at, there) });
      } else if (c.quirk.temper === 'grumpy') s.do('sulk', 2600, { facing: to + 2.4, emote: 'sulk' }); else s.do('idle', 900, { facing: to }).do('celebrate', 1800, { facing: to, emote: 'heart' });
      const q = new Writer(there, d.now); q.do('idle', arrived - d.now + 300, {}).do('idle', opened - q.t, { facing: back }); react(q, p, 2600, back);
      d.act(c, s, true); d.act(p, q, true, false);
      const k = 0.52 + (p.size - c.size) * 0.1;
      d.w.gifts.push({ id: `gift-${c.id}-${c.scenes}`, from: c.id, to: p.id, x: stand.x + (there.x - stand.x) * k, z: stand.z + (there.z - stand.z) * k, droppedAt: dropped, openedAt: opened, color: c.look.colors.wing });
      d.tell(dropped, [c, p], `${c.name} left a present for ${p.name}.`);
      return true;
    }
  }
  return false;
}

function greet(d: Draft, c: CreatureEntity, r: Rand): boolean {
  const here = placeOf(c, d.now), people = d.others(c).filter(o => free(o, d.now)).sort((a, b) => gap(here, placeOf(a, d.now)) - gap(here, placeOf(b, d.now)));
  for (const p of people.slice(0, 3)) {
    const there = placeOf(p, d.now), a0 = Math.atan2(here.z - there.z, here.x - there.x);
    for (const turn of [0, 0.6, -0.6, 1.2, -1.2]) {
      const stand = { x: there.x + Math.cos(a0 + turn) * room(c, p), z: there.z + Math.sin(a0 + turn) * room(c, p) }, way = route(here, stand, r); if (!way) continue;
      const s = new Writer(here, d.now).go(way, c.quirk.temper === 'nervous' ? 'creep' : 'walk'), arrived = s.t; if (arrived - d.now > 12000) break;
      const to = towards(stand, there), back = to + Math.PI, q = new Writer(there, d.now).do('idle', arrived - d.now + 200, {}); s.do('idle', 600, { facing: to });
      if (p.quirk.fear === 'crowds') {
        q.do('startle', 700, { facing: back, emote: 'startle' }); const away = d.spotFor(p, there, 1.6, 2.8, r, there); if (away) q.go(away, 'run', 'sweat'); q.do('peek', 2200, { facing: towards(q.at, stand) });
        s.do('sulk', 2400, { facing: to, emote: 'sulk' }); d.tell(arrived + 900, [c, p], `${c.name} said hello. ${p.name} left immediately.`);
      } else { react(s, c, 2400, to); react(q, p, 2600, back); d.tell(arrived + 900, [c, p], `${c.name} said hello to ${p.name}.`); }
      d.act(c, s, true); d.act(p, q, true, false); return true;
    }
  }
  return false;
}

/** Trails somebody wherever they go. */
function follow(d: Draft, c: CreatureEntity, r: Rand): boolean {
  const here = placeOf(c, d.now), p = d.others(c).filter(o => free(o, d.now) && gap(here, placeOf(o, d.now)) < 5).sort((a, b) => gap(here, placeOf(a, d.now)) - gap(here, placeOf(b, d.now)))[0]; if (!p) return false;
  const there = placeOf(p, d.now), way = d.spotFor(p, there, 1.8, 3.4, r); if (!way) return false;
  const end = way.at(-1)!, prev = way.length > 1 ? way[0] : there, a = towards(end, prev), stand = { x: end.x + Math.sin(a) * room(c, p), z: end.z + Math.cos(a) * room(c, p) };
  const mine = route(here, there, r), last = isPathClear(there.x, there.z, stand.x, stand.z) ? [stand] : null; if (!mine || !last || gap(here, there) < 0.3) return false;
  const lead = new Writer(there, d.now).do('idle', 900).go(way, 'walk'), s = new Writer(here, d.now).do('idle', 1900, { facing: towards(here, there) }).go([...mine.slice(0, -1), ...last], 'walk', 'music');
  if (!isPathClear(here.x, here.z, stand.x, stand.z) && mine.length === 1) return false;
  lead.do('look', 1500, { facing: towards(end, stand) }).do('idle', 1500, { facing: towards(end, stand) }); s.do('celebrate', 1400, { facing: towards(stand, end), emote: 'heart' });
  d.act(p, lead, true, false); d.act(c, s, true); d.tell(d.now + 1900, [c, p], `${c.name} is following ${p.name}.`); return true;
}

function water(d: Draft, c: CreatureEntity, r: Rand): boolean {
  const can = planCreature(c.look).can; if (!can) return false;
  const x = (can.at[0] + Math.cos(can.turn) * 0.56) * c.size, z = (can.at[2] - Math.sin(can.turn) * 0.56) * c.size, here = placeOf(c, d.now), beds = d.w.plants.filter(p => p.look.type === 'flower' || p.look.type === 'tulip');
  for (let i = 0; i < 50; i++) {
    const p = beds[Math.floor(r() * beds.length)], facing = r(-0.7, 1.4), to = { x: p.x - (x * Math.cos(facing) + z * Math.sin(facing)), z: p.z - (-x * Math.sin(facing) + z * Math.cos(facing)) };
    if (p.id === c.script.at(-1)?.targetId || gap(here, to) > 5 || d.others(c).some(o => gap(o.script.at(-1)!.to, to) < room(c, o) * 0.8)) continue;
    const way = route(here, to, r); if (!way) continue;
    d.act(c, new Writer(here, d.now).go(way, 'walk').do('tend', 5600, { facing, targetId: p.id }), false); if (r() < 0.3) d.tell(d.now + 5000, [c], `${c.name} watered a ${p.name.toLowerCase()}.`); return true;
  }
  return false;
}

/** Stands behind something far too small. */
function hide(d: Draft, c: CreatureEntity, r: Rand): boolean {
  const here = placeOf(c, d.now), cover = d.w.plants.filter(p => gap(p, here) < 4.5);
  for (let i = 0; i < 20 && cover.length; i++) {
    const p = cover[Math.floor(r() * cover.length)], to = { x: p.x + r(-0.1, 0.1), z: p.z - 0.45 - c.size * 0.35 }, way = route(here, to, r); if (!way) continue;
    d.act(c, new Writer(here, d.now).go(way, 'creep').do('hide', 3200, { facing: 0 }).do('peek', 2600, { facing: 0 }), false); if (r() < 0.6) d.tell(d.now + 4000, [c], `${c.name} is hiding behind a ${p.name.toLowerCase()}. Nobody tell them.`); return true;
  }
  return false;
}

function enjoy(d: Draft, c: CreatureEntity, r: Rand): boolean {
  if (c.quirk.love === 'friends') return greet(d, c, r);
  const { love } = c.quirk, spots: Spot[] = love === 'pond' ? [POND] : love === 'lanterns' ? LANTERNS.map(([x, z]) => ({ x, z })) : love === 'snacks' ? d.w.plants.filter(p => p.look.type === 'bush') : d.w.plants.filter(p => (love === 'mushrooms' ? p.look.type === 'mushroom' : p.look.type === 'flower' || p.look.type === 'tulip'));
  if (!spots.length) return false; const at = spots[Math.floor(r() * spots.length)], way = d.spotFor(c, at, love === 'pond' ? 2.25 : love === 'mushrooms' ? 1.25 : 0.7, love === 'pond' ? 2.7 : love === 'mushrooms' ? 1.8 : 1.1, r); if (!way) return false;
  const s = new Writer(placeOf(c, d.now), d.now).go(way, 'walk', 'music'); s.do('idle', 700, { facing: towards(s.at, at) }).do(c.quirk.habit === 'spins' ? 'spin' : 'celebrate', 2200, { facing: towards(s.at, at), emote: 'heart' }).do('idle', 1800, { facing: 0.2 }); d.act(c, s, false); return true;
}

function nap(d: Draft, c: CreatureEntity, r: Rand, odd: boolean): boolean {
  const here = placeOf(c, d.now), s = new Writer(here, d.now); if (odd) { const way = d.spotFor(c, { x: r(-1.5, 1.8), z: r(1.5, 5) }, 0, 1.2, r); if (way) s.go(way, 'walk'); }
  s.do('nap', r(8, 15) * 1000, { emote: 'sleep' }); d.act(c, s, false); return true;
}
function spin(d: Draft, c: CreatureEntity): boolean { d.act(c, new Writer(placeOf(c, d.now), d.now).do('spin', 2400, { emote: 'music' }).do('idle', 1200), false); return true; }
function wander(d: Draft, c: CreatureEntity, r: Rand): boolean {
  const here = placeOf(c, d.now), s = new Writer(here, d.now), way = r() < 0.6 ? d.spotFor(c, here, 0.9, 2.6, r) : null;
  if (way) s.go(way, 'walk'); s.do('idle', r(1.6, 4) * 1000, { facing: way ? r(-0.7, 0.7) : undefined }); d.act(c, s, false); return true;
}

function habit(d: Draft, c: CreatureEntity, r: Rand): boolean {
  switch (c.quirk.habit) { case 'gifts': return gift(d, c, r); case 'waters': return water(d, c, r); case 'naps': return nap(d, c, r, true); case 'spins': return spin(d, c); case 'follows': return follow(d, c, r); case 'hides': return hide(d, c, r); }
}

/** Fears interrupt whatever a creature was doing. */
function fright(d: Draft, c: CreatureEntity, r: Rand): boolean {
  const here = placeOf(c, d.now), beat = beatAt(c.script, d.now), { fear } = c.quirk; if (beat.act === 'hide' || beat.act === 'peek' || beat.act === 'look') return false;
  let from: Spot | null = null, text = '';
  if (fear === 'butterflies') for (let i = 0; i < BUTTERFLIES && !d.night; i++) { const b = butterflyAt(i, d.now); if (gap(b, here) < 0.95) { from = b; text = `${c.name} saw a butterfly and fled.`; } }
  if (fear === 'birds') for (let i = 0; i < GULLS && !d.night; i++) { const b = gullAt(i, d.now); if (gap(b, here) < 1.3) { from = b; text = `${c.name} hid from a gull.`; } }
  if (fear === 'crowds') { const near = d.others(c).map(o => placeOf(o, d.now)).filter(p => gap(p, here) < 1.5); if (near.length >= 2) { from = { x: (near[0].x + near[1].x) / 2, z: (near[0].z + near[1].z) / 2 }; text = `Too many people. ${c.name} left.`; } }
  if (fear === 'pond' && gap(here, POND) < 2.6) { from = POND; text = `${c.name} got too close to the pond and regretted it.`; }
  if (!from) return false;
  const s = new Writer(here, d.now).do('startle', 700, { facing: towards(here, from), emote: 'startle' }), a = towards(from, here);
  const way = d.spotFor(c, { x: here.x + Math.sin(a) * 2, z: here.z + Math.cos(a) * 2 }, 0, 1.3, r); if (way) s.go(way, 'run', 'sweat'); s.do('hide', 2600, { facing: towards(s.at, from) }).do('peek', 1500, { facing: towards(s.at, from) }).do('idle', 1800, { facing: 0 });
  d.act(c, s, true); const i = d.w.creatures.findIndex(o => o.id === c.id); d.w.creatures[i] = { ...d.w.creatures[i], braveUntil: d.now + 28000 }; d.tell(d.now + 700, [c], text); return true;
}

function decide(d: Draft, c: CreatureEntity) {
  const r = seeded(`${c.id}:${c.scenes}:${Math.round(endOf(c.script))}`), q = r(), { fear, temper } = c.quirk;
  if (c.scenes === 1) { // first thing after hatching: prove the sentence, even if that means waiting a moment for someone to be free
    if (habit(d, c, r)) return;
    if (d.now - c.hatchesAt < 14000) { d.act(c, new Writer(placeOf(c, d.now), d.now).do('look', 900), false, false); return; }
  }
  if (c.scenes === 2 && greet(d, c, r)) return; // then meet somebody
  if (fear === 'alone' && !d.others(c).some(o => gap(placeOf(o, d.now), placeOf(c, d.now)) < 3) && greet(d, c, r)) return;
  if (d.night && fear === 'dark' && r() < 0.8) { const [x, z] = LANTERNS[Math.floor(r() * LANTERNS.length)], way = d.spotFor(c, { x, z }, 0.6, 1, r); if (way) { d.act(c, new Writer(placeOf(c, d.now), d.now).go(way, 'run', 'sweat').do('hide', 6000, { facing: 0 }).do('peek', 3000, { facing: 0.3 }), false); return; } }
  if (d.night ? r() < 0.6 : temper === 'sleepy' && r() < 0.25) { nap(d, c, r, false); return; }
  if (q < 0.42 && habit(d, c, r)) return;
  if (q < 0.6 && enjoy(d, c, r)) return;
  if (q < 0.7 && greet(d, c, r)) return;
  wander(d, c, r);
}

/** Advance the island to `now`. Returns the same object when nothing needed deciding. */
export function step(world: World, now: number, night: boolean): World {
  const d = new Draft(world, now, night);
  for (const { id } of world.creatures) {
    const c = d.w.creatures.find(o => o.id === id)!; if (!isHatched(c, now)) continue;
    if (now >= c.busyUntil && c.scenes > 2 && now >= (c.braveUntil ?? 0) && fright(d, c, seeded(`${id}:fear:${c.scenes}`))) continue;
    if (now >= endOf(c.script)) decide(d, c);
  }
  const gifts = d.w.gifts.filter(g => now < g.openedAt + 1500), snacks = d.w.snacks.filter(s => now < (s.eatenAt ?? s.droppedAt + 30000));
  if (gifts.length !== d.w.gifts.length || snacks.length !== d.w.snacks.length) d.changed = true;
  return d.changed ? { ...d.w, gifts, snacks, events: d.w.events.slice(-80) } : world;
}

/** Everyone nearby races for it. First one there eats, the rest are gracious about it, or not. */
export function toss(world: World, at: Spot, now: number, night: boolean): World {
  if (!isWalkable(at.x, at.z, 0.4) || world.snacks.length > 3) return world;
  const d = new Draft(world, now, night), id = `snack-${now}`, r = seeded(id);
  const runners = d.w.creatures.filter(c => free(c, now) && (c.quirk.love === 'snacks' || gap(placeOf(c, now), at) < 4.2)).flatMap(c => { const way = route(placeOf(c, now), at, r); return way ? [{ c, way, pace: (c.quirk.love === 'snacks' ? 0 : 500) + r(0, 500) }] : []; });
  const timed = runners.map(o => { const s = new Writer(placeOf(o.c, now), now).do('startle', 550 + o.pace, { facing: towards(placeOf(o.c, now), at) }).go(o.way, 'run'); return { ...o, eta: s.t }; }).sort((a, b) => a.eta - b.eta).slice(0, 4);
  timed.forEach((o, i) => {
    const here = placeOf(o.c, now), s = new Writer(here, now).do('startle', 550 + o.pace, { facing: towards(here, at), emote: o.c.quirk.love === 'snacks' ? 'heart' : undefined }), before = o.way.length > 1 ? o.way[0] : here, back = towards(at, before), short = 0.42 + i * 0.5;
    const stop = { x: at.x + Math.sin(back + (i % 2 ? 0.8 : -0.8) * Math.min(1, i)) * short, z: at.z + Math.cos(back + (i % 2 ? 0.8 : -0.8) * Math.min(1, i)) * short };
    if (gap(here, at) > short) s.go([...o.way.slice(0, -1), isWalkable(stop.x, stop.z) ? stop : at], 'run'); const f = towards(s.at, at);
    if (!i) s.do('eat', 1500, { facing: f }).do('celebrate', 1700, { facing: f, emote: 'heart' }); else if (o.c.quirk.temper === 'grumpy' || i > 1) s.do('sulk', 2400, { facing: f + 2, emote: 'sulk' }); else s.do('idle', 1800, { facing: f });
    d.act(o.c, s, true); if (!i) { d.w.snacks.push({ id, ...at, droppedAt: now, eatenAt: s.t - 2200 }); d.tell(s.t - 1700, [o.c], timed[1] ? `${o.c.name} beat ${timed[1].c.name} to a snack.` : `${o.c.name} found a snack.`); }
  });
  if (!timed.length) d.w.snacks.push({ id, ...at, droppedAt: now, eatenAt: null });
  d.changed = true; return d.w;
}

/** Lay an egg on a free spot near the front, where everybody can see it. */
export function lay(world: World, c: Omit<CreatureEntity, 'script' | 'laidAt' | 'hatchesAt' | 'scenes' | 'busyUntil'>, now: number): World {
  const r = seeded(c.id); let at: Spot = { x: 0.3, z: 4.3 };
  for (let i = 0; i < 60; i++) { const p = { x: r(-1.2, 2.2), z: r(3, 5.8) }; if (isWalkable(p.x, p.z) && world.creatures.every(o => gap(o.script.at(-1)!.to, p) > 1.5) && world.plants.every(o => gap(o, p) > 0.8)) { at = p; break; } }
  const hatchesAt = now + EGG_MS, script = new Writer(at, hatchesAt).do('look', LOOK_MS, {}).beats;
  const event: IslandEvent = { id: `${c.id}-hatched`, at: hatchesAt, who: [c.id], text: `${c.name} hatched.` };
  return { ...world, creatures: [...world.creatures, { ...c, laidAt: now, hatchesAt, script, scenes: 1, busyUntil: hatchesAt + LOOK_MS }], events: [...world.events, event] };
}
