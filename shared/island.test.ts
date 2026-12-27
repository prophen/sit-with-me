import { describe, expect, it } from 'vitest';
import { wateringStance, POUR } from '../src/life/stance';
import { sculpt } from '../src/sculpt/sculpt';
import { BODIES, creatureLook, EARS, HORNS, TAILS } from './appearance';
import { poseAt, walk } from './motion';
import { LOAF, STARTER_CREATURES, STARTER_PLANTS } from './starters';
import { grassRadius, HILL, isPathClear, isWalkable, POND } from './terrain';

describe('terrain', () => {
  it('keeps creatures out of the pond, the hill and the sea', () => {
    expect(isWalkable(POND.x, POND.z)).toBe(false); expect(isWalkable(HILL.x, HILL.z)).toBe(false); expect(isWalkable(0, 9)).toBe(false); expect(isWalkable(-1.5, 4)).toBe(true);
    expect(isPathClear(1, 1.7, 6, 1.7)).toBe(false);
  });
  it('starts every creature on walkable ground and every plant on grass', () => {
    for (const c of STARTER_CREATURES) expect(isWalkable(c.activity.to.x, c.activity.to.z), c.name).toBe(true);
    for (const p of STARTER_PLANTS) expect(Math.hypot(p.x, p.z), p.id).toBeLessThan(grassRadius(Math.atan2(p.z, p.x)));
  });
});

describe('motion', () => {
  const a = walk('wander', { x: 0, z: 0 }, { x: 2, z: 0 }, 1000, 5000);
  it('moves smoothly from start to finish and faces the way it walks', () => {
    expect(poseAt(a, 0)).toMatchObject({ x: 0, moving: false }); expect(poseAt(a, a.arrivesAt + 1)).toMatchObject({ x: 2, moving: false, done: false }); expect(poseAt(a, a.endsAt).done).toBe(true);
    let last = 0; for (let i = 1; i <= 50; i++) { const p = poseAt(a, 1000 + ((a.arrivesAt - 1000) * i) / 50); expect(p.x).toBeGreaterThanOrEqual(last); expect(p.x - last).toBeLessThan(0.06); last = p.x; }
    expect(poseAt(a, 1500).heading).toBeCloseTo(Math.PI / 2);
  });
  it('puts the watering can over the flower', () => {
    const f = { x: 1, z: 2 }, t = 0.7, size = 0.8, p = wateringStance(f, size, t), x = POUR.x * size, z = POUR.z * size;
    expect(p.x + x * Math.cos(t) + z * Math.sin(t)).toBeCloseTo(f.x); expect(p.z - x * Math.sin(t) + z * Math.cos(t)).toBeCloseTo(f.z);
  });
});

describe('sculpting', () => {
  it('makes Loaf one closed skin', () => {
    const s = sculpt(creatureLook.parse(LOAF), 0.06), n = s.position.length / 3, parent = Array.from({ length: n }, (_, i) => i), find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]))), edges = new Map<string, number>();
    for (let i = 0; i < s.index.length; i += 3) for (let k = 0; k < 3; k++) { const a = s.index[i + k], b = s.index[i + ((k + 1) % 3)]; parent[find(a)] = find(b); const e = a < b ? `${a},${b}` : `${b},${a}`; edges.set(e, (edges.get(e) ?? 0) + 1); }
    expect(new Set(Array.from({ length: n }, (_, i) => find(i))).size).toBe(1);
    expect([...edges.values()].every(c => c % 2 === 0)).toBe(true);
    expect(s.position.every(Number.isFinite)).toBe(true); expect(s.can).not.toBeNull();
  });
  it('fits every body with every kind of ears, horns and tail', () => {
    for (const body of BODIES) for (let i = 0; i < EARS.length; i++) {
      const s = sculpt({ ...LOAF, body, ears: EARS[i], horns: HORNS[i % HORNS.length], tail: TAILS[i % TAILS.length] }, 0.12);
      expect(s.index.length, body).toBeGreaterThan(300); for (const e of s.eyes) expect(e.normal[2], `${body} eyes face forward`).toBeGreaterThan(0.3);
    }
  });
});
