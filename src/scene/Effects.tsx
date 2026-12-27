import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { HalfFloatType, Vector2, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { uniforms } from './materials';

/** Night bloom and a slight miniature lens blur. Left out on phones. */
export function Effects() {
  const { gl, scene, camera, size } = useThree(), dpr = useThree(s => s.viewport.dpr);
  const fx = useMemo(() => {
    const composer = new EffectComposer(gl, new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 })), bloom = new UnrealBloomPass(new Vector2(256, 256), 0.05, 0.6, 1.3);
    const lens = new ShaderPass({ uniforms: { tDiffuse: { value: null }, aspect: { value: 1.6 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float aspect;
        void main(){ float b = smoothstep(.24, .58, abs(u.y - .47)) * .0075; vec3 c = vec3(0.);
          for (int i = 0; i < 20; i++) { float f = float(i), r = sqrt((f + .5) / 20.), a = f * 2.39996; c += texture2D(tDiffuse, u + vec2(cos(a) / aspect, sin(a)) * r * b).rgb; }
          c /= 20.; vec2 q = u - .5; gl_FragColor = vec4(c * (1. - dot(q, q) * .2), 1.); }` });
    for (const p of [new RenderPass(scene, camera), bloom, new OutputPass(), lens]) composer.addPass(p);
    return { composer, bloom, lens };
  }, [gl, scene, camera]);
  useEffect(() => { fx.composer.setPixelRatio(dpr); fx.composer.setSize(size.width, size.height); fx.lens.uniforms.aspect.value = size.width / size.height; }, [fx, size, dpr]);
  useEffect(() => () => { fx.bloom.dispose(); fx.composer.dispose(); }, [fx]);
  useFrame(() => { const n = uniforms.uNight.value; fx.bloom.strength = 0.05 + 0.35 * n; fx.bloom.threshold = 1.3 - 0.4 * n; fx.composer.render(); }, 1);
  return null;
}
