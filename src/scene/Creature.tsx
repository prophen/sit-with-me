import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, Color, Quaternion, SphereGeometry, Vector3, type Group, type Mesh } from 'three';
import { PALETTE as C, type CreatureLook } from '../../shared/appearance';
import type { CreatureEntity, Emote } from '../../shared/entities';
import { beatAt, poseAt } from '../../shared/motion';
import { hash } from '../../shared/random';
import { heightAt, SEAT } from '../../shared/terrain';
import type { Sculpture } from '../sculpt/sculpt';
import { useSculpture } from '../sculpt/useSculpture';
import { EMOTES } from './Extras';
import { Kit } from './kit';
import { creatureSkin, materials } from './materials';

const { sin, cos, PI, max, min, exp, abs } = Math;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function skinGeometry(s: Sculpture, look: CreatureLook) {
  const n = s.position.length / 3, col = new Float32Array(n * 3), c = new Color(), body = new Color(look.colors.body);
  const layers: [number, Color, number][] = [[5, new Color(look.colors.accent), 0.85], [0, new Color(look.colors.belly), 1], [1, new Color(look.colors.accent), 1], [2, new Color(look.colors.wing), 1], [3, new Color(C.blush), 1], [4, new Color(C.sprout), 1]];
  for (let v = 0; v < n; v++) { c.copy(body); for (const [ch, paint, a] of layers) { const w = s.paint[v * 6 + ch]; if (w > 0) c.lerp(paint, min(1, w) * a); } c.toArray(col, v * 3); }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(s.position, 3)); g.setAttribute('normal', new BufferAttribute(s.normal, 3)); g.setAttribute('rig', new BufferAttribute(s.rig, 2)); g.setAttribute('color', new BufferAttribute(col, 3)); g.setIndex(new BufferAttribute(s.index, 1));
  g.computeBoundingSphere();
  return g;
}
function eyeGeometry(size: number) {
  const k = new Kit().ball(C.ink, [0, 0, 0], [size * 0.82, size * 1.06, size * 0.36]);
  for (const [x, y, q] of [[-0.26, 0.42, 0.27], [0.24, -0.45, 0.13]]) k.ball('#ffffff', [size * x, size * y, size * 0.3], [size * q, size * q, size * q * 0.5]);
  return k.build();
}
function sleepyEye(size: number) { return new Kit().ring(C.ink, size * 0.72, size * 0.12, [0, size * 0.25, 0], [0, 0, PI], PI).build(); }
function mouthGeometry(s: Sculpture) {
  const k = new Kit(); if (!s.mouth.length) return null;
  k.tube(C.ink, s.mouth, 0.0125); for (const p of [s.mouth[0], s.mouth.at(-1)!]) k.ball(C.ink, p, 0.0125);
  return k.build();
}
function hatGeometry(look: CreatureLook) {
  const k = new Kit(), blossom = (x: number, y: number, z: number, s: number) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI; k.ball('#ffffff', [x + cos(a) * 0.06 * s, y + sin(a) * 0.06 * s, z], [0.04 * s, 0.04 * s, 0.022 * s]); } k.ball(C.butter, [x, y, z + 0.02 * s], 0.032 * s); };
  if (look.hat === 'strawHat') { k.spin(C.straw, [[0, 0.3], [0.2, 0.28], [0.3, 0.16], [0.33, 0.03], [0.56, -0.03], [0.6, -0.07], [0.54, -0.09], [0, -0.06]]).ring(C.sky, 0.325, 0.035, [0, 0.045, 0], [PI / 2, 0, 0]); blossom(0.2, 0.08, 0.29, 1); }
  else if (look.hat === 'bow') { for (const s of [-1, 1]) k.ball(C.coral, [s * 0.14, 0.05, 0.1], [0.14, 0.1, 0.06], [0, 0, s * 0.35]); k.ball(C.coral, [0, 0.04, 0.12], 0.06); }
  else if (look.hat === 'flower') blossom(0.2, 0.0, 0.26, 2.2);
  else return null;
  return k.build();
}
const canGeometry = () => new Kit().spin(C.sky, [[0, -0.2], [0.15, -0.2], [0.2, -0.15], [0.19, 0.08], [0.165, 0.12], [0.13, 0.11], [0, 0.08]]).tube(C.sky, [[-0.15, 0.06, 0], [-0.11, 0.23, 0], [0, 0.28, 0], [0.11, 0.23, 0], [0.15, 0.06, 0]], 0.028).tube(C.sky, [[0.13, -0.1, 0], [0.3, -0.02, 0], [0.42, 0.15, 0]], 0.04).ball(C.butter, [0.44, 0.18, 0], [0.085, 0.04, 0.085], [0, 0, -0.6]).build();
const dropGeometry = new Kit().ball('#58cdf5', [0, 0, 0], [0.03, 0.042, 0.03]).build();

const Z = new Vector3(0, 0, 1);

/** For anyone too short to see over the desk. */
const CUSHION = new Kit().spin(C.coral, [[0, 0], [0.4, 0.03], [0.47, 0.5], [0.4, 0.97], [0, 1]]).ball(C.butter, [0, 1, 0], [0.05, 0.06, 0.05]).build();

const HIT = new SphereGeometry(1, 10, 8);

export const Creature = memo(function Creature({ creature, onPick }: { creature: CreatureEntity; onPick: (id: string) => void }) {
  const s = useSculpture(creature.look); // starts while the egg is still wobbling
  return s && <Sculpted creature={creature} s={s} onPick={onPick} />;
});

function Sculpted({ creature, s, onPick }: { creature: CreatureEntity; s: Sculpture; onPick: (id: string) => void }) {
  const { look } = creature, phase = (hash(creature.id) % 1000) / 160;
  const parts = useMemo(() => ({ skin: skinGeometry(s, look), eye: eyeGeometry(s.eyeSize), lid: sleepyEye(s.eyeSize), mouth: mouthGeometry(s), hat: hatGeometry(look), can: s.can ? canGeometry() : null }), [s, look]);
  const mat = useMemo(() => creatureSkin(s.pivot, s.wingRoot, s.glow), [s]);
  useEffect(() => () => { Object.values(parts).forEach(g => g?.dispose()); mat.skin.dispose(); mat.depth.dispose(); }, [parts, mat]);
  const eyes = useMemo(() => s.eyes.map(({ at, normal: n }) => ({ at: at.map((v, i) => v - n[i] * s.eyeSize * 0.1) as [number, number, number], q: new Quaternion().setFromUnitVectors(Z, new Vector3(n[0], n[1] * 0.6, n[2]).normalize()) })), [s]);

  const boost = look.body === 'floating' ? 0 : max(0, 1.3 * (creature.seat?.scale ?? 1) - s.hat[1] * creature.size), cushion = useRef<Mesh>(null);
  const place = useRef<Group>(null), root = useRef<Group>(null), bubble = useRef<Group>(null), body = useRef<Group>(null), head = useRef<Group>(null), can = useRef<Group>(null), drops = useRef<Group>(null), open = useRef<Group[]>([]), shut = useRef<Mesh[]>([]);
  const st = useRef({ born: 0, t: phase, hop: -9, step: 0, heading: creature.script[0].facing ?? 0, sleep: 0, pour: 0, tuck: 0, low: 0, work: 0, spin: 0, emote: undefined as Emote | undefined, emoteAt: 0 }).current;
  const poke = (e: ThreeEvent<MouseEvent>) => { if (e.delta > 6) return; e.stopPropagation(); st.hop = st.t; onPick(creature.id); };

  useFrame(({ camera }, delta) => {
    const now = Date.now(); place.current!.visible = now >= creature.hatchesAt; if (!place.current!.visible) return;
    const dt = min(delta, 0.05), a = beatAt(creature.script, now), p = poseAt(a, now), act = p.moving ? 'idle' : a.act, since = (now - a.arrivesAt) / 1000, ease = (k: number) => 1 - exp(-dt * k);
    st.t += dt; st.born = min(1, st.born + dt * 0.95);
    const t = still ? phase : st.t, h = st.t - st.hop, floating = look.body === 'floating', nap = act === 'nap' && h > 1.5;
    // Which way to face. "look" means look at you, whoever is watching.
    const want = act === 'look' && a.facing === undefined ? Math.atan2(camera.position.x - p.x, camera.position.z - p.z) - 0.55 : p.heading;
    if (want !== null) { const d = Math.atan2(sin(want - st.heading), cos(want - st.heading)); st.heading += d * ease(a.gait === 'run' ? 14 : p.moving ? 7 : 6); }
    st.spin = act === 'spin' ? st.spin + dt * 11 : st.spin % (PI * 2) > 0.2 ? st.spin + dt * 11 : 0;
    const to = (key: 'sleep' | 'pour' | 'tuck' | 'low' | 'work', on: number, k: number) => { st[key] += (on - st[key]) * ease(k); };
    to('sleep', nap ? 1 : 0, 3); to('pour', act === 'tend' && since > 0.5 && now < a.endsAt - 500 ? 1 : 0, 4);
    to('tuck', act === 'hide' ? (look.back === 'shell' ? 1 : 0.45) : act === 'peek' && look.back === 'shell' ? 0.35 : 0, act === 'hide' ? 14 : 5); to('low', act === 'sulk' ? 1 : act === 'give' ? sin(min(1, since / 1.3) * PI) * 1.5 : act === 'eat' ? 0.9 + 0.5 * sin(t * 16) : 0, 9);
    // Working: head down over the notebook, looking up at you now and then
    const working = act === 'work', up = working && (since % 24 < 3.2); to('work', working && !up ? 1 : 0, 5);
    // Waddle: a small bounce and side-to-side roll per step
    let y = 0, squash = sin(t * (nap ? 1.4 : 2.3) + phase) * (nap ? 0.03 : 0.018), roll = 0;
    if (p.moving) { const pace = a.gait === 'run' ? 19 : a.gait === 'creep' ? 5.5 : 8.5; st.step += dt * pace; y = floating ? 0 : abs(sin(st.step)) * (a.gait === 'run' ? 0.16 : a.gait === 'creep' ? 0.03 : 0.09); roll = sin(st.step) * (a.gait === 'run' ? 0.12 : 0.07); squash += (a.gait === 'creep' ? -0.1 : -0.05) * cos(st.step * 2) - (a.gait === 'creep' ? 0.03 : 0); }
    if (act === 'startle' && since < 0.7) { const u = since / 0.55; if (u < 1) { y += 1.9 * u * (1 - u); squash = 0.2 * (1 - u); } else squash = -0.1; }
    if (act === 'celebrate' || act === 'spin') { const u = (t * 2.3) % 1; y += (act === 'spin' ? 0.5 : 1.15) * u * (1 - u); squash = 0.09 * cos(u * PI * 2 + PI); }
    if (act === 'hide') { squash = -0.12; roll += sin(t * 42) * 0.028; } // trembling
    if (h < 0.13) squash = (-0.17 * h) / 0.13; else if (h < 0.6) { const u = (h - 0.13) / 0.47; y += 2.8 * u * (1 - u); squash = 0.11 * (1 - u); } else if (h < 1.3) squash += -0.17 * exp(-(h - 0.6) * 7) * cos((h - 0.6) * 20);
    if (floating) y += 0.75 + sin(t * 1.3 + phase) * 0.12 - st.sleep * 0.45 - (act === 'hide' ? 0.4 : 0);
    const grow = st.born >= 1 ? 1 : 1 - Math.pow(2, -9 * st.born) * cos(st.born * 15), size = max(0.0001, creature.size * grow);
    place.current!.position.set(p.x, heightAt(p.x, p.z), p.z); root.current!.rotation.y = st.heading + st.spin; root.current!.scale.setScalar(size);
    const seated = boost > 0.05 && (creature.seat || (abs(p.x - SEAT.x) < 0.5 && p.z < SEAT.z + 0.1 && p.z > SEAT.z - 0.4)) ? 1 - abs(p.x - (creature.seat ?? SEAT).x) * 2 : 0; cushion.current!.visible = seated > 0; root.current!.position.y = boost * seated;
    squash -= st.sleep * 0.08; body.current!.position.y = y; body.current!.rotation.z = roll; body.current!.scale.set(1 - squash * 0.6, 1 + squash, 1 - squash * 0.6);
    const turn = mat.bend.uTurn.value, awake = (1 - st.sleep) * (1 - st.tuck), glance = act === 'peek' ? sin(t * 2.4) * 0.45 : act === 'look' ? 0.5 : sin(t * 0.6 + phase) * 0.2;
    turn.set(sin(t * 0.8 + phase) * 0.04 + st.sleep * 0.14 + st.low * 0.26 + st.work * (0.2 + sin(t * 7) * 0.012), (glance * (1 - st.work * 0.8) + st.pour * 0.22) * awake, (sin(t * 0.95 + phase) * 0.07 + (act === 'look' ? sin(t * 2.2) * 0.13 : 0)) * awake + st.sleep * 0.08);
    mat.bend.uTuck.value = st.tuck; head.current!.rotation.set(turn.x, turn.y, turn.z, 'YXZ'); head.current!.scale.setScalar(1 - 0.42 * st.tuck); head.current!.position.set(s.pivot[0], s.pivot[1] - 0.06 * st.tuck, s.pivot[2] - 0.3 * st.tuck);
    const lively = h < 1 || act === 'celebrate' || act === 'startle'; mat.bend.uFlap.value = sin(t * (lively || p.moving ? 18 : 2.6) + phase) * (lively ? 0.45 : p.moving ? 0.22 : 0.12) * (1 - st.sleep * 0.8);
    const blink = (t + phase) % 4.4, lid = blink < 0.16 ? max(0.07, abs(blink - 0.08) / 0.08) : act === 'startle' ? 1.18 : act === 'sulk' ? 0.6 : 1, asleep = st.sleep > 0.5 || st.tuck > 0.8;
    for (const e of open.current) { e.visible = !asleep; e.scale.y = lid; } for (const e of shut.current) e.visible = asleep;
    if (can.current) can.current.visible = !working;
    if (can.current && s.can) can.current.rotation.z = -st.pour * 0.55 + sin(t * 3) * 0.05 * st.pour + roll;
    if (drops.current) { drops.current.visible = st.pour > 0.6; if (drops.current.visible) drops.current.children.forEach((d, i) => { const u = (t * 1.5 + i / 7) % 1; d.position.set(0.5 + u * 0.13 + sin(i * 9) * 0.045, 0.02 - u * u * 0.5, cos(i * 7) * 0.05); d.scale.setScalar(1 - u * 0.4); }); }
    // Feelings pop up above the head and always face the viewer
    if (a.emote !== st.emote) { st.emote = a.emote; st.emoteAt = st.t; }
    const b = bubble.current!, shown = (st.t - st.emoteAt) / 0.4; b.visible = !!st.emote && (st.emote === 'sleep' ? nap : true);
    if (b.visible) { b.position.y = (s.hat[1] + 0.62) * size + (y + sin(t * 3) * 0.04) * creature.size; b.quaternion.copy(camera.quaternion); b.scale.setScalar(0.8 * (shown >= 1 ? 1 : max(0.001, 1 - Math.pow(2, -9 * shown) * cos(shown * 15)))); for (const m of b.children) m.visible = m.name === st.emote; }
  });

  const canGroup = parts.can && s.can && (
    <group position={s.can.at} rotation-y={s.can.turn}>
      <group ref={can}><mesh geometry={parts.can} material={materials.hard} castShadow /></group>
      <group ref={drops} visible={false}>{Array.from({ length: 7 }, (_, i) => <mesh key={i} geometry={dropGeometry} material={materials.gloss} />)}</group>
    </group>
  );
  return (
    <group ref={place}><group ref={root} scale={0.0001}>
      <group ref={body}>
        <mesh geometry={parts.skin} material={mat.skin} customDepthMaterial={mat.depth} castShadow receiveShadow />
        <group ref={head} position={s.pivot}><group position={[-s.pivot[0], -s.pivot[1], -s.pivot[2]]}>
          {eyes.map((e, i) => (
            <group key={i} position={e.at} quaternion={e.q}>
              <group ref={g => { if (g) open.current[i] = g; }}><mesh geometry={parts.eye} material={materials.gloss} /></group>
              <mesh ref={g => { if (g) shut.current[i] = g; }} geometry={parts.lid} material={materials.gloss} visible={false} position-z={s.eyeSize * 0.12} />
            </group>
          ))}
          {parts.mouth && <mesh geometry={parts.mouth} material={materials.gloss} />}
          {parts.hat && <mesh geometry={parts.hat} material={materials.hard} position={[s.hat[0], s.hat[1], s.hat[2]]} rotation={look.hat === 'strawHat' ? [-0.1, 0, 0.1] : [0, 0, 0]} scale={s.hat[3]} castShadow />}
          {s.can?.withHead && canGroup}
        </group></group>
        {!s.can?.withHead && canGroup}
      </group>
      <mesh geometry={HIT} visible={false} position-y={s.hat[1] * 0.5 + (look.body === 'floating' ? 0.75 : 0)} scale={[max(0.75, s.radius * 0.7), s.hat[1] * 0.62, max(0.75, s.radius * 0.8)]} onClick={poke} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }} />
    </group>
    <mesh ref={cushion} geometry={CUSHION} material={materials.hard} scale={[creature.seat?.scale ?? 1, max(0.01, boost), creature.seat?.scale ?? 1]} visible={false} castShadow receiveShadow />
    <group ref={bubble} visible={false}>{Object.entries(EMOTES).map(([name, g]) => <mesh key={name} name={name} geometry={g} material={materials.hard} />)}</group>
    </group>
  );
}
