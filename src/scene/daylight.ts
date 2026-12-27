import { Color, Vector3 } from 'three';

/** One island day lasts 24 real minutes and is computed from the clock, so every visitor shares it. */
export const DAY_MS = 24 * 60_000;
const fixed = new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('time');
const NAMED: Record<string, number> = { night: 0, dawn: 0.24, day: 0.5, golden: 0.77 };
/** 0 = midnight, 0.5 = noon. `?time=night|dawn|day|golden` pins it for screenshots. */
export const timeOfDay = (now: number) => (fixed && fixed in NAMED ? NAMED[fixed] : (now / DAY_MS) % 1);

interface Look { top: Color; mid: Color; sun: Color; sunPower: number; sunAt: Vector3; sky: Color; ground: Color; fill: number; env: number; rim: Color; rimPower: number; shallow: Color; deep: Color; cloud: Color; night: number }
const look = (top: string, mid: string, sun: string, sunPower: number, at: [number, number, number], sky: string, ground: string, fill: number, env: number, rim: string, rimPower: number, shallow: string, deep: string, cloud: string, night: number): Look =>
  ({ top: new Color(top), mid: new Color(mid), sun: new Color(sun), sunPower, sunAt: new Vector3(...at), sky: new Color(sky), ground: new Color(ground), fill, env, rim: new Color(rim), rimPower, shallow: new Color(shallow), deep: new Color(deep), cloud: new Color(cloud), night });

const DAY = look('#3fb2f2', '#c4f0fa', '#fff0d2', 3.4, [-7, 13, 8], '#d5f1ff', '#ffd9a8', 0.65, 0.5, '#e4f4ff', 0.3, '#6ff0df', '#18a9dc', '#ffffff', 0);
const GOLDEN = look('#c98cf0', '#ffc4b8', '#ffd09a', 3.6, [-12, 7, 6], '#ffd9ea', '#ffb79c', 0.65, 0.46, '#ffc48a', 0.5, '#9ff2f0', '#6a92f5', '#fff0ee', 0.25);
const NIGHT = look('#14134a', '#5b4fb5', '#a9bcff', 1.35, [6, 12, 7], '#7d89ff', '#4a2f8a', 0.85, 0.24, '#8f9dff', 0.75, '#3b8fd0', '#1f2f8c', '#9a95e6', 1);
const KEYS: [number, Look][] = [[0, NIGHT], [0.19, NIGHT], [0.26, GOLDEN], [0.35, DAY], [0.66, DAY], [0.76, GOLDEN], [0.8, GOLDEN], [0.88, NIGHT], [1, NIGHT]];

export const current: Look = look('#000', '#000', '#000', 0, [0, 1, 0], '#000', '#000', 0, 0, '#000', 0, '#000', '#000', '#000', 0);

export function updateDaylight(now: number): Look {
  const t = timeOfDay(now), i = Math.max(1, KEYS.findIndex(([k]) => k >= t)), [a, A] = KEYS[i - 1], [b, B] = KEYS[i];
  let u = Math.min(1, Math.max(0, (t - a) / (b - a))); u = u * u * (3 - 2 * u);
  for (const k of ['top', 'mid', 'sun', 'sky', 'ground', 'rim', 'shallow', 'deep', 'cloud'] as const) current[k].lerpColors(A[k], B[k], u);
  for (const k of ['sunPower', 'fill', 'env', 'rimPower', 'night'] as const) current[k] = A[k] + (B[k] - A[k]) * u;
  current.sunAt.lerpVectors(A.sunAt, B.sunAt, u);
  return current;
}
