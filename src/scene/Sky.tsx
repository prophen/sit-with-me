import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BackSide, CircleGeometry, Color, DirectionalLight, DoubleSide, Fog, HemisphereLight, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, PMREMGenerator, PointLight, Scene, ShaderMaterial, SphereGeometry, type Group } from 'three';
import { PALETTE as C } from '../../shared/appearance';
import { seeded } from '../../shared/random';
import { GROUND } from '../../shared/terrain';
import { current, updateDaylight } from './daylight';
import { Kit, puff } from './kit';
import { materials, uniforms } from './materials';

const { sin, cos, PI } = Math;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A toy photographer's softboxes. These give the vinyl its highlights. */
function studio() {
  const s = new Scene(), panel = (at: [number, number, number], w: number, h: number, c: string, power: number) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(power), side: DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new Mesh(new SphereGeometry(20), new MeshBasicMaterial({ color: '#b4def2', side: BackSide })));
  const floor = new Mesh(new CircleGeometry(18, 32), new MeshBasicMaterial({ color: '#c4d9a8' })); floor.rotation.x = -PI / 2; floor.position.y = -3; s.add(floor);
  panel([-7, 9, 6], 7, 5, '#fff2de', 9); panel([9, 6, 3], 3, 8, '#ffffff', 3.5); panel([0, 5, -11], 14, 2.5, '#e6f4ff', 5);
  return s;
}

export function Daylight({ low }: { low: boolean }) {
  const { gl, scene } = useThree(), sun = useRef<DirectionalLight>(null), fill = useRef<HemisphereLight>(null), a = useRef<PointLight>(null), b = useRef<PointLight>(null);
  useEffect(() => { const p = new PMREMGenerator(gl), t = p.fromScene(studio(), 0.02); scene.environment = t.texture; scene.fog = new Fog('#fff', 42, 88); return () => { scene.environment = null; t.dispose(); p.dispose(); }; }, [gl, scene]);
  useFrame((_, dt) => {
    const L = updateDaylight(Date.now());
    uniforms.uTime.value += still ? 0 : Math.min(dt, 0.05); uniforms.uNight.value = L.night; uniforms.uRim.value.copy(L.rim); uniforms.uRimPower.value = L.rimPower;
    sun.current!.color.copy(L.sun); sun.current!.intensity = L.sunPower; sun.current!.position.copy(L.sunAt); fill.current!.color.copy(L.sky); fill.current!.groundColor.copy(L.ground); fill.current!.intensity = L.fill;
    scene.environmentIntensity = L.env; scene.fog?.color.copy(L.mid); a.current!.intensity = 7 * L.night; b.current!.intensity = 11 * L.night;
  }, -2);
  return (
    <>
      <directionalLight ref={sun} castShadow shadow-mapSize={low ? [1024, 1024] : [2048, 2048]} shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} shadow-camera-near={1} shadow-camera-far={50} shadow-bias={-0.0004} shadow-normalBias={0.06} shadow-radius={5} />
      <hemisphereLight ref={fill} />
      <pointLight ref={a} position={[4.3, GROUND + 1, 4.7]} color="#ffb547" distance={6} decay={1.6} />
      <pointLight ref={b} position={[2.9, GROUND + 1.1, -1.4]} color="#a884ff" distance={8} decay={1.5} />
    </>
  );
}

const DOME = {
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 top, mid; uniform float uNight;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    void main(){ vec3 n = normalize(d), c = mix(mid, top, smoothstep(-.02, .32, n.y));
      vec2 g = vec2(atan(n.z, n.x) * 26., n.y * 34.), i = floor(g); float r = h(i);
      float s = smoothstep(.13 * r, 0., length(fract(g) - .5 - (vec2(h(i + 3.), h(i + 7.)) - .5) * .6)) * step(.86, r);
      gl_FragColor = vec4(c + s * smoothstep(.6, 1., uNight) * vec3(1.4, 1.3, 1.1), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function Sky() {
  const dome = useMemo(() => new ShaderMaterial({ side: BackSide, depthWrite: false, uniforms: { top: { value: current.top }, mid: { value: current.mid }, uNight: uniforms.uNight }, ...DOME }), []);
  const cloudMat = useMemo(() => new MeshPhysicalMaterial({ roughness: 0.7, emissiveIntensity: 0.14 }), []), cloud = useMemo(() => { const k = new Kit(); for (const [a, b, r] of [[0, 0.2, 0.95], [-0.95, -0.05, 0.65], [0.95, 0, 0.72], [-1.6, -0.22, 0.4], [1.65, -0.2, 0.45], [0.35, 0.55, 0.62]]) k.ball('#fff', [a, b, 0], [r, r * 0.8, r * 0.8]); return k.build(); }, []);
  const clouds = useRef<Group>(null), spots = [[-9, 6.6, -8, 1.3], [9.5, 7.6, -11, 1.5], [1.5, 8.4, -14, 1.1], [-12, 3.6, 1, 0.8], [-19, 5, -20, 2], [20, 5, -22, 2.2]];
  useFrame(() => { cloudMat.color.copy(current.cloud); cloudMat.emissive.copy(current.cloud); clouds.current!.children.forEach((c, i) => { c.position.x = spots[i][0] + sin(uniforms.uTime.value * 0.05 + i) * 1.6; }); });
  return (
    <>
      <mesh material={dome} renderOrder={-1}><sphereGeometry args={[95, 32, 20]} /></mesh>
      <group ref={clouds}>{spots.map(([x, y, z, s], i) => <mesh key={i} geometry={cloud} material={cloudMat} position={[x, y, z]} scale={s} castShadow={i < 4} />)}</group>
    </>
  );
}

/** Fireflies after dark, butterflies by day, and a few gulls. */
export function SmallLife() {
  const flies = useRef<Group>(null), butterflies = useRef<Group>(null), gulls = useRef<Group>(null);
  const fly = useMemo(() => new SphereGeometry(1, 8, 6), []), glow = useMemo(() => new MeshBasicMaterial({ color: new Color('#ffe27a').multiplyScalar(2.2) }), []);
  const homes = useMemo(() => { const r = seeded('fireflies'); return Array.from({ length: 26 }, () => ({ x: r(-5.5, 5.5), y: r(1.6, 3.2), z: r(-4, 5.5), p: r(0, 6) })); }, []);
  const wings = useMemo(() => [C.butter, C.pink, C.sky].map(c => new Kit().add(puff(s => { s.moveTo(0, 0); s.bezierCurveTo(0.02, 0.18, 0.24, 0.22, 0.22, 0.06); s.bezierCurveTo(0.3, -0.06, 0.1, -0.2, 0, 0); }, 0.005, 0.012), c, [0, 0, 0], [-PI / 2, 0, 0]).build()), []);
  const gull = useMemo(() => { const k = new Kit(); k.ball(C.white, [0, 0, 0], [0.1, 0.09, 0.22]); for (const s of [-1, 1]) k.tube(C.white, [[0, 0.02, 0], [s * 0.28, 0.16, 0.02], [s * 0.58, 0.04, -0.06]], 0.05, 0.02); return k.build(); }, []);
  const spots = [[-3.4, 2.2], [-4.6, 3.2], [4.6, 3]];
  useFrame(() => {
    const t = uniforms.uTime.value, n = uniforms.uNight.value;
    flies.current!.visible = n > 0.05; butterflies.current!.visible = n < 0.6; gulls.current!.visible = n < 0.6;
    if (flies.current!.visible) flies.current!.children.forEach((o, i) => { const f = homes[i]; o.position.set(f.x + sin(t * 0.4 + f.p) * 0.8, f.y + sin(t * 0.9 + f.p * 2) * 0.3, f.z + cos(t * 0.33 + f.p) * 0.8); o.scale.setScalar(n * (0.02 + 0.022 * (1 + sin(t * 2 + f.p * 3)))); });
    butterflies.current!.children.forEach((o, i) => { const a = t * 0.5 + i * 2; o.position.set(spots[i][0] + sin(a) * 1.1, GROUND + 1.35 + sin(t * 1.7 + i) * 0.22, spots[i][1] + sin(a * 2) * 0.5); o.rotation.set(0.5, a, 0); o.children.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * (0.35 + sin(t * 13 + i) * 0.65); }); });
    gulls.current!.children.forEach((o, i) => { const a = -t * 0.13 + i * 0.35; o.position.set(cos(a) * (9.5 + i), 6.2 + i * 0.4 + sin(t * 0.7 + i) * 0.3, sin(a) * (7 + i) - 3); o.rotation.set(0, -a, 0.25); o.scale.y = 0.6 + 0.55 * sin(t * 4 + i * 2); });
  });
  return (
    <>
      <group ref={flies}>{homes.map((_, i) => <mesh key={i} geometry={fly} material={glow} />)}</group>
      <group ref={butterflies}>{wings.map((w, i) => <group key={i}><group><mesh geometry={w} material={materials.wing} scale-x={-1} /></group><group><mesh geometry={w} material={materials.wing} /></group></group>)}</group>
      <group ref={gulls}>{[0, 1, 2].map(i => <mesh key={i} geometry={gull} material={materials.wing} />)}</group>
    </>
  );
}
