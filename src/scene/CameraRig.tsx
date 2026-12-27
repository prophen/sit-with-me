import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls as Controls } from 'three-stdlib';

const HOME = new Vector3(0.6, 1, 0.3), ANGLE = new Vector3(-0.1, 0.47, 1).normalize(), REACH = 5.5;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Drag to orbit, scroll or pinch to zoom, two fingers or right-drag to pan within the island. */
export function CameraRig() {
  const controls = useRef<Controls>(null), camera = useThree(s => s.camera) as PerspectiveCamera, size = useThree(s => s.size), arrival = useRef(still ? 1 : 0), touched = useRef(false), end = useRef(new Vector3());
  useEffect(() => {
    if (touched.current) return;
    end.current.copy(ANGLE).multiplyScalar(Math.min(48, 30 * Math.max(1, 1.5 / (size.width / size.height)))).add(HOME);
    if (arrival.current >= 1) { camera.position.copy(end.current); controls.current?.update(); }
  }, [camera, size]);
  useFrame((_, dt) => {
    const c = controls.current; if (!c) return;
    if (arrival.current < 1) { // glide in on arrival; any touch hands over control
      arrival.current = Math.min(1, arrival.current + Math.min(dt, 0.05) / 2.6); const e = 1 - (1 - arrival.current) ** 4;
      camera.position.copy(end.current).sub(HOME).multiplyScalar(1.35 - 0.35 * e).applyAxisAngle(camera.up, (1 - e) * -0.5).add(HOME);
    }
    const dx = c.target.x - HOME.x, dz = c.target.z - HOME.z, d = Math.hypot(dx, dz);
    if (d > REACH) { const k = REACH / d, nx = HOME.x + dx * k, nz = HOME.z + dz * k; camera.position.x += nx - c.target.x; camera.position.z += nz - c.target.z; c.target.x = nx; c.target.z = nz; }
  });
  return <OrbitControls ref={controls} makeDefault target={HOME} enableDamping dampingFactor={0.07} minDistance={5} maxDistance={50} minPolarAngle={0.3} maxPolarAngle={1.45} screenSpacePanning={false} zoomSpeed={0.8} onStart={() => { arrival.current = 1; touched.current = true; }} />;
}
