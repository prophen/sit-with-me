import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group } from 'three';
import { PALETTE as C } from '../../shared/appearance';
import type { CreatureEntity, Emote, Gift, Snack } from '../../shared/entities';
import { heightAt } from '../../shared/terrain';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit, puff } from './kit';
import { materials } from './materials';

const { sin, cos, PI, max, min } = Math;
const pop = (x: number) => (x <= 0 ? 0.0001 : x >= 1 ? 1 : 1 - Math.pow(2, -9 * x) * cos(x * 15));

const heart = puff(s => { s.moveTo(0, -0.17); s.bezierCurveTo(-0.3, 0.02, -0.2, 0.24, 0, 0.1); s.bezierCurveTo(0.2, 0.24, 0.3, 0.02, 0, -0.17); }, 0.04, 0.045);
/** Feelings are little toys too, not flat icons. */
export const EMOTES = {
  heart: new Kit().add(heart, C.coral, [0, 0, 0], [0, 0, 0], 1.1).build(),
  startle: new Kit().add(puff(s => { s.moveTo(-0.045, -0.02); s.lineTo(-0.08, 0.28); s.lineTo(0.08, 0.28); s.lineTo(0.045, -0.02); }, 0.05, 0.04), C.butter).ball(C.butter, [0, -0.16, 0.03], 0.075).build(),
  sweat: new Kit().spin('#6fd0f7', [[0, -0.12], [0.08, -0.08], [0.095, 0], [0.05, 0.1], [0, 0.2]], [0.3, -0.12, 0]).spin('#6fd0f7', [[0, -0.08], [0.055, -0.05], [0.06, 0], [0.03, 0.07], [0, 0.13]], [0.45, -0.26, 0]).build(),
  sulk: new Kit().ball(C.plum, [-0.2, 0, 0], 0.07).ball(C.plum, [0, 0, 0], 0.07).ball(C.plum, [0.2, 0, 0], 0.07).build(),
  music: new Kit().ball(C.lavender, [-0.1, -0.1, 0], [0.095, 0.075, 0.06], [0, 0, 0.3]).capsule(C.lavender, 0.026, 0.3, [-0.02, 0.06, 0]).tube(C.lavender, [[-0.02, 0.21, 0], [0.07, 0.17, 0], [0.12, 0.06, 0]], 0.04, 0.02).build(),
  sleep: (() => { const k = new Kit(); for (const [x, y, q] of [[-0.12, -0.1, 0.09], [0.12, 0.1, 0.13]]) k.tube(C.cream, [[x - q, y + q, 0], [x, y + q, 0], [x + q, y + q, 0]], 0.026).tube(C.cream, [[x + q, y + q, 0], [x, y, 0], [x - q, y - q, 0]], 0.026).tube(C.cream, [[x - q, y - q, 0], [x, y - q, 0], [x + q, y - q, 0]], 0.026); return k.build(); })(),
} satisfies Record<Emote, unknown>;

const COLORS = [C.cream, C.coral, C.lavender, C.sky, C.butter, C.mint];
const bits = COLORS.map(c => new Kit().ball(c, [0, 0, 0], [0.085, 0.028, 0.065]).build());
function Confetti({ from, height = 0.5, power = 1 }: { from: number; height?: number; power?: number }) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    const u = (Date.now() - from) / 1000; ref.current!.visible = u > 0 && u < 1.5; if (!ref.current!.visible) return;
    ref.current!.children.forEach((o, i) => { const a = i * 2.4, v = (0.7 + (i % 4) * 0.35) * power; o.position.set(cos(a) * v * u, max(0.02, height + (2.6 + (i % 3) * 0.6) * power * u - 3.6 * u * u), sin(a) * v * u); o.rotation.set(u * 9 + i, u * 7, i); o.scale.setScalar(min(1, (1.5 - u) * 2)); });
  });
  return <group ref={ref} visible={false}>{Array.from({ length: 24 }, (_, i) => <mesh key={i} geometry={bits[i % bits.length]} material={materials.hard} />)}</group>;
}

const EGG: [number, number][] = [[0, 0], [0.27, 0.06], [0.4, 0.32], [0.33, 0.68], [0.15, 0.9], [0, 0.94]];
/** Falls out of the sky, bounces, wobbles harder and harder, pops. Wears its creature's colors as a hint. */
export function Egg({ creature }: { creature: CreatureEntity }) {
  const { body, accent, wing, belly } = creature.look.colors, at = creature.script[0].from;
  const geo = useMemo(() => {
    const k = new Kit().spin(belly, EGG);
    for (const [a, y, r, c] of [[0.3, 0.45, 0.11, body], [1.2, 0.68, 0.08, wing], [-0.6, 0.26, 0.09, wing], [-0.45, 0.68, 0.08, accent], [1.6, 0.32, 0.11, body], [2.7, 0.5, 0.11, wing], [3.7, 0.35, 0.1, body], [4.7, 0.6, 0.09, accent]] as const) { const q = 0.4 * sin(min(1, (0.97 - y) * 1.75) * (PI / 2)) * 0.985; k.within([sin(a) * q, y, cos(a) * q], [0, a, 0], 1, () => { k.ball(c, [0, 0, 0], [r, r * 1.1, 0.028], [-(y - 0.35) * 0.9, 0, 0]); }); }
    return k.build();
  }, [accent, belly, body, wing]);
  const ref = useRef<Group>(null), scale = 0.75 + creature.size * 0.5;
  useFrame(() => {
    const now = Date.now(), t = (now - creature.laidAt) / 1000, left = (creature.hatchesAt - now) / 1000, g = ref.current!; g.visible = left > 0; if (!g.visible) return;
    const fall = 0.55; let y = 0, sq = 0;
    if (t < fall) { y = 7 * (1 - (t / fall) ** 2); sq = 0.12; } else { const b = t - fall; if (b < 0.45) { y = 5 * b * (0.45 - b); sq = -0.2 * (1 - b / 0.45) * cos(b * 14); } else sq = -0.1 * Math.exp(-(b - 0.45) * 8) * cos(b * 22); }
    const nerves = t < 1.2 ? 0 : 0.03 + 0.2 * (1 - left / (EGG_SPAN - 1.2)) ** 2, burst = (t * 1.7) % 1 < 0.55 || left < 1.4 ? 1 : 0.15;
    g.position.y = y + (left < 1.4 ? Math.abs(sin(t * 15)) * 0.09 * (1.4 - left) : 0); g.rotation.z = sin(t * (14 + 14 * (1 - left / EGG_SPAN))) * nerves * burst; g.rotation.x = cos(t * 11) * nerves * 0.4 * burst;
    if (left < 0.22) sq = 0.3 * (0.22 - left) / 0.22; g.scale.set(scale * (1 - sq * 0.6), scale * (1 + sq), scale * (1 - sq * 0.6));
  });
  return <group position={[at.x, heightAt(at.x, at.z), at.z]}><group ref={ref}><mesh geometry={geo} material={materials.hard} castShadow receiveShadow /></group><Confetti from={creature.hatchesAt} /></group>;
}
const EGG_SPAN = 5.2;

export function GiftBox({ gift }: { gift: Gift }) {
  const [box, lid] = useMemo(() => {
    const b = new Kit().add(new RoundedBoxGeometry(0.32, 0.25, 0.32, 4, 0.05), gift.color, [0, 0.125, 0]).add(new RoundedBoxGeometry(0.075, 0.255, 0.33, 3, 0.02), C.butter, [0, 0.126, 0]).add(new RoundedBoxGeometry(0.33, 0.255, 0.075, 3, 0.02), C.butter, [0, 0.126, 0]);
    const l = new Kit().add(new RoundedBoxGeometry(0.37, 0.09, 0.37, 3, 0.035), gift.color).add(new RoundedBoxGeometry(0.08, 0.1, 0.38, 3, 0.02), C.butter).add(new RoundedBoxGeometry(0.38, 0.1, 0.08, 3, 0.02), C.butter);
    for (const s of [-1, 1]) l.ball(C.butter, [s * 0.08, 0.1, 0], [0.085, 0.055, 0.045], [0, 0, s * 0.5]); return [b.build(), l.build()];
  }, [gift.color]);
  const all = useRef<Group>(null), top = useRef<Group>(null);
  useFrame(() => { const now = Date.now(), t = (now - gift.droppedAt) / 1000, o = (now - gift.openedAt) / 1000, g = all.current!; g.visible = t > 0; g.scale.setScalar(max(0.0001, pop(t / 0.6) * (o > 1 ? max(0, 1 - (o - 1) * 2.5) : 1))); g.rotation.z = o > -0.8 && o < 0 ? sin(o * 45) * 0.12 : 0; const u = max(0, o); top.current!.position.set(-u * 0.5, 0.27 + 2.4 * u - 3.4 * u * u, -u * 0.3); top.current!.rotation.set(u * 4, 0, u * 6); });
  return <group position={[gift.x, heightAt(gift.x, gift.z), gift.z]} rotation-y={0.4}><group ref={all} visible={false}><mesh geometry={box} material={materials.hard} castShadow /><group ref={top}><mesh geometry={lid} material={materials.hard} castShadow /></group></group><Confetti from={gift.openedAt} height={0.3} power={0.6} /></group>;
}

const berry = new Kit().ball(C.coral, [0, 0.13, 0], 0.135).ball(C.sprout, [0.05, 0.27, 0], [0.09, 0.025, 0.05], [0, 0.4, 0.3]).ball(C.sprout, [-0.05, 0.27, 0], [0.09, 0.025, 0.05], [0, -0.4, -0.3]).build();
export function SnackBerry({ snack }: { snack: Snack }) {
  const ref = useRef<Group>(null);
  useFrame(() => { const now = Date.now(), t = (now - snack.droppedAt) / 1000, gone = snack.eatenAt ? (snack.eatenAt - now) / 1000 : 1; ref.current!.position.y = heightAt(snack.x, snack.z) + (t < 0.45 ? 4 * (1 - (t / 0.45) ** 2) : max(0, sin((t - 0.45) * 9)) * 0.35 * Math.exp(-(t - 0.45) * 4)); ref.current!.scale.setScalar(max(0.0001, min(1, gone * 1.6))); });
  return <group ref={ref} position={[snack.x, 9, snack.z]}><mesh geometry={berry} material={materials.hard} castShadow /></group>;
}
