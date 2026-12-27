import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { BoxGeometry, BufferAttribute, HalfFloatType, Mesh, WebGLRenderTarget } from 'three';
import { creatureSkin } from './materials';

/** Prepares every material side by side before the first frame. Drawing right away would prepare them one at a time, with the page frozen. */
export function Warm({ low, onReady }: { low: boolean; onReady: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let live = true; const done = () => { if (live) { live = false; onReady(); } }, late = setTimeout(done, 5000);
    // Creatures are still being sculpted, so a stand-in gets their skin ready
    const g = new BoxGeometry(0.01, 0.01, 0.01), n = g.attributes.position.count; g.setAttribute('color', new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('rig', new BufferAttribute(new Float32Array(n * 2), 2));
    const { skin } = creatureSkin([0, 0, 0], 0, false), stand = new Mesh(g, skin); stand.receiveShadow = true; scene.add(stand);
    // Materials differ slightly when the picture goes through the effects first, as it does on larger screens
    const target = low ? null : new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }), before = gl.getRenderTarget();
    gl.debug.checkShaderErrors = import.meta.env.DEV; gl.setRenderTarget(target);
    const ready = gl.compileAsync(scene, camera); gl.setRenderTarget(before); scene.remove(stand);
    void ready.then(done, done);
    return () => { live = false; clearTimeout(late); target?.dispose(); };
  }, [gl, scene, camera, low, onReady]);
  return null;
}
