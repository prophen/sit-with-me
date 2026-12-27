import { EARS, HATS, HORNS, PALETTE as C, TAILS, type CreatureLook } from './appearance';
import type { CreatureEntity } from './entities';
import { seeded } from './random';
import { GUEST_DESKS } from './terrain';

const COATS = [C.coral, C.pink, C.sky, C.mint, C.butter, C.lavender, '#8fd6a0', '#ff9f7a', '#9db8ff', '#f2b5e8'], BODIES = ['round', 'tall', 'winged', 'round', 'floating'] as const;
/** The same visitor always looks the same, and nobody has to describe themselves. */
export function guestLook(face: string): CreatureLook {
  const r = seeded(`guest:${face}`), one = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)], body = one(COATS), rest = COATS.filter(c => c !== body);
  return { body: one(BODIES), ears: one(EARS), horns: one(HORNS), tail: one(TAILS), wings: 'none', back: 'none', pattern: one(['plain', 'spots', 'stripes']), hat: one(HATS), held: 'none', colors: { body, belly: C.cream, accent: one(rest), wing: one(rest) } };
}
export const GUEST_SCALE = 0.8;
/** Somebody else's session, as a creature at a desk. `wavedAt` makes it look up, pleased. */
export function guest(id: string, face: string, spot: number, since: number, wavedAt = 0): CreatureEntity {
  const d = GUEST_DESKS[spot], at = { x: d.x, z: d.z - 0.66 }, still = { gait: 'walk', from: at, to: at, facing: 0 } as const;
  const work = (t: number) => ({ ...still, act: 'work' as const, startedAt: t, arrivesAt: t, endsAt: Infinity });
  return { id: `guest-${id}`, kind: 'creature', name: 'Someone', look: guestLook(face), size: 0.55, quirk: { love: 'friends', fear: 'alone', habit: 'naps', temper: 'calm', line: '' }, laidAt: 0, hatchesAt: 0, scenes: 0, busyUntil: Infinity, seat: { ...at, scale: GUEST_SCALE },
    script: wavedAt ? [{ ...still, act: 'celebrate', emote: 'heart', startedAt: wavedAt, arrivesAt: wavedAt, endsAt: wavedAt + 2400 }, work(wavedAt + 2400)] : [work(since)] };
}
