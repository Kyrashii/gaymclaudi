import { AdditiveBlending, LineSegments, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, Mesh, RepeatWrapping, Sphere, SphereGeometry, Vector3, type IUniform, type ShaderMaterial } from 'three';
import { clamp, hash2, lerp, Rng } from '@kit/math';
import { BRIDGE, GAP, OPEN, RAMP_HIGH, RAMP_LEN, TUNNEL, type Path, type Track } from '../sim/track';
import { Clay, mixHex, rgb, type V3 } from './clay';
import { COARSE, FENCES, FENCE_LAMPS, MARKS, PLANTS, PROPS } from './props';
import { clayMaterial, plainMaterial, setColor, world } from './shade';
import { patches, smooth, Terrain } from './terrain';
import { buildFan, buildStand, ROWS, seat, SEATS } from './stand';
import type { Sky } from '../sim/data';
import { PLACES, themeOf, type Theme } from './themes';

const { sin, cos, PI, floor, abs, hypot, max, min } = Math;
const TILE = 70;

/** Collects vertices for one custom surface. */
class Sheet {
  p: number[] = []; d: number[] = []; c: number[] = []; e: number[] = []; i: number[] = [];
  get n() { return this.p.length / 3; }
  vert(x: number, y: number, z: number, n: V3, c: readonly number[], e: readonly number[] = []) { this.p.push(x, y, z); this.d.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.c.push(c[0], c[1], c[2], c[3] ?? 0); this.e.push(...e); return this.n - 1; }
  geometry(extra?: [string, number]) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('dir', new BufferAttribute(new Int8Array(this.d), 4, true));
    g.setAttribute('color', new BufferAttribute(new Uint8Array(this.c), 4, true));
    if (extra) g.setAttribute(extra[0], new BufferAttribute(new Float32Array(this.e), extra[1]));
    g.setIndex(new BufferAttribute(this.n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}

/** Soft blots and little strokes that repeat without a seam; keeps big surfaces from looking like plastic. */
let speckle: CanvasTexture | null = null;
function speckles() {
  if (speckle) return speckle;
  const S = 256, cv = document.createElement('canvas'), r = new Rng(7); cv.width = cv.height = S;
  const g = cv.getContext('2d')!; g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  const wrap = (f: (x: number, y: number) => void, x: number, y: number) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) f(x + a, y + b); };
  for (let i = 0; i < 70; i++) { const q = r.range(14, 44), v = r.chance(0.5) ? 255 : 0; wrap((x, y) => { const k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, `rgba(${v},128,128,0.3)`); k.addColorStop(1, `rgba(${v},128,128,0)`); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); }, r.range(0, S), r.range(0, S)); }
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 260; i++) { const a = r.range(-0.5, 0.5), l = r.range(3, 7); wrap((x, y) => { g.strokeStyle = 'rgba(0,120,0,0.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + a * 3, y - l * 0.6, x + a * 8, y - l); g.stroke(); }, r.range(0, S), r.range(0, S)); }
  speckle = new CanvasTexture(cv); speckle.wrapS = speckle.wrapT = RepeatWrapping; speckle.anisotropy = 4;
  return speckle;
}

const SURFACE_VERT = /* glsl */ `
attribute vec4 color, dir; varying vec3 vN, vC, vW; varying float vD;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = dir.xyz; vC = color.rgb; vW = w.xyz; vec4 q = viewMatrix * bend(w); vD = -q.z; gl_Position = projectionMatrix * q; }`;

/** Bright threads of light on the ground under water. */
const RIPPLE = /* glsl */ `
uniform float uWet;
float ripple(vec2 p, float t) { if (uWet < 0.5) return 0.0; float a = texture2D(uSpeck, p * 0.021 + vec2(t * 0.011, t * 0.006)).r + texture2D(uSpeck, p.yx * 0.027 - vec2(t * 0.009, 0.0)).r - 1.0; return smoothstep(0.085, 0.0, abs(a)) * 0.17; }`;
const groundMaterial = () => plainMaterial(SURFACE_VERT, /* glsl */ `
varying vec3 vN, vC, vW; varying float vD; uniform sampler2D uSpeck; uniform float uTime;
${RIPPLE}
void main() {
  vec3 a = texture2D(uSpeck, vW.xz * 0.013).rgb, b = texture2D(uSpeck, vW.zx * 0.055).rgb;
  float tuft = max(b.g - 0.52, 0.0) * 2.0 * clamp(1.0 - vD / 70.0, 0.0, 1.0);
  vec3 base = vC * (0.9 + 0.2 * a.r) * (0.97 + 0.06 * b.r); base = mix(base, base * 1.22 + 0.03, tuft * 0.8); base += ripple(vW.xz, uTime);
  gl_FragColor = vec4(fog(light(base, normalize(vN), normalize(cameraPosition - vW), 0.0, 0.0) + lamp(base, vW), vD), 1.0);
}`, { uSpeck: { value: speckles() } });

/** Lines, planks, waffles and ice are worked out per pixel, so they stay sharp right under the wheels. */
const roadMaterial = (t: Theme, len: number) => plainMaterial(/* glsl */ `
attribute vec4 dir, road; varying vec3 vN, vW; varying vec4 vR; varying float vD;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = dir.xyz; vR = road; vW = w.xyz; vec4 q = viewMatrix * bend(w); vD = -q.z; gl_Position = projectionMatrix * q; }`, /* glsl */ `
varying vec3 vN, vW; varying vec4 vR; varying float vD;
uniform vec3 uRoad, uRoad2, uLine, uPlank, uPlank2, uMirror; uniform float uStyle, uLen, uTime, uRain; uniform sampler2D uSpeck;
${RIPPLE}
float band(float d, float w, float aa) { return 1.0 - smoothstep(w - aa, w + aa, abs(d)); }
void main() {
  float lat = vR.x, s = vR.y, half_ = vR.z, kind = vR.w, al = fwidth(lat) + 1e-4, as = fwidth(s) + 1e-4;
  vec3 sp = texture2D(uSpeck, vW.xz * 0.03).rgb, base = mix(uRoad2, uRoad, smoothstep(0.3, 0.7, sp.r)); float glow = 0.0, gloss = 0.0;
  if (as > 40.0) as = 0.1;
  float wood = step(0.5, kind) * step(kind, 1.5), ice = step(1.5, kind) * step(kind, 2.5), dirt = step(2.5, kind);
  if (uStyle > 1.5 && uStyle < 2.5) { // waffle
    vec2 q = abs(fract(vec2(lat, s) / 2.0) - 0.5) * 2.0; float e = max(q.x, q.y), a = (al + as) * 0.8;
    float fade = clamp(1.0 - vD / 110.0, 0.0, 1.0);
    base = mix(base, base * 0.83, smoothstep(0.86 - a, 0.86 + a, e) * fade);
    base = mix(base, base * 1.08, (1.0 - smoothstep(0.2, 0.7, e)) * fade);
  }
  if (uStyle > 3.5) { // road of light
    float u = lat / half_; vec3 rb = 0.66 + 0.3 * cos(6.283 * (vec3(0.02, 0.36, 0.68) + u * 0.42 + s * 0.004 - uTime * 0.05));
    float ch = abs(fract((s + abs(lat) * 0.9) / 9.0 - uTime * 0.55) - 0.5) * 2.0;
    base = mix(base, rb, 0.72); base += smoothstep(0.72, 0.9, ch) * 0.13; glow = 0.55;
    vec2 g = fract(vec2(lat, s) * 0.31) - 0.5; float tw = fract(sin(dot(floor(vec2(lat, s) * 0.31), vec2(12.9, 78.2))) * 43758.5); base += (1.0 - smoothstep(0.02, 0.09 , length(g + (tw - 0.5) * 0.6))) * (0.5 + 0.5 * sin(uTime * 3.0 + tw * 40.0)) * 0.8;
  }
  if (ice > 0.5) { base = mix(vec3(0.66, 0.86, 0.98), vec3(0.8, 0.94, 1.0), smoothstep(0.35, 0.65, sp.r)); float cr = texture2D(uSpeck, vW.zx * 0.021 + 0.3).r; base = mix(base, vec3(0.95, 0.99, 1.0), smoothstep(0.02, 0.0, abs(cr - 0.52)) * 0.7); gloss = 1.0; }
  if (uStyle < 1.5 || (uStyle > 2.5 && uStyle < 3.5)) { // wheel marks and pebbles
    float near1 = clamp(1.0 - vD / 80.0, 0.0, 1.0), wob = (texture2D(uSpeck, vec2(s * 0.004, 0.2)).r - 0.5) * 5.0, tr = min(abs(abs(lat - wob) - 1.0), abs(abs(lat + wob * 0.7 + 2.6) - 1.0));
    base *= 1.0 - 0.075 * smoothstep(0.55, 0.1, tr) * (0.5 + sp.r);
    vec2 g = vec2(lat, s) * 0.62, id = floor(g); float r1 = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5); vec2 o = fract(g) - 0.5 - (vec2(r1, fract(r1 * 7.3)) - 0.5) * 0.7; float peb = step(0.74, r1) * smoothstep(0.1 * r1 + 0.02, 0.1 * r1 - 0.02, length(o * vec2(1.0, 0.8)));
    base = mix(base, r1 > 0.87 ? base * 1.16 : base * 0.86, peb * near1);
  }
  if (dirt > 0.5) base = mix(base * 0.86, base * 0.97, smoothstep(0.35, 0.65, sp.r));
  if (wood > 0.5) {
    float k = s / 0.95, id = floor(k), f = fract(k), h = fract(sin(id * 12.99) * 43758.5);
    base = mix(uPlank, uPlank2, h * 0.85); float fade = clamp(1.0 - vD / 90.0, 0.0, 1.0);
    base *= 1.0 - 0.38 * fade * (1.0 - smoothstep(0.0, 0.07 + as * 0.6, min(f, 1.0 - f))); base *= 0.96 + 0.08 * texture2D(uSpeck, vec2(lat * 0.05 + h, s * 0.6)).r;
    float nail = 1.0 - smoothstep(0.05, 0.1, length(vec2(abs(lat) - half_ + 0.9, (f - 0.5) * 0.95))); base = mix(base, base * 0.6, nail * fade);
  }
  if (dirt < 0.5) {
    float edge = band(abs(lat) - (half_ - 0.55), 0.13, al), dash = band(lat, 0.15, al) * smoothstep(0.0, as, 0.25 - abs(fract(s / 9.0) - 0.5)) * (1.0 - wood);
    base = mix(base, uLine, max(edge * (1.0 - wood * 0.6), dash * (1.0 - ice)) * (uStyle > 3.5 ? 0.9 : 0.85));
    float near0 = min(s, uLen - s);
    if (near0 < 1.8 && wood < 0.5) { float sg = s < 10.0 ? s : s - uLen; vec2 c = floor(vec2(lat / 0.9, (sg + 1.8) / 0.9)); base = mod(c.x + c.y, 2.0) < 0.5 ? vec3(0.99) : vec3(0.24, 0.17, 0.27); }
  }
  base *= 1.0 - 0.13 * smoothstep(half_ - 1.3, half_, abs(lat)) * (1.0 - glow); base += ripple(vW.xz, uTime) * 0.7;
  vec3 v = normalize(cameraPosition - vW); float pool = 0.0;
  if (uRain > 0.5) { // wet road, puddles and the rings the drops make
    float q = texture2D(uSpeck, vW.xz * 0.017 + 0.4).r * 0.7 + texture2D(uSpeck, vW.zx * 0.05).r * 0.3; pool = smoothstep(0.56, 0.6, q) * (1.0 - glow); base *= mix(0.84, 0.62, pool);
    vec2 g = vW.xz * 0.9, id = floor(g); float r = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5), k = fract(uTime * 1.3 + r * 7.0), e = length(fract(g) - 0.5 - (vec2(r, fract(r * 9.1)) - 0.5) * 0.4);
    base += smoothstep(0.05, 0.0, abs(e - k * 0.34)) * (1.0 - k) * 0.35 * clamp(1.0 - vD / 42.0, 0.0, 1.0);
  }
  vec3 lit = light(base, normalize(vN), v, glow, gloss) + lamp(base, vW) * (1.0 - glow);
  if (uRain > 0.5) { float f = pow(1.0 - max(v.y, 0.0), 3.0); lit = mix(lit, uMirror + uLight * pow(max(dot(reflect(-v, vec3(0.0, 1.0, 0.0)), uSun), 0.0), 24.0) * 0.5, clamp(f * 0.5 + pool * 0.34, 0.0, 0.75)); }
  gl_FragColor = vec4(fog(lit, vD), 1.0);
}`, { uMirror: col(t.sky[1]), uSpeck: { value: speckles() }, uRoad: col(t.road), uRoad2: col(t.road2), uLine: col(t.line), uPlank: col(t.plank[0]), uPlank2: col(t.plank[1]), uStyle: { value: t.style }, uLen: { value: len } });
const col = (hex: string): IUniform => { const u = { value: new Color() }; setColor(u, hex); return u; };

const waterMaterial = (t: Theme) => plainMaterial(/* glsl */ `
attribute float deep; varying vec3 vW; varying float vD, vDeep;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); w.y += sin(w.x * 0.18 + uTime * 1.3) * 0.09 + sin(w.z * 0.23 - uTime) * 0.08; vDeep = deep; vW = w.xyz; vec4 q = viewMatrix * bend(w); vD = -q.z; gl_Position = projectionMatrix * q; }`, /* glsl */ `
varying vec3 vW; varying float vD, vDeep; uniform vec3 uDeep, uShallow, uFoam; uniform sampler2D uSpeck; uniform float uTime;
void main() {
  float a = texture2D(uSpeck, vW.xz * 0.022 + vec2(uTime * 0.012, uTime * 0.007)).r, b = texture2D(uSpeck, vW.zx * 0.03 - vec2(uTime * 0.01, 0.0)).r, n = a + b - 1.0;
  vec3 c = mix(uShallow, uDeep, smoothstep(0.1, 2.6, vDeep));
  float line = smoothstep(0.035, 0.0, abs(n - 0.03)) * clamp(1.0 - vD / 160.0, 0.0, 1.0); c = mix(c, uFoam, line * 0.42);
  float edge = vDeep + n * 0.5 + sin(uTime * 1.1 + vW.x * 0.1) * 0.12; c = mix(c, uFoam, smoothstep(0.42, 0.3, edge) * 0.85 + band2(edge - 0.8) * 0.4);
  vec3 v = normalize(cameraPosition - vW); float sp = pow(max(dot(normalize(vec3(n * 0.5, 1.0, (a - b) * 0.5)), normalize(uSun + v)), 0.0), 60.0); c += uLight * sp * 0.35;
  gl_FragColor = vec4(fog(c, vD), 1.0);
}`.replace('void main() {\n  float a', 'float band2(float d) { return smoothstep(0.1, 0.03, abs(d)); }\nvoid main() {\n  float a'), { uSpeck: { value: speckles() }, uDeep: col(t.water![0]), uShallow: col(t.water![1]), uFoam: col(t.water![2]) });

const skyMaterial = (t: Theme) => { const m = plainMaterial(/* glsl */ `
varying vec3 vP; void main() { vP = position; vec4 q = viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = (projectionMatrix * q).xyww; }`, /* glsl */ `
varying vec3 vP; uniform vec3 uTop, uMid, uLow; uniform float uStars, uTime;
void main() {
  vec3 d = normalize(vP); float h = d.y + 0.06;
  vec3 c = mix(uLow, uMid, smoothstep(-0.02, 0.24, h)); c = mix(c, uTop, smoothstep(0.2, 0.75, h));
  float s = max(dot(d, uSun), 0.0); c += uLight * (pow(s, 5.0) * 0.12 + smoothstep(0.9965, 0.998, s) * 0.8 * (1.0 - uStars) + pow(s, 60.0) * 0.25);
  if (uStars > 0.5) { vec2 g = vec2(atan(d.x, d.z) * 26.0, d.y * 34.0), id = floor(g); float r = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5); vec2 o = fract(g) - 0.5 + (r - 0.5) * 0.5; float tw = 0.6 + 0.4 * sin(uTime * 2.0 + r * 60.0); c += step(0.72, r) * smoothstep(0.13 * r, 0.0, length(o)) * tw * smoothstep(0.02, 0.3, h); }
  gl_FragColor = vec4(c, 1.0);
}`, { uTop: col(t.sky[0]), uMid: col(t.sky[1]), uLow: col(t.sky[2]), uStars: { value: t.stars ? 1 : 0 } }); m.side = BackSide; m.depthWrite = false; m.depthTest = true; return m; };

const haloMaterial = () => { const m = plainMaterial(/* glsl */ `
attribute vec4 color; attribute vec3 spot; varying vec2 vU; varying vec3 vC; varying float vD;
void main() { vec4 q = viewMatrix * bend(modelMatrix * vec4(position, 1.0)); q.xy += spot.xy * spot.z * (0.94 + 0.06 * sin(uTime * 3.0 + position.x)); q.z += spot.z * 0.3; vU = spot.xy; vC = color.rgb; vD = -q.z; gl_Position = projectionMatrix * q; }`, /* glsl */ `
varying vec2 vU; varying vec3 vC; varying float vD; void main() { float a = max(0.0, 1.0 - length(vU)); gl_FragColor = vec4(vC * (a * a * 0.62) * clamp(1.0 - vD / 240.0, 0.0, 1.0), 1.0); }`, {}, { transparent: true }); m.blending = AdditiveBlending; m.depthWrite = false; return m; };

export const shadowMaterial = () => { const m = plainMaterial(/* glsl */ `
attribute vec2 spot; varying vec2 vU; varying float vD; void main() { vU = spot; vec4 q = viewMatrix * bend(modelMatrix * vec4(position, 1.0)); vD = -q.z; gl_Position = projectionMatrix * q; }`, /* glsl */ `
varying vec2 vU; varying float vD; void main() { float a = 1.0 - smoothstep(0.35, 1.0, length(vU)); gl_FragColor = vec4(uShade * 0.34, a * 0.3 * clamp(1.0 - vD / 170.0, 0.0, 1.0)); }`, {}, { transparent: true }); m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; return m; };

/** Streaks that fall around the camera and come back at the top. */
function rainMesh() {
  const n = 420, p = new Float32Array(n * 6), e = new Float32Array(n * 2), r = new Rng(3);
  for (let i = 0; i < n; i++) { const a = [r.next(), r.next(), r.next()]; p.set([...a, ...a], i * 6); e[i * 2 + 1] = 1; }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('end', new BufferAttribute(e, 1));
  const m = plainMaterial(/* glsl */ `
attribute float end; varying float vA;
void main() { vec3 box = vec3(34.0, 15.0, 34.0), p = position * box; p.y -= uTime * (24.0 + position.x * 9.0); p.x += uTime * 2.0; p = mod(p - cameraPosition, box) - box * 0.5; p += vec3(-0.07, 0.85, 0.0) * end; vA = (1.0 - end * 0.8) * smoothstep(1.5, 4.0, length(p.xz)); gl_Position = projectionMatrix * viewMatrix * vec4(p + cameraPosition, 1.0); }`, /* glsl */ `
varying float vA; void main() { gl_FragColor = vec4(0.88, 0.94, 1.0, 0.42 * vA); }`, {}, { transparent: true });
  m.depthWrite = false; const mesh = new LineSegments(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; return { mesh, m };
}

const padMaterial = () => plainMaterial(/* glsl */ `
attribute vec2 spot; varying vec2 vU; varying float vD; void main() { vU = spot; vec4 q = viewMatrix * bend(modelMatrix * vec4(position, 1.0)); vD = -q.z; gl_Position = projectionMatrix * q; }`, /* glsl */ `
varying vec2 vU; varying float vD; uniform float uTime;
void main() {
  float r = max(abs(vU.x), abs(vU.y)), k = fract((vU.y * 0.5 + 0.5 - abs(vU.x) * 0.36) * 2.4 - uTime * 2.2), a = smoothstep(0.32, 0.42, k) * smoothstep(0.98, 0.88, k);
  vec3 c = mix(vec3(1.0, 0.45, 0.42), vec3(1.0, 0.93, 0.5), a); c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.84, 0.88, r));
  gl_FragColor = vec4(fog(c, vD), 1.0);
}`);

export interface Moving { mesh: Mesh; kind: 'wheel' | 'spin' | 'bob' | 'beam' | 'hop'; speed: number; y: number; phase: number }
export interface World { group: Group; theme: Theme; update(time: number, cam: Vector3): void; dispose(): void; terrain: Terrain | null; triangles: number }

export function applyTheme(t: Theme, mirror = false) {
  setColor(world.uLight, t.light); setColor(world.uShade, t.shade); setColor(world.uBounce, t.bounce); setColor(world.uFog, t.fog);
  world.uWet.value = t.wet ? 1 : 0; world.uRain.value = t.rain ? 1 : 0; world.uFogNear.value = t.fogNear; world.uFogFar.value = t.fogFar; (world.uSun.value as Vector3).set(t.sun[0] * (mirror ? -1 : 1), t.sun[1], t.sun[2]).normalize();
}

export function buildWorld(t: Track, light: Sky = 'tag'): World {
  const theme = themeOf(t.def.theme, light), place = PLACES[t.def.id], group = new Group(), m = t.mirror ? -1 : 1, rng = new Rng(11), main = t.main;
  applyTheme(theme, t.mirror);
  const sky = t.def.theme === 'sterne', terrain = sky ? null : new Terrain(t, place, place.marks.filter(([w]) => MARKS[w].room).map(([w, x, z, , s]) => [x * m, z, MARKS[w].room * s * (w === 'haeuser' ? 1.25 : 0.9)])), level = place.water ?? -1e3, moving: Moving[] = [], halos = new Sheet(), shades = new Sheet();
  const clay = clayMaterial({ gloss: 0 }), shiny = clayMaterial({ gloss: 0.35 }), materials = new Set<ShaderMaterial>([clay, shiny]);
  let triangles = 0;
  const put = (g: BufferGeometry, mat: ShaderMaterial, pos?: V3) => { materials.add(mat); const mesh = new Mesh(g, mat); if (pos) mesh.position.set(...pos); group.add(mesh); triangles += (g.index?.count ?? 0) / 3; return mesh; };

  /* helpers around the roads */
  const at0 = { s: 0, lat: 0 };
  const inside = (x: number, z: number, y: number, skip: Path | null, margin: number) => t.paths.some((p) => { if (p === skip) return false; for (let i = 0; i < p.n; i++) if ((p.x[i] - x) ** 2 + (p.z[i] - z) ** 2 < (p.half[i] + margin) ** 2 && abs(p.y[i] - y) < 4) return true; return false; });
  const land = (x: number, z: number) => (terrain ? terrain.at(x, z) : -60);
  const halo = (p: V3, color: string, size: number) => { const c = rgb(color), b = halos.n; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) halos.vert(p[0], p[1], p[2], [0, 1, 0], c, [u, v, size]); halos.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const shade = (x: number, z: number, r: number) => { if (!terrain) return; const s = world.uSun.value as Vector3, ox = -s.x * r * 0.7, oz = -s.z * r * 0.7, b = shades.n; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + ox + u * r, Z = z + oz + v * r; shades.vert(X, terrain.at(X, Z) + 0.16, Z, [0, 1, 0], [0, 0, 0], [u, v]); } shades.i.push(b, b + 2, b + 1, b, b + 3, b + 2); };

  /* ---------------------------------------------------- roads */
  const groundAt = (x: number, z: number, h: number, steep: number) => {
    const g = theme.ground, k = patches(x * 0.03, z * 0.03, 9), beach = t.def.theme === 'strand' || t.def.theme === 'hafen';
    let c = mixHex(g[0], g[1], smooth(0.35, 0.65, k));
    if (beach) c = mixHex(c, g[2], smooth(0.45, 0.65, patches(x * 0.022, z * 0.022, 4)) * smooth(level + 2.2, level + 4.2, h)); else c = mixHex(c, g[2], smooth(0.55, 0.85, patches(x * 0.06, z * 0.06, 2)) * 0.8);
    if (level > -99) c = mixHex(theme.shore, c, smooth(level + 0.5, level + 1.7, h));
    return mixHex(c, theme.cliff, smooth(0.62, 1.05, steep));
  };
  const surface = roadMaterial(theme, main.len), soil = groundMaterial();
  for (const p of t.paths) {
    const road = new Sheet(), strip = new Sheet(); let extra = new Clay(); extra.detail = 0.6;
    const isMain = p === main, count = p.closed ? p.n + 1 : p.n, normal = (i: number, side = 0): V3 => { const a = p.a[i], pitch = (p.y[p.idx(i + 1)] - p.y[p.idx(i - 1)]) / (2 * p.ds), b = p.bank[i] + side; const n: V3 = [-sin(a) * pitch + cos(a) * b, 1, -cos(a) * pitch - sin(a) * b], l = hypot(...n); return [n[0] / l, n[1] / l, n[2] / l]; };
    const spot = (i: number, lat: number): [number, number] => [p.x[i] - cos(p.a[i]) * lat, p.z[i] + sin(p.a[i]) * lat], high = (i: number, lat: number) => p.y[i] + p.bank[i] * clamp(lat, -p.half[i], p.half[i]);
    let last: number[] | null = null, lastStrip: (number[] | null)[] | null = null;
    for (let q = 0; q < count; q++) {
      const i = q % p.n, s = q * p.ds, f = p.flags[i], deck = (f & (BRIDGE | GAP)) !== 0, h = p.half[i], wide = deck ? h + p.shoulder[i] : h;
      const kind = !isMain ? (f & BRIDGE ? 1 : p.rough ? 3 : 0) : f & 4 ? 2 : deck && theme.style !== 4 ? 1 : 0;
      const row = f & GAP ? null : [-1, -0.5, 0, 0.5, 1].map((u) => {
        const lat = u * wide, [x, z] = spot(i, lat);
        // Side roads lie above the verge of the main road, but below its surface.
        let y = high(i, lat); if (!isMain) { main.project(x, z, main.wrapS(lerp(p.from, p.to, i / p.n)), at0); const over = abs(at0.lat) - main.sample(main.half, at0.s) - main.sample(main.shoulder, at0.s); y = insideMain(x, z) ? main.height(at0.s, at0.lat) - 0.12 : lerp(main.height(at0.s, at0.lat) + 0.07, y + 0.05, smooth(0, 5, over)); }
        return road.vert(x, y, z, normal(i), [255, 255, 255], [lat, s, h, kind]);
      });
      if (row && last) for (let k = 0; k < 4; k++) road.i.push(last[k], row[k + 1], row[k], last[k], last[k + 1], row[k + 1]);
      last = row;
      // Verge and slope down to the land.
      const rows = deck || !terrain ? null : [-1, 1].map((sd) => {
        if (!isMain && [h, h + p.shoulder[i] + 1].some((lat) => insideMain(...spot(i, lat * sd), 0.5))) return null;
        const e = h + p.shoulder[i], curve = p.curve[i] * sd, reach = curve > 0.001 ? clamp((1 / curve - e) * 0.75, 0.4, 7) : 7, out: number[] = [];
        for (const [lat, drop] of [[h, 0], [e, 0], [e + reach * 0.35, 0.35], [e + reach, 1]] as const) {
          const [x, z] = spot(i, lat * sd), y0 = high(i, lat * sd), y = drop === 0 ? y0 : drop < 1 ? min(y0, lerp(y0, land(x, z), 0.35)) : min(y0 - 0.5, land(x, z) - 0.5);
          out.push(strip.vert(x, y - (isMain ? 0 : 0.03), z, normal(i, drop ? -0.5 * sd * (y0 - y > 1 ? 1.4 : 0.6) : 0), rgb(groundAt(x, z, y0, drop ? (y0 - land(x, z)) / 9 : 0))));
        }
        return out;
      });
      if (rows && lastStrip) rows.forEach((r, k) => { const o = lastStrip![k]; if (r && o) for (let v = 0; v < 3; v++) if (k) strip.i.push(o[v], o[v + 1], r[v + 1], o[v], r[v + 1], r[v]); else strip.i.push(o[v], r[v + 1], o[v + 1], o[v], r[v], r[v + 1]); });
      lastStrip = rows;
      if (q === p.n) break;
      if (i % 40 === 39 && !extra.empty) { put(extra.build(), shiny); extra = new Clay(); extra.detail = 0.6; }
      /* kerbs, railings, decks */
      const j = p.idx(i + 1), len = hypot(p.x[j] - p.x[i], p.z[j] - p.z[i]), yaw = Math.atan2(p.x[j] - p.x[i], p.z[j] - p.z[i]), climb = -Math.atan2(p.y[j] - p.y[i], len);
      for (const sd of [-1, 1]) {
        const at = (lat: number): V3 => { const [x, z] = spot(i, lat * sd); return [x, high(i, lat * sd), z]; };
        if (isMain && !deck && theme.style !== 4 && !(f & TUNNEL)) { const k = at(h + 0.28); if (!inside(k[0], k[2], k[1], p, 0.3)) extra.at(k, () => extra.box(0.62, 0.26, len * 1.06, theme.curb[floor(i / 2) % 2], [0, 0.03, len / 2], undefined, 0.09), [climb, yaw, 0]); }
        if (i % 2 === 0 && !(f & (GAP | OPEN | TUNNEL)) && !(p.flags[p.idx(i + 2)] & (GAP | TUNNEL)) && (p.closed || (i > 3 && i < p.n - 4))) {
          const e = h + p.shoulder[i] + 0.4, a = at(e), j2 = p.idx(i + 2), [bx, bz] = [p.x[j2] - cos(p.a[j2]) * (p.half[j2] + p.shoulder[j2] + 0.4) * sd, p.z[j2] + sin(p.a[j2]) * (p.half[j2] + p.shoulder[j2] + 0.4) * sd], by = p.y[j2] + p.bank[j2] * p.half[j2] * sd, L = hypot(bx - a[0], bz - a[2]);
          if (!inside(a[0], a[2], a[1], p, 0.8) && !inside(bx, bz, by, p, 0.8)) {
            extra.at(a, () => FENCES[t.def.theme](extra, i / 2, L), [-Math.atan2(by - a[1], L), Math.atan2(bx - a[0], bz - a[2]), 0]);
            const lamp = FENCE_LAMPS[t.def.theme]; if (!lamp && theme.dark && (i / 2) % 5 === 0) { extra.at([a[0], a[1], a[2]], () => { extra.tube(0.08, 0.06, 1.9, theme.plank[1], [0, 0, 0], undefined, 5); extra.glow = 1; extra.ball([0.3, 0.36, 0.3], (i / 2) % 10 ? '#ffd27a' : '#ff9f8a', [0, 2.1, 0]); extra.glow = 0; }); halo([a[0], a[1] + 2.1, a[2]], '#ffb860', 2.4); }
            if (lamp && (i / 2) % lamp[0] === (t.def.theme === 'wald' ? 3 : t.def.theme === 'vulkan' ? 2 : 0)) halo([a[0], a[1] + lamp[1], a[2]], lamp[2], t.def.theme === 'laternen' ? 2.6 : 1.3);
          }
        }
        if (deck && !(f & GAP)) extra.at(at(wide), () => { extra.box(0.5, 0.75, len * 1.05, theme.style === 4 ? '#ffd76e' : theme.plank[1], [0, -0.3, len / 2], undefined, 0.12); }, [climb, yaw, 0]);
      }
      if (deck && !(f & GAP)) {
        extra.at([p.x[i], p.y[i] - 0.75, p.z[i]], () => extra.box(wide * 1.96, 0.3, len * 1.02, theme.style === 4 ? '#8f7fe8' : theme.plank[1], [0, 0, len / 2], undefined, 0.05), [climb, yaw, -p.bank[i]]);
        if (i % 6 === 0 && !sky) for (const sd of [-1, 1]) { const [x, z] = spot(i, (wide - 0.8) * sd), b = max(land(x, z), level - 4) - 1, top = p.y[i] - 0.5; if (top - b > 0.8 && !inside(x, z, b + 1, p, 1.6)) extra.tube(0.55, 0.45, top - b, mixHex(theme.plank[1], '#5a4058', 0.25), [x, b, z], undefined, 8); }
      }
      if (f & TUNNEL && i % 1 === 0) {
        const R = wide + p.shoulder[i] + 0.5, N = 9, hole = theme.tunnel ?? ['#584a80', '#7a68a8', '#e2566a', '#ffc070'], edge = !(p.flags[p.idx(i - 1)] & TUNNEL) || !(p.flags[p.idx(i + 1)] & TUNNEL);
        extra.at([p.x[i], p.y[i], p.z[i]], () => { for (let k = 0; k <= N; k++) { const a = (k / N) * PI, c = -cos(a) * R, y = sin(a) * 7.6; extra.box(R * PI / N * 1.12, edge ? 1.5 : 0.8, len * 1.12, edge ? hole[2] : hole[(k + (i >> 1)) % 2], [c, y, len / 2], [0, 0, PI / 2 - a], 0.12); } }, [climb, yaw, 0]);
        if (i % 5 === 0) halo([p.x[i], p.y[i] + 6, p.z[i]], hole[3], 5);
      }
    }
    put(road.geometry(['road', 4]), surface);
    if (strip.n) put(strip.geometry(), soil);
    if (!extra.empty) put(extra.build(), shiny);
  }
  function insideMain(x: number, z: number, more = 0.1) { for (let i = 0; i < main.n; i++) if ((main.x[i] - x) ** 2 + (main.z[i] - z) ** 2 < (main.half[i] + more) ** 2) return true; return false; }

  /* ramps and arrows */
  const boosts = new Sheet(), wedge = new Clay();
  for (const r of main.ramps) {
    const steps = 6, w = min(r.w, main.sample(main.half, r.s) - 0.1), L = RAMP_LEN / steps, up = Math.atan2(RAMP_HIGH, RAMP_LEN), n: V3 = [0, cos(up), -sin(up)];
    for (let k = 0; k < steps; k++) {
      const p = main.place(r.s + k * L, r.lat), q = main.place(r.s + (k + 1) * L, r.lat), y0 = (k / steps) * RAMP_HIGH + 0.04, y1 = y0 + RAMP_HIGH / steps, drop = q.y - p.y, W = w - 0.25;
      wedge.at([p.x, p.y, p.z], () => {
        wedge.mesh({ p: [-W, y0, 0, W, y0, 0, W, y1 + drop, L * 1.02, -W, y1 + drop, L * 1.02], n: [...n, ...n, ...n, ...n], i: [0, 2, 1, 0, 3, 2] }, k % 2 ? theme.curb[0] : theme.curb[1]);
        wedge.both((sd) => wedge.box(0.5, y1 + 0.55, L * 1.04, theme.plank[k % 2], [w * sd, y1 / 2 - 0.12, L / 2], [-up, 0, 0], 0.1));
        if (k === steps - 1) wedge.box(w * 2, y1, 0.2, theme.plank[1], [0, y1 / 2 - 0.05, L + 0.02]);
      }, [0, p.a, 0]);
    }
  }
  for (const q of t.pads) { const b = boosts.n; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = main.place(q.s + v * 2.6, q.lat - u * 1.9); boosts.vert(p.x, p.y + 0.09, p.z, [0, 1, 0], [255, 255, 255], [u, v]); } boosts.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  if (!wedge.empty) put(wedge.build(), shiny);
  if (boosts.n) { const pad = padMaterial(); pad.side = 2; put(boosts.geometry(['spot', 2]), pad); }

  /* start arch */
  const arch = new Clay(); arch.detail = 0.9;
  { const p = main.place(0, 0), R = main.half[0] + main.shoulder[0] + 0.9; arch.at([p.x, p.y, p.z], () => {
    if (t.def.theme === 'laternen') { arch.both((s) => { arch.tube(0.6, 0.48, 11.6, '#d0485c', [R * s, -1, 0]); arch.tube(0.8, 0.75, 1.4, '#4b4a86', [R * s, -1, 0]); }); arch.pipe([[-R - 2.4, 11.6, 0], [-R, 10.8, 0], [0, 10.5, 0], [R, 10.8, 0], [R + 2.4, 11.6, 0]], 0.62, '#d0485c'); arch.pipe([[-R - 2.6, 12.3, 0], [-R, 11.5, 0], [0, 11.2, 0], [R, 11.5, 0], [R + 2.6, 12.3, 0]], 0.42, '#4b4a86'); arch.box(R * 2, 0.6, 0.6, '#d0485c', [0, 7.7, 0]); }
    else { arch.both((s) => { arch.tube(0.62, 0.5, 10.4, theme.curb[0], [R * s, -1, 0]); for (let k = 0; k < 5; k++) arch.ring(0.56, 0.16, theme.curb[1], [R * s, 0.6 + k * 1.8, 0]); arch.ball(0.8, theme.curb[1], [R * s, 9.9, 0]); }); }
    const W = R * 2 - 0.4, n = Math.round(W / 0.95); for (let y = 0; y < 2; y++) for (let k = 0; k < n; k++) arch.box(W / n * 1.01, 0.95, 0.3, (k + y) % 2 ? '#fffaf0' : '#47354f', [-W / 2 + (k + 0.5) * W / n, 9.2 - y * 0.93, 0], undefined, 0.05);
    arch.at([0, 8.75, 0], () => { arch.both((s) => { arch.ball([1.5, 1.5, 0.45], theme.curb[0], [0, 0, 0]); arch.at([0, 0, 0.42 * s], () => { arch.ball([0.58, 0.48, 0.14], '#fffaf0', [0, -0.35, 0]); for (const [x, y] of [[-0.72, 0.1], [-0.26, 0.5], [0.26, 0.5], [0.72, 0.1]]) arch.ball([0.21, 0.26, 0.12], '#fffaf0', [x, y, 0]); }); }); });
  }, [0, p.a, 0]); }
  put(arch.build(), shiny);

  /* grandstands around the start, wherever there is room next to the road */
  const stands: { x: number; z: number }[] = [];
  {
    const wood = new Clay(); wood.detail = 0.8; const fans = [0, 1, 2].map(() => { const c = new Clay(); c.detail = 0.4; return c; }), start = main.place(0, 0);
    for (const s0 of [14, 26, -12, 38, -24, -36, 50]) for (const sd of [1, -1]) {
      if (stands.length >= 4) break;
      const s = main.wrapS(s0), edge = main.sample(main.half, s) + main.sample(main.shoulder, s), p = main.place(s, 0), out = Math.atan2(-cos(p.a) * sd, sin(p.a) * sd), [dx, dz] = [sin(out), cos(out)], front = edge + 1.7;
      const corner = (along: number, deep: number): [number, number] => [p.x + dx * (front + deep) + cos(out) * along, p.z + dz * (front + deep) - sin(out) * along], spots = [-6, 0, 6].flatMap((u) => [0, 2.8, 5.8].map((v) => corner(u, v))), [cx, cz] = corner(0, 2.7), y = p.y - 0.15;
      if (spots.some(([x, z]) => inside(x, z, y, null, 1.3) || (terrain && (land(x, z) > y + 0.7 || land(x, z) < max(y - 7, level + 0.2)))) || stands.some((o) => hypot(o.x - cx, o.z - cz) < 11.5) || place.marks.some(([w, a, b, , q]) => hypot(a * m - cx, b - cz) < (MARKS[w].room ?? 0) * q + 7 && !MARKS[w].float)) continue;
      const low = terrain ? min(...spots.map(([x, z]) => land(x, z))) : y - 0.4;
      stands.push({ x: cx, z: cz }); const at = corner(0, 0), turn: V3 = [0, out, 0];
      wood.at([at[0], y, at[1]], () => { buildStand(wood, theme.curb[0], theme.curb[1], theme.plank, max(0.2, y - low + 0.4), !!theme.dark); if (sky) for (let i = 0; i < 5; i++) wood.ball([2.9, 1.3, 2.6], mixHex(theme.clouds, theme.cloudShade, i % 2 ? 0.4 : 0), [(i - 2) * 2.5, -1.1, 2.6 + (i % 2) * 0.8], undefined, 0.7); }, turn);
      for (let r = 0; r < ROWS; r++) for (let n = 0; n < SEATS; n++) { if (rng.next() < 0.1) continue; const c = fans[floor(rng.next() * 3)]; c.at([at[0] - start.x, y - start.y, at[1] - start.z], () => c.at(seat(r, n), () => buildFan(c, () => rng.next()), [0, rng.range(-0.3, 0.3), 0]), turn); }
      if (theme.dark) for (const u of [-3, 3]) { const [x, z] = corner(u, 0.4); halo([x, y + 4.3, z], '#ffb860', 4); }
      shade(cx, cz, 5.5);
    }
    if (!wood.empty) put(wood.build(), shiny);
    fans.forEach((c, i) => { if (!c.empty) moving.push({ mesh: put(c.build(), clay, [start.x, start.y, start.z]), kind: 'hop', speed: 5.4 + i * 1.3, y: start.y, phase: i * 2 }); });
  }

  /* ---------------------------------------------------- land */
  const tiles = new Map<string, Clay>(), tile = (x: number, z: number) => { const k = `${floor(x / TILE)},${floor(z / TILE)}`; let c = tiles.get(k); if (!c) tiles.set(k, (c = new Clay())); return c; };
  if (terrain) {
    const { nx, nz, cell, x0, z0, h } = terrain, T = 16;
    for (let tj = 0; tj < nz - 1; tj += T) for (let ti = 0; ti < nx - 1; ti += T) {
      const g = new Sheet(), w = min(T, nx - 1 - ti), d = min(T, nz - 1 - tj);
      for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) { const a = ti + i, b = tj + j, k = b * nx + a, sx = (h[k + (a < nx - 1 ? 1 : 0)] - h[k - (a ? 1 : 0)]) / (cell * 2), sz = (h[k + (b < nz - 1 ? nx : 0)] - h[k - (b ? nx : 0)]) / (cell * 2), l = hypot(sx, 1, sz), x = x0 + a * cell, z = z0 + b * cell; g.vert(x, h[k], z, [-sx / l, 1 / l, -sz / l], rgb(groundAt(x, z, h[k], hypot(sx, sz)))); }
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; g.i.push(a, b, a + 1, b, b + 1, a + 1); }
      put(g.geometry(), soil);
    }
    if (place.water !== undefined && theme.water) {
      const g = new Sheet(), id = new Map<number, number>(), v = (a: number, b: number) => { const k = b * nx + a; let q = id.get(k); if (q === undefined) id.set(k, (q = g.vert(x0 + a * cell, level, z0 + b * cell, [0, 1, 0], [255, 255, 255], [level - h[k]]))); return q; };
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; if (min(h[k], h[k + 1], h[k + nx], h[k + nx + 1]) > level + 0.35) continue; const [a, b, c, d] = [v(i, j), v(i + 1, j), v(i, j + 1), v(i + 1, j + 1)]; g.i.push(a, c, b, c, d, b); }
      // Open sea around the map.
      if (place.low !== undefined && place.low < level || place.sea) { const X = [x0 - 500, x0, x0 + (nx - 1) * cell, x0 + (nx - 1) * cell + 500], Z = [z0 - 500, z0, z0 + (nz - 1) * cell, z0 + (nz - 1) * cell + 500], S = 10; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { if (a === 1 && b === 1) continue; const base = g.n; for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) g.vert(lerp(X[a], X[a + 1], i / S), level - 0.05, lerp(Z[b], Z[b + 1], j / S), [0, 1, 0], [255, 255, 255], [4]); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = base + j * (S + 1) + i; g.i.push(k, k + S + 1, k + 1, k + S + 1, k + S + 2, k + 1); } } }
      if (g.i.length) put(g.geometry(['deep', 1]), waterMaterial(theme));
    }
  }

  /* landmarks */
  for (const [what, mx, mz, turn, size] of place.marks) {
    if (what === 'tor') continue;
    const L = MARKS[what], x = mx * m, z = mz, afloat = what === 'schiff' || what === 'wal', base = afloat ? level : max(land(x, z), sky ? main.sample(main.y, 0) - 12 : -50), y = (L.float ? (sky ? lerp(6, 34, hash2(mx, mz)) - 6 + (what === 'mond' ? 60 : 0) : base + L.float) : base - 0.3), c = tile(x, z), yaw = turn * m;
    c.detail = 0.8; const from = c.size; c.at([x, y, z], () => L.still(c), [0, yaw, 0], size); if (!L.float) c.ground(y, y + 5, 0.25, from);
    for (const [p, color, s] of L.lamps ?? []) halo([x + (p[0] * cos(yaw) + p[2] * sin(yaw)) * size, y + p[1] * size, z + (-p[0] * sin(yaw) + p[2] * cos(yaw)) * size], color, s * size);
    if (L.move) {
      const k = new Clay(), v = L.move; k.detail = 0.8; v.build(k);
      let mat = clay; if (v.kind === 'beam') { mat = clayMaterial({ alpha: true, double: true }); mat.uniforms.uAlpha.value = 0.13; mat.depthWrite = false; materials.add(mat); }
      const mesh = put(k.build(), mat, [x + (v.at[0] * cos(yaw) + v.at[2] * sin(yaw)) * size, y + v.at[1] * size, z + (-v.at[0] * sin(yaw) + v.at[2] * cos(yaw)) * size]);
      mesh.scale.setScalar(size); mesh.rotation.y = yaw; moving.push({ mesh, kind: v.kind, speed: v.speed, y: mesh.position.y, phase: hash2(mx, mz) * 6 });
    }
    if (L.room) shade(x, z, L.room * 0.85 * size);
  }

  /* plants */
  const plants = PLANTS[t.def.theme], STEPW = 6.4;
  if (terrain) {
    for (let z = terrain.z0 + 20; z < terrain.z0 + (terrain.nz - 1) * terrain.cell - 20; z += STEPW) for (let x = terrain.x0 + 20; x < terrain.x0 + (terrain.nx - 1) * terrain.cell - 20; x += STEPW) {
      const px = x + (rng.next() - 0.5) * 5, pz = z + (rng.next() - 0.5) * 5, away = terrain.free(px, pz), roll = rng.next(), [what, , room] = rng.weighted(plants, (q) => q[1]), turn = rng.range(0, 6.3), size = rng.range(1.1, 1.6);
      if (away < room * 1.3 + 0.8 || away > 78 || roll > (away < 16 ? 0.7 : away < 40 ? 0.36 : 0.2)) continue;
      const y = terrain.at(px, pz); if (y < level + 0.55 || terrain.steep(px, pz) > 0.75 || stands.some((o) => hypot(o.x - px, o.z - pz) < 7.5 + room)) continue;
      if (place.marks.some(([w, a, b, , s]) => MARKS[w].room && hypot(a * m - px, b - pz) < MARKS[w].room * s + room)) continue;
      const c = tile(px, pz), from = c.size; c.detail = (away < 12 ? 0.6 : away < 34 ? 0.46 : 0.36) * ((COARSE as Record<string, number>)[what] ?? 1);
      const big = away > 40 && room > 2 ? 1.5 : 1.1;
      c.at([px, y - 0.12, pz], () => PROPS[what](c, () => rng.next()), [0, turn, 0], size * big); c.ground(y, y + 2, 0.3, from);
      if (away < 60) shade(px, pz, room * 0.95 * size * big);
      if (what === 'laterne' || what === 'lampion' || what === 'steinlampe') halo([px, y + (what === 'steinlampe' ? 1.7 : 2.9) * size * big, pz], '#ffb35e', 3);
    }
  } else for (let i = 0; i < 230; i++) {
    const p = main.place(rng.range(0, main.len), rng.pick([-1, 1]) * rng.range(14, 60)), y = p.y + rng.range(-12, 9), [what] = rng.weighted(plants, (q) => q[1]);
    if (inside(p.x, p.z, y, null, 5) || t.paths[0].x.some((x, k) => hypot(x - p.x, main.z[k] - p.z) < 13 && abs(main.y[k] - y) < 14)) continue;
    const c = tile(p.x, p.z), s = rng.range(0.8, 1.9); c.detail = 0.45; c.at([p.x, y, p.z], () => PROPS[what](c, () => rng.next()), [0, rng.range(0, 6), 0], s);
    if (what === 'stern') halo([p.x, y, p.z], '#ffd070', 3 * s);
  }
  for (const c of tiles.values()) if (!c.empty) put(c.build(), clay);
  if (shades.n) { const s = put(shades.geometry(['spot', 2]), shadowMaterial()); s.renderOrder = 1; }
  if (halos.n) { const s = put(halos.geometry(['spot', 3]), haloMaterial()); s.renderOrder = 5; s.frustumCulled = false; }

  /* sky, hills on the horizon and clouds travel with the camera */
  const dome = put(new SphereGeometry(10, 24, 16), skyMaterial(theme)); dome.frustumCulled = false; dome.renderOrder = -1;
  const back = new Group(), air = clayMaterial(); air.uniforms.uFogNear = { value: 9e4 }; air.uniforms.uFogFar = { value: 1e5 }; air.uniforms.uBend = { value: 0 }; materials.add(air);
  const far = new Clay(); far.detail = 1;
  if (!sky) for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2 + rng.next() * 0.2, R = rng.range(300, 350), w = rng.range(46, 90), hh = rng.range(16, 44) * (place.hills ? 1 : 0.42); if (place.sea && !place.low) continue; if ((place.low ?? 0) < 0 && i % 3) continue; far.ball([w, hh, 30], mixHex(theme.fog, theme.ground[0], 0.28 + rng.next() * 0.16), [sin(a) * R, -14, cos(a) * R], [0, a, 0], 0.5); }
  for (let i = 0; i < 13; i++) { const a = (i / 13) * PI * 2 + rng.next() * 0.3, R = 290, y = rng.range(55, 135), s = rng.range(8, 17); far.at([sin(a) * R, y, cos(a) * R], () => { for (const [u, v, q] of [[-1.75, -0.12, 0.55], [-0.95, 0.12, 0.85], [0, 0.42, 1.12], [1.0, 0.1, 0.8], [1.8, -0.14, 0.5], [0.45, -0.1, 0.9], [-0.5, -0.12, 0.8]]) { const w = q * rng.range(0.88, 1.12); far.ball([s * w, s * w * 0.78, s * 0.5], (_x, yy) => mixHex(theme.cloudShade, theme.clouds, clamp((yy / s + v) * 1.1 + 0.6)), [u * s, v * s, u * 1.3], undefined, 0.6); } }, [0, a, 0]); }
  const backdrop = new Mesh(far.build(), air); backdrop.frustumCulled = false; backdrop.renderOrder = -1; back.add(backdrop); group.add(back); triangles += far.build().index!.count / 3;

  const rain = theme.rain ? rainMesh() : null; if (rain) { group.add(rain.mesh); materials.add(rain.m); }

  // Whatever has faded into the haze is not worth drawing.
  const scenery = group.children.filter((o): o is Mesh => o instanceof Mesh && o.frustumCulled && !!o.geometry.boundingSphere && o.geometry.boundingSphere.radius < 90 && !moving.some((v) => v.mesh === o)), haze = theme.fogNear + (theme.fogFar - theme.fogNear) * 0.86;
  // The bent world hides things a little later than the culling thinks.
  group.traverse((o) => { if (o instanceof Mesh && o.geometry.boundingSphere) (o.geometry.boundingSphere as Sphere).radius += 6; });
  for (const o of group.children) if (!moving.some((v) => v.mesh === o)) { o.updateMatrix(); if (o !== back) o.matrixAutoUpdate = false; }
  return {
    group, theme, terrain, triangles,
    update(time, cam) {
      back.position.set(cam.x, cam.y * 0.9 - 6, cam.z); back.rotation.y = time * 0.002;
      for (const o of scenery) { const { center: c, radius } = o.geometry.boundingSphere as Sphere; o.visible = hypot(c.x - cam.x, c.z - cam.z) - radius < haze; }
      for (const v of moving) {
        const o = v.mesh, a = time * v.speed + v.phase;
        if (v.kind === 'wheel') { o.rotation.order = 'YXZ'; o.rotation.z = a; } else if (v.kind === 'hop') o.position.y = v.y + max(0, sin(a)) ** 2 * 0.34; else if (v.kind === 'bob') { o.position.y = v.y + sin(a) * 0.5; o.rotation.z = sin(a * 0.8) * 0.045; } else o.rotation.y = a;
      }
    },
    dispose() { group.traverse((o) => { if (o instanceof Mesh || o instanceof LineSegments) o.geometry.dispose(); }); materials.forEach((x) => x.dispose()); },
  };
}
