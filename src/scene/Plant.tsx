import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { BufferGeometry, Group } from 'three';
import { PALETTE as C, type PlantLook } from '../../shared/appearance';
import { seeded } from '../../shared/random';
import type { PlantEntity } from '../../shared/entities';
import { heightAt } from '../../shared/terrain';
import { Kit } from './kit';
import { materials } from './materials';

const { sin, cos, PI } = Math;

interface Model { solid: BufferGeometry; glow?: BufferGeometry }
const VARIANTS = 3, cache = new Map<string, Model>();

function build(look: PlantLook, variant: number): Model {
  const k = new Kit(), r = seeded(look.type + variant), leaf = (side: number, y: number, s = 1) => k.ball(C.leaf, [side * 0.17 * s, y, 0], [0.17 * s, 0.045, 0.09 * s], [0, 0, side * 0.5]);
  switch (look.type) {
    case 'flower': {
      const n = 5 + variant;
      k.capsule(C.leaf, 0.05, 0.55, [0, 0.3, 0]); leaf(1, 0.2); leaf(-1, 0.24);
      k.within([0, 0.68, 0], [0.75, 0, 0], 1, () => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; k.ball(look.color, [cos(a) * 0.2, 0, sin(a) * 0.2], [0.155, 0.07, 0.12], [0, -a, 0.18]); } k.ball(look.accent, [0, 0.05, 0], [0.13, 0.09, 0.13]); });
      return { solid: k.build() };
    }
    case 'tulip':
      k.capsule(C.leaf, 0.045, 0.5, [0, 0.27, 0]);
      for (const d of [-1, 1]) k.ball(C.leaf, [d * 0.12, 0.25, 0], [0.06, 0.24, 0.09], [0, 0, -d * 0.4]);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI + variant; k.ball(look.color, [cos(a) * 0.075, 0.7, sin(a) * 0.075], [0.1, 0.19, 0.1], [sin(a) * 0.15, 0, -cos(a) * 0.15]); }
      return { solid: k.build() };
    case 'mushroom': {
      const g = new Kit();
      k.spin(C.cream, [[0, 0], [0.24, 0.02], [0.27, 0.14], [0.19, 0.4], [0.2, 0.72], [0, 0.74]]);
      g.spin(look.color, [[0, 0.62], [0.3, 0.55], [0.56, 0.3], [0.62, 0.06], [0.5, -0.02], [0.25, 0.04], [0, 0.06]], [0, 0.62, 0]);
      for (const [a, t, q] of [[0, 1.2, 0.1], [1.3, 0.7, 0.12], [2.7, 0.85, 0.09], [4, 0.6, 0.12], [5.3, 0.8, 0.1]]) g.within([0, 0.62, 0], [0, -a - variant, 0], 1, () => { g.ball(look.accent, [cos(t) * 0.585, sin(t) * 0.53 + 0.045, 0], [q, q * 0.4, q], [0, 0, t - PI / 2]); });
      return { solid: k.build(), glow: g.build() };
    }
    case 'tree': {
      k.spin(C.wood, [[0, 0], [0.3, 0], [0.2, 0.22], [0.16, 0.6], [0.2, 1.1], [0, 1.12]]);
      for (const [a, b, c, q] of [[0, 1.75, 0, 0.78], [0.55, 1.45, 0.2, 0.52], [-0.55, 1.5, 0.1, 0.55], [0.05, 1.4, 0.5, 0.5], [0, 1.45, -0.5, 0.52], [0.25, 2.25, -0.05, 0.5]]) k.ball(look.color, [a, b, c], [q, q * 0.92, q]);
      if (look.accent !== look.color) for (const [a, b, c] of [[0.45, 1.95, 0.55], [-0.5, 1.7, 0.55], [0.1, 1.45, 0.98], [-0.35, 2.2, 0.35], [0.95, 1.5, 0.3], [-0.95, 1.6, -0.1]]) k.ball(look.accent, [a, b, c], 0.12);
      return { solid: k.build() };
    }
    case 'bush':
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + variant; k.ball(look.color, [cos(a) * 0.3, 0.26, sin(a) * 0.3], [0.3, 0.28, 0.3]); }
      k.ball(look.color, [0, 0.44, 0], [0.38, 0.34, 0.38]);
      for (let i = 0; i < 9; i++) { const a = r(0, 2 * PI), t = r(0.25, 1.2); k.ball(look.accent, [cos(a) * cos(t) * 0.55, 0.28 + sin(t) * 0.46, sin(a) * cos(t) * 0.55], 0.065); }
      return { solid: k.build() };
    case 'vine': {
      const pt = (t: number): [number, number, number] => [cos(t * 5 + variant) * 0.24 * (1 - t * 0.35), t * 1.35, sin(t * 5 + variant) * 0.24 * (1 - t * 0.35)];
      k.capsule(C.wood, 0.045, 1.3, [0, 0.66, 0]).tube(C.leaf, Array.from({ length: 12 }, (_, i) => pt(i / 11)), 0.055, 0.035);
      for (let i = 1; i < 9; i++) { const [x, y, z] = pt(i / 9), a = Math.atan2(z, x); k.ball(i % 3 ? C.leafLight : look.color, [x * 1.5, y, z * 1.5], i % 3 ? [0.15, 0.045, 0.1] : [0.1, 0.1, 0.1], [0, -a, 0.4]); }
      return { solid: k.build() };
    }
  }
}

export function plantModel(look: PlantLook, variant: number): Model {
  const key = [look.type, look.color, look.accent, variant].join();
  let m = cache.get(key); if (!m) cache.set(key, (m = build(look, variant)));
  return m;
}

export function Plant({ plant, delay }: { plant: PlantEntity; delay: number }) {
  const r = seeded(plant.id), variant = Math.floor(r() * VARIANTS), turn = plant.look.type === 'flower' ? r(-0.5, 0.5) : r(0, 6), m = useMemo(() => plantModel(plant.look, variant), [plant.look, variant]);
  const ref = useRef<Group>(null), age = useRef(-delay);
  useFrame((_, dt) => { // grow in with a little overshoot, then leave it alone
    if (age.current >= 1) return;
    age.current = Math.min(1, age.current + Math.min(dt, 0.05) * 1.1); const x = Math.max(0, age.current);
    ref.current!.scale.setScalar(Math.max(0.0001, plant.size * (x >= 1 ? 1 : 1 - Math.pow(2, -9 * x) * cos(x * 15))));
  });
  return (
    <group ref={ref} position={[plant.x, heightAt(plant.x, plant.z), plant.z]} rotation-y={turn} scale={0.0001}>
      <mesh geometry={m.solid} material={materials.plant} castShadow receiveShadow />
      {m.glow && <mesh geometry={m.glow} material={materials.glowPlant} castShadow receiveShadow />}
    </group>
  );
}
