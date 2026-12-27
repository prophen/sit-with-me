import { Color, DoubleSide, MeshDepthMaterial, MeshPhysicalMaterial, RGBADepthPacking, Vector3, type IUniform, type WebGLProgramParametersWithUniforms } from 'three';

/** Toy box finish: shiny creatures, satin plants, matte ground. See design/ART_DIRECTION.md. */
export const uniforms = { uTime: { value: 0 }, uNight: { value: 0 }, uRim: { value: new Color('#fff') }, uRimPower: { value: 0.3 } };
type Shader = WebGLProgramParametersWithUniforms;

function finish(s: Shader, glow: number) {
  Object.assign(s.uniforms, uniforms);
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uRimPower, uNight;')
    .replace('#include <opaque_fragment>', `float rimF = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.5);
      outgoingLight += uRim * rimF * uRimPower * (.22 + .78 * diffuseColor.rgb);
      ${glow ? `outgoingLight += diffuseColor.rgb * uNight * ${glow.toFixed(2)};` : ''}
      #include <opaque_fragment>`);
}
const SWAY = `#include <begin_vertex>
  vec3 root = modelMatrix[3].xyz;
  float swayP = root.x * .9 + root.z * .7;
  transformed.x += sin(uTime * 1.5 + swayP) * .045 * position.y * min(position.y, 1.2);
  transformed.z += cos(uTime * 1.2 + swayP) * .03 * position.y * min(position.y, 1.2);`;

function toy(roughness: number, clearcoat: number, coatRoughness: number, o: { glow?: number; sway?: boolean } = {}) {
  const m = new MeshPhysicalMaterial({ vertexColors: true, roughness, clearcoat, clearcoatRoughness: coatRoughness });
  m.onBeforeCompile = s => {
    finish(s, o.glow ?? 0);
    if (o.sway) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', SWAY);
  };
  m.customProgramCacheKey = () => `toy${o.glow ?? 0}${!!o.sway}`;
  return m;
}
export const materials = {
  hard: toy(0.38, 0.8, 0.16), ground: toy(0.82, 0, 0), plant: toy(0.52, 0.45, 0.32, { sway: true }), glowPlant: toy(0.42, 0.6, 0.25, { sway: true, glow: 0.85 }), lamp: toy(0.35, 0.6, 0.2, { glow: 2.6 }),
  gloss: toy(0.06, 1, 0), wing: toy(0.5, 0.4, 0.3),
};
materials.wing.side = DoubleSide;

export const lawn = (() => {
  const m = new MeshPhysicalMaterial({ roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  m.onBeforeCompile = s => {
    finish(s, 0);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += sin(uTime * 1.7 + instanceMatrix[3].x * .9 + instanceMatrix[3].z * .6) * .28 * position.y;');
  };
  return m;
})();

/** Head turns and wing flaps bend one continuous skin, so nothing separates when it moves. */
export interface BendUniforms { uPivot: IUniform<Vector3>; uTurn: IUniform<Vector3>; uFlap: IUniform<number>; uRoot: IUniform<number>; uTuck: IUniform<number>; [k: string]: IUniform }
export function creatureSkin(pivot: [number, number, number], wingRoot: number, glow: boolean) {
  const bend: BendUniforms = { uPivot: { value: new Vector3(...pivot) }, uTurn: { value: new Vector3() }, uFlap: { value: 0 }, uRoot: { value: wingRoot }, uTuck: { value: 0 } };
  const patch = (s: Shader) => {
    Object.assign(s.uniforms, bend);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 rig; uniform vec3 uPivot, uTurn; uniform float uFlap, uRoot, uTuck;
      mat3 rX(float a){ float c = cos(a), s = sin(a); return mat3(1,0,0, 0,c,s, 0,-s,c); }
      mat3 rY(float a){ float c = cos(a), s = sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }
      mat3 rZ(float a){ float c = cos(a), s = sin(a); return mat3(c,s,0, -s,c,0, 0,0,1); }
      mat3 headM(){ vec3 t = uTurn * rig.x; return rY(t.y) * rX(t.x) * rZ(t.z); }
      mat3 wingM(){ return rY(rig.y * uFlap); }`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = headM() * (wingM() * normal);')
      .replace('#include <begin_vertex>', 'vec3 wr = vec3(sign(rig.y) * .25, 0., uRoot);\nfloat tuck = uTuck * rig.x;\nvec3 transformed = headM() * (wingM() * (position - wr) + wr - uPivot) * (1. - .42 * tuck) + uPivot + vec3(0., -.06, -.3) * tuck;');
  };
  const skin = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.1 });
  skin.onBeforeCompile = s => { patch(s); finish(s, glow ? 0.55 : 0); };
  skin.customProgramCacheKey = () => `skin${glow}`;
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  depth.onBeforeCompile = patch;
  depth.customProgramCacheKey = () => 'skinDepth';
  return { skin, depth, bend };
}
