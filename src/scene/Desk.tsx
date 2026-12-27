import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { BufferGeometry, Group } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE as C } from '../../shared/appearance';
import type { CreatureEntity, Spot } from '../../shared/entities';
import { beatAt } from '../../shared/motion';
import { DESK, heightAt } from '../../shared/terrain';
import { Kit } from './kit';
import { materials } from './materials';

const { sin, PI } = Math, TOP = 0.44;

let made: BufferGeometry[] | undefined;
function parts() {
  if (made) return made;
  const k = new Kit().add(new RoundedBoxGeometry(1.5, 0.13, 0.66, 5, 0.06), C.wood, [0, TOP - 0.065, 0]);
  for (const x of [-0.6, 0.6]) for (const z of [-0.2, 0.2]) k.capsule('#b06f42', 0.055, 0.24, [x, 0.19, z]);
  k.within([-0.05, TOP + 0.02, -0.08], [0.02, 0.06, 0], 1, () => { for (const s of [-1, 1]) k.add(new RoundedBoxGeometry(0.3, 0.035, 0.38, 3, 0.015), C.white, [s * 0.15, 0.015, 0], [0, 0, s * 0.07]); k.add(new RoundedBoxGeometry(0.66, 0.03, 0.44, 3, 0.012), C.coral, [0, -0.012, 0]); for (let i = 0; i < 4; i++) k.capsule('#b9aee0', 0.007, 0.16, [-0.15, 0.047, -0.1 + i * 0.07], [0, 0, PI / 2 - 0.07]); });
  k.spin(C.sky, [[0, 0], [0.085, 0.01], [0.1, 0.06], [0.1, 0.19], [0.085, 0.2], [0.075, 0.17], [0, 0.16]], [0.52, TOP, 0.1]).ring(C.sky, 0.055, 0.018, [0.63, TOP + 0.1, 0.1]).ball('#7a4a35', [0.52, TOP + 0.168, 0.1], [0.075, 0.012, 0.075]);
  k.spin(C.butter, [[0, 0], [0.13, 0.01], [0.14, 0.04], [0, 0.06]], [-0.58, TOP, 0]).tube(C.butter, [[-0.58, TOP, 0], [-0.62, TOP + 0.28, 0], [-0.5, TOP + 0.46, 0]], 0.022);
  const l = new Kit().spin('#ffe08a', [[0, 0.17], [0.07, 0.15], [0.17, 0.02], [0.16, -0.01], [0, 0.02]], [-0.45, TOP + 0.38, 0], [0, 0, 0.35]);
  const p = new Kit().capsule(C.butter, 0.022, 0.24, [0, 0.17, 0]).ball(C.pink, [0, 0.32, 0], 0.028).spin(C.cream, [[0, 0], [0.012, 0.02], [0.022, 0.05], [0, 0.055]]);
  return (made = [k.build(), l.build(), p.build()]);
}

/** Your companion's desk. The pencil only moves while somebody is working. */
export function Desk({ worker, at = DESK, scale = 1 }: { worker: CreatureEntity | null; at?: Spot; scale?: number }) {
  const [solid, shade, pencil] = parts();
  const ref = useRef<Group>(null);
  useFrame(() => {
    const now = Date.now(), b = worker && beatAt(worker.script, now), s = b ? (now - b.arrivesAt) / 1000 : 0, on = b?.act === 'work' && s > 0.4 && s % 24 > 3.2, t = now / 1000 % 1000, g = ref.current!;
    if (!on) { g.position.set(0.3, TOP + 0.025, 0.02); g.rotation.set(PI / 2, 0, 0.5); return; }
    const line = (t * 0.3) % 1, row = Math.floor(t * 0.3) % 4; g.position.set(0.02 + line * 0.2, TOP + 0.055 + Math.abs(sin(t * 15)) * 0.012, -0.16 + row * 0.07); g.rotation.set(-0.35, 0, -0.45 + sin(t * 15) * 0.12);
  });
  return <group position={[at.x, heightAt(at.x, at.z), at.z]} scale={scale}><mesh geometry={solid} material={materials.hard} castShadow receiveShadow /><mesh geometry={shade} material={materials.lamp} castShadow /><group ref={ref}><mesh geometry={pencil} material={materials.hard} castShadow /></group></group>;
}
