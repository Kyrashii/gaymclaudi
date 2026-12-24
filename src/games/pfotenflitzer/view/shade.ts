import { Color, DoubleSide, FrontSide, ShaderMaterial, Vector3, type IUniform } from 'three';

/** Light and air, shared by everything in the scene. Colours are used as painted, without a tone curve. */
export const world: Record<string, IUniform> = {
  uTime: { value: 0 }, uBend: { value: 0.00075 }, uSun: { value: new Vector3(0.45, 0.8, 0.35).normalize() },
  uLight: { value: new Color('#fff6e4') }, uShade: { value: new Color('#a8a2d4') }, uBounce: { value: new Color('#34302c') }, uRim: { value: new Color('#ffffff') },
  uFog: { value: new Color('#cdeaf2') }, uFogFar: { value: 260 }, uFogNear: { value: 60 }, uGain: { value: 1 }, uWet: { value: 0 }, uRain: { value: 0 },
  /** Headlights of the player: place, way they point, brightness. */
  uLamp: { value: new Vector3() }, uLampDir: { value: new Vector3(0, 0, 1) }, uLampOn: { value: 0 },
};
export const setColor = (u: IUniform, hex: string) => (u.value as Color).setStyle(hex, '');

const VERT_BEND = /* glsl */ `
uniform float uBend, uTime;
vec4 bend(vec4 w) { vec2 d = w.xz - cameraPosition.xz; w.y -= dot(d, d) * uBend; return w; }`;
export const FOG = /* glsl */ `
uniform vec3 uFog; uniform float uFogFar, uFogNear;
vec3 fog(vec3 c, float d) { float f = clamp((d - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0); return mix(c, uFog, f * f * (3.0 - 2.0 * f)); }`;
const LIGHT = /* glsl */ `
uniform vec3 uSun, uLight, uShade, uBounce, uRim, uLamp, uLampDir; uniform float uLampOn;
/** Warm light in front of the kart at night. */
vec3 lamp(vec3 base, vec3 p) {
  if (uLampOn < 0.01) return vec3(0.0);
  vec3 d = p - uLamp; float f = dot(d.xz, uLampDir.xz), s = abs(d.x * uLampDir.z - d.z * uLampDir.x) / (f + 3.0);
  return base * vec3(1.0, 0.86, 0.56) * (smoothstep(0.5, 5.0, f) * (1.0 - smoothstep(14.0, 42.0, f)) * (1.0 - smoothstep(0.22, 0.62, s)) * (1.0 - smoothstep(3.0, 9.0, abs(d.y))) * 0.4 * uLampOn);
}
vec3 light(vec3 base, vec3 n, vec3 v, float glow, float gloss) {
  float l = smoothstep(-0.25, 0.85, dot(n, uSun)), up = n.y * 0.5 + 0.5;
  vec3 c = base * (mix(uShade, uLight, l) + uBounce * (1.0 - up));
  float edge = 1.0 - max(dot(n, v), 0.0);
  c += uRim * (edge * edge * edge) * (0.08 + 0.2 * up) * (0.4 + gloss);
  if (gloss > 0.0) { vec3 h = normalize(uSun + v); float s = max(dot(n, h), 0.0); c += uLight * (smoothstep(0.965, 0.985, s) * 0.42 + pow(s, 14.0) * 0.12) * gloss; }
  return mix(c, base * 1.06, glow);
}`;

// `dir` is the normal plus, in w, how much the wind moves this point.
const CLAY_VERT = /* glsl */ `
attribute vec4 color, dir;
${VERT_BEND}
varying vec3 vN, vC, vW; varying float vGlow, vD;
uniform float uFlap;
void main() {
  vec3 p = position;
  vC = color.rgb; vGlow = color.a;
  float sw = max(dir.w, 0.0);
  p.x += sin(uTime * 1.7 + modelMatrix[3].x + p.x * 0.35 + p.z * 0.2) * sw * 0.35;
  p.z += (sin(uTime * 2.3 + p.z * 0.4) * 0.12) * sw - uFlap * sw;
  p.y -= abs(uFlap) * sw * 0.35;
  mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
  M = modelMatrix * instanceMatrix;
  #endif
  vec4 w = M * vec4(p, 1.0);
  vN = mat3(M) * dir.xyz;
  vW = w.xyz; vec4 q = viewMatrix * bend(w); vD = -q.z;
  gl_Position = projectionMatrix * q;
}`;

export interface Look { gloss?: number; alpha?: boolean; double?: boolean; /** Can be thinned out with `uFade`, for karts between the camera and the player. */ fade?: boolean }
/** Painted clay: soft light, violet shadow, a bright rim. */
export function clayMaterial(o: Look = {}) {
  return new ShaderMaterial({
    uniforms: { ...world, uFlap: { value: 0 }, uGloss: { value: o.gloss ?? 0 }, uStar: { value: 0 }, uAlpha: { value: 1 }, uFlash: { value: 0 }, uFade: { value: 1 } }, defines: o.fade ? { FADE: '' } : {},
    side: o.double ? DoubleSide : FrontSide, transparent: !!o.alpha,
    vertexShader: CLAY_VERT,
    fragmentShader: /* glsl */ `
varying vec3 vN, vC, vW; varying float vGlow, vD;
uniform float uGloss, uStar, uAlpha, uFlash, uFade, uTime;
${FOG}${LIGHT}
void main() {
  #ifdef FADE
  vec2 d = floor(mod(gl_FragCoord.xy, 4.0)); vec2 e = floor(d * 0.5), h = mod(d, 2.0);
  if (uFade < (mod(h.x * 2.0 + h.y * 3.0, 4.0) * 4.0 + mod(e.x * 2.0 + e.y * 3.0, 4.0) + 0.5) / 16.0) discard;
  #endif
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW), base = vC;
  if (uStar > 0.0) base = mix(base, 0.62 + 0.38 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + uTime * 1.4 + vW.y * 0.35 + vW.x * 0.12)), uStar * 0.62);
  vec3 c = light(base, n, v, max(vGlow, uStar * 0.35), uGloss);
  c += lamp(base, vW) * (1.0 - vGlow); c = mix(c, vec3(1.0), uFlash);
  gl_FragColor = vec4(fog(c, vD), uAlpha);
}`,
  });
}

export function plainMaterial(vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform> = {}, o: { transparent?: boolean; double?: boolean } = {}) {
  return new ShaderMaterial({ uniforms: { ...world, ...uniforms }, vertexShader: VERT_BEND + vertexShader, fragmentShader: FOG + LIGHT + fragmentShader, transparent: !!o.transparent, side: o.double ? DoubleSide : FrontSide });
}
