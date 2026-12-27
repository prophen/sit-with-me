import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, CapsuleGeometry, Color, CylinderGeometry, DoubleSide, InstancedMesh, Object3D, ShaderMaterial, type Group } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE as C } from '../../shared/appearance';
import { seeded } from '../../shared/random';
import { grassRadius, GROUND, HILL, HILL_TOP, hillRadius, LANTERNS, LIGHTHOUSE, POND, pondRadius, sandRadius, STEPPING_STONES } from '../../shared/terrain';
import { Kit, puff, slab } from './kit';
import { lawn, materials, uniforms } from './materials';

const { sin, cos, PI, hypot, sqrt } = Math;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function ground() {
  const k = new Kit();
  k.add(slab(sandRadius, -1.2, 0.24, 0.3), C.sand).add(slab(a => grassRadius(a) + 0.03, 0.1, 0.62, 0.2), C.wood).add(slab(grassRadius, 0.5, GROUND, 0.22), C.grass);
  k.add(slab(hillRadius, GROUND - 0.1, HILL_TOP, 0.42, 72), C.moss, [HILL.x, 0, HILL.z]);
  return k.build();
}

function fixtures() {
  const k = new Kit(), lamps = new Kit(), r = seeded('fixtures');
  // Pond
  k.add(slab(pondRadius, GROUND - 0.1, GROUND + 0.06, 0.05, 48), '#2fb9e8', [POND.x, 0, POND.z]);
  for (let i = 0; i < 21; i++) { const a = (i / 21) * 2 * PI, q = pondRadius(a) + 0.1; k.ball(i % 3 ? C.stone : C.cream, [POND.x + cos(a) * q, GROUND + 0.06, POND.z + sin(a) * q], [r(0.19, 0.25), r(0.13, 0.19), r(0.18, 0.24)], [0, -a, 0]); }
  const pad = puff(s => { s.moveTo(0, 0); s.absarc(0, 0, 0.4, 0.35, 2 * PI - 0.35, false); s.lineTo(0, 0); }, 0.02, 0.025);
  for (const [x, z, s, t] of [[-0.55, 0.35, 1.05, 1], [0.55, -0.5, 0.9, 3], [0.75, 0.5, 0.7, 5], [-0.45, -0.75, 0.7, 2]]) k.add(pad, C.leaf, [POND.x + x, GROUND + 0.09, POND.z + z], [-PI / 2, 0, t], s);
  k.within([POND.x + 0.55, GROUND + 0.16, POND.z - 0.5], [0, 0, 0], 1, () => {
    for (let n = 0; n < 2; n++) for (let i = 0; i < 7; i++) { const a = ((i + n * 0.5) / 7) * 2 * PI; k.ball(n ? C.cream : C.pink, [cos(a) * (0.16 - n * 0.07), 0.08 + n * 0.05, sin(a) * (0.16 - n * 0.07)], [0.12, 0.05, 0.07], [0, -a, 0.7 + n * 0.3]); }
    k.ball(C.butter, [0, 0.15, 0], 0.07);
  });
  // Path and beach
  for (const [x, z] of STEPPING_STONES) k.ball(C.cream, [x, GROUND, z], [r(0.36, 0.42), 0.09, r(0.28, 0.34)], [0, r(-0.4, 0.4), 0]);
  for (const [x, z, s, c] of [[-2.8, 7.5, 0.32, C.stone], [-3.3, 7.35, 0.2, C.lavender], [3.2, 7.75, 0.3, C.stone], [5.9, 5.6, 0.26, C.cream], [-7.9, 1.2, 0.38, C.stone], [-8.1, 0.6, 0.24, C.lavender], [-7.4, -3.4, 0.3, C.cream], [4.4, -7.2, 0.34, C.stone]] as const) k.ball(c, [x, 0.25, z], [s, s * 0.75, s * 0.9], [0, r(0, 3), 0]);
  k.add(puff(s => { for (let i = 0; i <= 10; i++) { const a = (i / 10) * 2 * PI + PI / 2, q = i % 2 ? 0.13 : 0.27; if (i) s.lineTo(cos(a) * q, sin(a) * q); else s.moveTo(cos(a) * q, sin(a) * q); } }, 0.02, 0.06), C.coral, [1.9, 0.3, 7.85], [-PI / 2, 0, 0.3]);
  // Windmill body
  k.within([HILL.x, HILL_TOP - 0.03, HILL.z], [0, 0.35, 0], 1, () => {
    k.spin(C.cream, [[0, 0], [0.98, 0], [1, 0.14], [0.84, 1], [0.7, 2.05], [0.68, 2.15], [0, 2.16]]).spin(C.stone, [[0, -0.02], [1.06, 0], [1.08, 0.12], [0.98, 0.22], [0, 0.22]]);
    k.spin(C.coral, [[0, 1.02], [0.35, 0.93], [0.8, 0.3], [0.93, 0.02], [0.8, -0.08], [0, -0.06]], [0, 2.2, 0]).ball(C.butter, [0, 3.24, 0], 0.13);
    k.add(puff(s => { s.moveTo(-0.26, 0); s.lineTo(-0.26, 0.5); s.absarc(0, 0.5, 0.26, PI, 0, true); s.lineTo(0.26, 0); }, 0.1, 0.05), C.sky, [0, 0.2, 0.86], [-0.1, 0, 0]).ball(C.butter, [0.15, 0.56, 1.03], 0.045);
    k.ring(C.coral, 0.2, 0.055, [0, 1.42, 0.83], [-0.12, 0, 0]); lamps.within([HILL.x, HILL_TOP - 0.03, HILL.z], [0, 0.35, 0], 1, () => { lamps.ball('#ffd98a', [0, 1.42, 0.8], [0.19, 0.19, 0.05]); });
  });
  // Lighthouse
  k.within([LIGHTHOUSE.x, 0.2, LIGHTHOUSE.z], [0, -0.3, 0], 0.92, () => {
    for (const [x, z, q] of [[-0.6, 0.5, 0.4], [0.65, 0.45, 0.46], [0.1, 0.8, 0.34], [-0.8, -0.2, 0.36], [0.8, -0.3, 0.3]]) k.ball(C.stone, [x, 0.05, z], [q, q * 0.7, q]);
    const R = (y: number) => 0.62 - y * 0.115;
    for (let i = 0; i < 5; i++) { const y = i * 0.5, a = R(y), b = R(y + 0.5); k.spin(i % 2 ? C.cream : C.coral, [[0, 0], [a - 0.04, 0], [a, 0.05], [b + 0.01, 0.45], [b - 0.04, 0.5], [0, 0.5]], [0, y + 0.15, 0]); }
    k.spin(C.plum, [[0, 0], [0.48, 0], [0.53, 0.07], [0.48, 0.14], [0, 0.14]], [0, 2.62, 0]).spin(C.plum, [[0, 0.46], [0.16, 0.38], [0.42, 0.08], [0.44, 0], [0, 0]], [0, 3.18, 0]).ball(C.butter, [0, 3.68, 0], 0.08);
  });
  lamps.within([LIGHTHOUSE.x, 0.2, LIGHTHOUSE.z], [0, -0.3, 0], 0.92, () => { lamps.capsule('#ffeba6', 0.24, 0.18, [0, 2.98, 0]).ball('#ffd98a', [0, 1.5, 0.44], [0.11, 0.15, 0.05]); });
  // Lanterns
  for (const [x, z, t] of LANTERNS) {
    k.within([x, GROUND, z], [0, t, 0], 0.9, () => { k.capsule(C.wood, 0.05, 0.95, [0, 0.5, 0]).tube(C.wood, [[0, 0.95, 0], [0.05, 1.1, 0], [0.24, 1.12, 0]], 0.045); for (const y of [1.02, 0.72]) k.ball(C.plum, [0.26, y, 0], [0.11, 0.04, 0.11]); });
    lamps.within([x, GROUND, z], [0, t, 0], 0.9, () => { lamps.ball('#ffeba6', [0.26, 0.87, 0], [0.15, 0.17, 0.15]); });
  }
  return { solid: k.build(), lamps: lamps.build() };
}

function sails() {
  const k = new Kit();
  k.ball(C.butter, [0, 0, 0.06], [0.18, 0.18, 0.15]);
  for (let i = 0; i < 4; i++) k.within([0, 0, 0], [0, 0, (i * PI) / 2], 1, () => { k.capsule(C.wood, 0.05, 1.35, [0, 0.78, 0]).add(new RoundedBoxGeometry(0.42, 1.05, 0.09, 4, 0.045), i % 2 ? C.pink : C.cream, [0.2, 0.98, 0.02], [0, 0.18, 0]); });
  return k.build();
}

function Lawn({ count }: { count: number }) {
  const ref = useRef<InstancedMesh>(null), geo = useMemo(() => new CapsuleGeometry(0.036, 0.13, 2, 6).translate(0, 0.07, 0), []);
  useLayoutEffect(() => {
    const im = ref.current!, d = new Object3D(), c = new Color(), r = seeded('lawn'), tones = ['#9ae85c', '#7fd650', '#c3f06c', '#6cc955'];
    for (let i = 0; i < count; ) {
      const a = r(0, 2 * PI), q = sqrt(r()) * (grassRadius(a) - 0.3), x = cos(a) * q, z = sin(a) * q, h = hypot(x - HILL.x, z - HILL.z);
      if (STEPPING_STONES.some(s => hypot(s[0] - x, s[1] - z) < 0.5) || hypot(x - POND.x, z - POND.z) < 1.95 || (h > 1.9 && h < 2.75) || h < 1) continue;
      for (let k = 0; k < 4 && i < count; k++, i++) {
        d.position.set(x + r(-0.1, 0.1), (h < 1.9 ? HILL_TOP : GROUND) - 0.01, z + r(-0.1, 0.1)); d.rotation.set(r(-0.35, 0.35), r(0, 6), r(-0.35, 0.35)); d.scale.set(1, r(0.6, 1.25), 1); d.updateMatrix();
        im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(tones[Math.floor(r() * 4)]));
      }
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere();
  }, [count]);
  return <instancedMesh ref={ref} args={[geo, lawn, count]} receiveShadow />;
}

function Beam() {
  const spinRef = useRef<Group>(null), geo = useMemo(() => new CylinderGeometry(1.5, 0.16, 9, 28, 1, true).translate(0, 4.5, 0).rotateZ(PI / 2), []);
  const mat = useMemo(() => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uNight: uniforms.uNight }, vertexShader: 'varying float l; void main(){ l = -position.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float l; uniform float uNight; void main(){ gl_FragColor = vec4(1., .82, .45, .3 * uNight * pow(max(0., 1. - l / 9.), 2.)); }' }), []);
  useFrame(() => { spinRef.current!.rotation.y = uniforms.uTime.value * 0.5 + 2.4; spinRef.current!.visible = uniforms.uNight.value > 0.02; });
  return <group ref={spinRef} position={[LIGHTHOUSE.x, 2.94, LIGHTHOUSE.z]}><mesh geometry={geo} material={mat} /></group>;
}

export function Land({ low, onGround }: { low: boolean; onGround: (x: number, z: number) => void }) {
  const land = useMemo(ground, []), { solid, lamps } = useMemo(fixtures, []), sail = useMemo(sails, []), blades = useRef<Group>(null);
  useFrame(() => { blades.current!.rotation.z = still ? -0.4 : -uniforms.uTime.value * 0.55; });
  return (
    <>
      <mesh geometry={land} material={materials.ground} castShadow receiveShadow onClick={e => { if (e.delta <= 6) { e.stopPropagation(); onGround(e.point.x, e.point.z); } }} />
      <mesh geometry={solid} material={materials.hard} castShadow receiveShadow />
      <mesh geometry={lamps} material={materials.lamp} />
      <group position={[HILL.x, HILL_TOP - 0.03, HILL.z]} rotation-y={0.35}><group ref={blades} position={[0, 2.32, 1.02]}><mesh geometry={sail} material={materials.hard} castShadow /></group></group>
      <Lawn count={low ? 1500 : 2800} />
      <Beam />
    </>
  );
}
