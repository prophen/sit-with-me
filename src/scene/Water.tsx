import { useMemo } from 'react';
import { MeshPhysicalMaterial, PlaneGeometry } from 'three';
import { current } from './daylight';
import { uniforms } from './materials';

/** Waves, shallows and foam are all computed in the shader, so calm water costs the CPU nothing. */
export function Water() {
  const geo = useMemo(() => new PlaneGeometry(190, 190).rotateX(-Math.PI / 2), []);
  const mat = useMemo(() => {
    const m = new MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uTime: uniforms.uTime, uShallow: { value: current.shallow }, uDeep: { value: current.deep } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSea;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vSea; uniform float uTime; uniform vec3 uShallow, uDeep;
        float bumpAt(float a, float c, float w){ float d = atan(sin(a - c), cos(a - c)); return exp(-d * d / w); }
        float shoreR(float a){ // keep in step with shared/terrain.ts
          return 8.25 + .4 * sin(2. * a + .6) + .28 * sin(3. * a + 2.) + .12 * sin(5. * a) + .3 * sin(2. * a + 2.4) + 2.5 * bumpAt(a, -.32, .07) + .6 * bumpAt(a, 1.7, .15); }`)
        .replace('#include <color_fragment>', `float ang = atan(vSea.y, vSea.x), shore = length(vSea) - shoreR(ang);
          diffuseColor.rgb = mix(uShallow, uDeep, smoothstep(.2, 6.5, shore));
          float foam = 0.;
          for (int i = 0; i < 2; i++) { float q = fract(uTime * .14 + float(i) * .5), at = .02 + q * 1.1 + .05 * sin(ang * 14. + float(i)), w = (.1 - .05 * q) * (1. + .4 * sin(ang * 9. + float(i) * 2.));
            foam += smoothstep(w, w * .55, abs(shore - at)) * smoothstep(0., .15, q) * (1. - q); }
          foam += smoothstep(.09, .03, abs(shore - .02 - .03 * sin(uTime + ang * 6.)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), clamp(foam, 0., 1.) * .85);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float x = vSea.x, z = vSea.y, t = uTime, k = .042 * exp(-length(vSea) / 34.);
            float dx = .7 * cos(x * .7 + t * .9) * cos(z * .6 + t * .7) + .65 * cos(x * 1.3 - z * 1.1 + t * 1.2) + .8 * cos(x * 2.3 + z * 1.7 - t * 1.4) * .5;
            float dz = -.6 * sin(x * .7 + t * .9) * sin(z * .6 + t * .7) - .55 * cos(x * 1.3 - z * 1.1 + t * 1.2) + .6 * cos(x * 2.3 + z * 1.7 - t * 1.4) * .5;
            normal = normalize((viewMatrix * vec4(normalize(vec3(-dx * k, 1., -dz * k)), 0.)).xyz); }`)
        .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal = normal;');
    };
    return m;
  }, []);
  return <mesh geometry={geo} material={mat} position-y={-0.05} receiveShadow />;
}
