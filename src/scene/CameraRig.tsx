import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls as Controls } from 'three-stdlib';
import type { CreatureEntity } from '../../shared/entities';
import { placeOf } from '../../shared/life';

const HOME = new Vector3(0.6, 1, 0.3), REACH = 6;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const direction = (x: number, y: number, z: number) => new Vector3(x, y, z).normalize();

/** Drag to orbit, scroll or pinch to zoom, two fingers or right-drag to pan. Follows `focus` until you take over. */
export function CameraRig({ focus, panel, onTakeOver }: { focus: CreatureEntity | null; panel: 'sheet' | 'strip'; onTakeOver: () => void }) {
  const controls = useRef<Controls>(null), camera = useThree(s => s.camera) as PerspectiveCamera, size = useThree(s => s.size);
  /** Where the camera is easing to: a target, a direction from it, and a distance. */
  const shot = useRef<{ dir: Vector3; far: number } | null>({ dir: direction(-0.1, 0.47, 1), far: 30 }), pace = useRef(0), aim = useRef(HOME.clone()), wide = useRef(30), shift = useRef({ x: 0, y: 0 }), opened = useRef(false);
  /** How far to slide the picture out from under the panel: sideways on a wide screen, up on a phone. */
  const slide = () => (size.width <= 760 ? { x: 0, y: size.height * (panel === 'sheet' ? 0.24 : 0.13) } : { x: panel === 'sheet' ? -Math.min(210, size.width * 0.17) : 0, y: panel === 'strip' ? size.height * 0.06 : 0 });
  useEffect(() => {
    const aspect = size.width / size.height; camera.fov = aspect < 0.8 ? 48 : 30; camera.updateProjectionMatrix();
    const reach = 10.6 / (Math.tan((camera.fov * Math.PI) / 360) * aspect); wide.current = Math.min(52, Math.max(aspect < 0.8 ? 20 : 29.5, reach));
    if (shot.current && !focus) shot.current.far = wide.current;
    if (!opened.current) { opened.current = true; shift.current = slide(); camera.position.copy(HOME).addScaledVector(direction(-0.1, 0.47, 1), wide.current * 1.06); } // opens where the still picture left off
    if (still) { camera.position.copy(HOME).addScaledVector(direction(-0.1, 0.47, 1), wide.current); controls.current?.update(); }
  }, [camera, size, focus]);
  const id = focus?.id; useEffect(() => { if (id) { shot.current = { dir: direction(0.05, 0.3, 1), far: camera.fov > 40 ? 7.6 : 8.8 }; pace.current = 0; } }, [id, camera]);
  useFrame((_, delta) => {
    const c = controls.current, dt = Math.min(delta, 0.05); if (!c) return;
    const to = slide(), ease = still ? 1 : 1 - Math.exp(-dt * 3), o = shift.current;
    if (Math.abs(to.x - o.x) + Math.abs(to.y - o.y) > 0.3 || camera.view?.fullWidth !== size.width || camera.view.fullHeight !== size.height) { o.x += (to.x - o.x) * ease; o.y += (to.y - o.y) * ease; camera.setViewOffset(size.width, size.height, o.x, o.y, size.width, size.height); }
    if (focus) { const p = placeOf(focus, Date.now()); aim.current.set(p.x, 1.5, p.z + (panel === 'strip' ? 0.4 : 0)); }
    if (shot.current) {
      pace.current = Math.min(1, pace.current + dt * 0.9); const k = still ? 1 : 1 - Math.exp(-dt * 2.4 * pace.current), offset = camera.position.clone().sub(c.target), far = offset.length();
      if (focus || shot.current.far === wide.current) c.target.lerp(aim.current, k);
      offset.normalize().lerp(shot.current.dir, k).normalize().multiplyScalar(far + (shot.current.far - far) * k); camera.position.copy(c.target).add(offset);
    }
    const dx = c.target.x - HOME.x, dz = c.target.z - HOME.z, d = Math.hypot(dx, dz);
    if (d > REACH) { const nx = HOME.x + (dx * REACH) / d, nz = HOME.z + (dz * REACH) / d; camera.position.x += nx - c.target.x; camera.position.z += nz - c.target.z; c.target.x = nx; c.target.z = nz; }
  });
  return <OrbitControls ref={controls} makeDefault target={HOME} enableDamping dampingFactor={0.07} minDistance={5} maxDistance={55} minPolarAngle={0.3} maxPolarAngle={1.45} screenSpacePanning={false} zoomSpeed={0.8} onStart={() => { shot.current = null; onTakeOver(); }} />;
}
