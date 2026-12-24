import * as THREE from 'three';

THREE.ColorManagement.enabled = false;

/** What the `kind` channel of a vertex means. */
export const K = { matte: 0, felt: 1, wood: 2, ice: 3, sand: 4, water: 5, belt: 6, boost: 7, glow: 8, shiny: 9, glass: 10, land: 11, cream: 12, swirl: 13, metal: 14, laser: 15 } as const;
export const LIGHTS = 6;

export interface Mood {
  /** Sky from top to bottom of the screen, and the clouds that drift in it. */
  sky: [string, string]; cloud: string; stars: number;
  /** Multipliers for lit, half-lit and shaded sides. */
  sun: string; half: string; shade: string;
  outline: string;
  /** Direction towards the sun. */
  light: [number, number, number];
}

const NOISE = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float bayer(vec2 p) { ivec2 q = ivec2(p) & 3; int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(m[q.y * 4 + q.x]) + 0.5) / 16.0; }
`;

const VERT = /* glsl */ `
in vec3 tint; in vec4 fx;
out vec3 vPos, vNor, vCol; out vec4 vFx; out vec2 vUv; out vec4 vSun;
uniform mat4 uSun; uniform float uTime;
void main() {
  vec4 p = vec4(position, 1.0); vec3 n = normal;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  vec4 w = modelMatrix * p;
  w.x += fx.z * 0.12 * sin(uTime * 1.7 + w.x * 0.8 + w.z * 0.6) * (0.6 + 0.4 * sin(uTime * 0.7 + w.z));
  vPos = w.xyz; vNor = normalize(mat3(modelMatrix) * n); vCol = tint; vFx = fx; vUv = uv;
  #ifdef USE_INSTANCING_COLOR
    vCol *= instanceColor;
  #endif
  vSun = uSun * w;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
precision highp float; precision highp int;
in vec3 vPos, vNor, vCol; in vec4 vFx; in vec2 vUv; in vec4 vSun;
layout(location = 0) out vec4 oCol; layout(location = 1) out vec4 oNor;
uniform highp sampler2D uShadow; uniform vec3 uLight, uSunC, uHalf, uShade, uFog, uFlash; uniform float uTime, uAlpha, uSide; uniform vec2 uDeep;
uniform vec4 uLamp[${LIGHTS}]; uniform vec3 uLampC[${LIGHTS}];
${NOISE}
float sunlit(vec3 n) {
  vec3 s = vSun.xyz / vSun.w * 0.5 + 0.5;
  if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  float bias = 0.0011 + 0.0016 * (1.0 - clamp(dot(n, uLight), 0.0, 1.0));
  return step(s.z - bias, texture(uShadow, s.xy).r);
}
void main() {
  int kind = int(vFx.x * 255.0 + 0.5); float glow = vFx.w, ao = vFx.y;
  vec3 n = normalize(vNor), c = vCol; vec2 q = vec2(vPos.x * uSide, vPos.z); float edge = 1.0, shine = 0.0, lift = 1.0;
  if (kind == ${K.glass}) { if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) > 0.5 && abs(n.y) < 0.86 && dot(n, vec3(0.0, 0.62, 0.78)) > 0.45) discard; shine = 0.5; }
  if (uAlpha < 0.999 && bayer(gl_FragCoord.xy) > uAlpha) discard;
  if (kind == ${K.felt}) {
    float stripe = step(0.5, fract((q.y + 0.0) / 1.6)); lift = mix(1.0, 1.055, stripe);
    vec2 g = floor(q * 22.0); float h = hash(g); if (h > 0.965) lift *= 1.09; else if (h < 0.03) lift *= 0.93;
    edge = 0.0;
  } else if (kind == ${K.wood}) {
    vec2 u = vUv; float row = floor(u.y / 0.42); lift = 0.95 + 0.1 * hash(vec2(row, 3.0));
    if (fract(u.y / 0.42) < 0.09) lift *= 0.74; else if (hash(vec2(floor(u.x * 5.0), row * 7.0 + floor(fract(u.y / 0.42) * 5.0))) > 0.86) lift *= 0.92;
    edge = 0.0;
  } else if (kind == ${K.ice}) {
    float s = sin((q.x + q.y * 0.6) * 2.2 + noise(q * 0.7) * 5.0); lift = s > 0.86 ? 1.12 : s < -0.93 ? 0.94 : 1.0; if (hash(floor(q * 16.0)) > 0.985) lift = 1.2; edge = 0.0;
  } else if (kind == ${K.sand}) {
    float h = hash(floor(q * 20.0)); lift = h > 0.9 ? 1.07 : h < 0.12 ? 0.9 : 1.0; lift *= 1.0 + 0.05 * step(0.6, sin(q.y * 9.0 + noise(q * 1.6) * 5.0)); edge = 0.0;
  } else if (kind == ${K.cream}) { lift = 1.0 + 0.06 * step(0.3, sin(length(q) * 9.0 + noise(q * 2.0) * 4.0)); edge = 0.0;
  } else if (kind == ${K.land}) {
    float a = noise(q * 0.9) + 0.35 * noise(q * 3.1), h = hash(floor(q * 18.0)); lift = a > 0.84 ? 1.07 : a < 0.45 ? 0.93 : 1.0; if (h > 0.975) lift *= 1.1; else if (h < 0.035) lift *= 0.9; edge = 0.0;
  } else if (kind == ${K.water}) {
    float d = ao * 3.0, t = uTime; vec2 w = q + vec2(sin(t * 0.4 + q.y) * 0.12, t * 0.1);
    float a = noise(w * 1.6 + noise(w * 1.1 + t * 0.12) * 1.6);
    lift = a > 0.66 && a < 0.72 ? 1.2 : a < 0.3 ? 0.94 : 1.0;
    float foam = d + 0.12 * sin(t * 1.3 + noise(q * 1.5) * 7.0);
    if (foam < 0.13 || (foam > 0.3 && foam < 0.38)) { c = mix(c, vec3(1.0), 0.75); lift = 1.0; } else if (foam < 0.75) c = mix(c, vec3(0.75, 1.0, 0.95), 0.28);
    edge = 0.0;
  } else if (kind == ${K.belt}) { float s = fract(vUv.y * 1.6 - uTime * vUv.x * 1.6), k = abs(fract(vUv.y * 0.0) - 0.5); lift = s < 0.22 ? 0.72 : s < 0.3 ? 1.16 : 1.0; edge = 0.0;
  } else if (kind == ${K.boost}) { float s = fract((vUv.y + abs(vUv.x) * 0.75) * 1.5 - uTime * 2.2); c = s < 0.42 ? vec3(1.0, 0.97, 0.72) : c; glow = s < 0.42 ? 0.9 : 0.35; edge = 0.0;
  } else if (kind == ${K.swirl}) { float r = length(vUv), a = atan(vUv.y, vUv.x), s = fract((a / 6.2832) * 3.0 + r * 1.1 + uTime * 0.55); if (s < 0.22 + 0.2 * r) c = mix(c, vec3(1.0), 0.42); if (r > 0.96) discard; if (r > 0.75 && bayer(gl_FragCoord.xy) < (r - 0.75) * 4.4) discard; edge = 0.0;
  } else if (kind == ${K.laser}) { c = mix(c, vec3(1.0), 0.5 + 0.5 * sin(uTime * 30.0 + vPos.x * 9.0 + vPos.y * 7.0)); edge = 0.0;
  } else if (kind == ${K.shiny}) shine = 1.0; else if (kind == ${K.metal}) shine = 0.6;
  // Slopes show thin contour lines, so a player can read them.
  if ((kind == ${K.felt} || kind == ${K.ice}) && n.y < 0.996) { float s = fract(vPos.y / 0.14); if (s < 0.1 + 0.05 * n.y) lift *= 0.9; lift *= 1.0 + 0.35 * clamp(dot(n.xz, uLight.xz), -0.4, 0.4); }
  float nl = dot(n, uLight), sun = nl > 0.05 ? sunlit(n) : 0.0, l = nl * sun;
  vec3 tone = l > 0.42 ? uSunC : l > 0.12 ? uHalf : uShade;
  if (ao < 0.34 && kind != ${K.water}) tone *= mix(0.8, 0.92, step(0.17, ao));
  vec3 lamp = vec3(0.0);
  for (int i = 0; i < ${LIGHTS}; i++) { vec3 d = uLamp[i].xyz - vPos; float r = length(d), k = 1.0 - r / uLamp[i].w; if (k > 0.0) { k *= 0.45 + 0.55 * max(0.0, dot(n, d / max(r, 0.01))); k = floor(k * 4.0 + bayer(gl_FragCoord.xy) * 0.7) / 4.0; lamp += uLampC[i] * k; } }
  tone += lamp;
  vec3 col = c * lift * mix(tone, vec3(1.08), glow);
  if (shine > 0.0) { vec3 h = normalize(uLight + vec3(0.0, 0.62, 0.78)); float s = dot(n, h); if (s > 0.985 && l > 0.1) col = mix(col, vec3(1.0), 0.85 * shine); else if (n.y < -0.2 && dot(n, vec3(0.0, 0.0, 1.0)) > 0.2) col += 0.05 * uSunC; }
  float deep = smoothstep(uDeep.x, uDeep.y, vPos.y); col = mix(col, uFog, deep);
  col = mix(col, vec3(1.0), uFlash.x);
  oCol = vec4(min(col, 1.0), 1.0); oNor = vec4(n * 0.5 + 0.5, (glow > 0.5 ? 0.25 : edge > 0.5 ? 1.0 : 0.5) * (1.0 - deep));
}`;

const DEPTH_VERT = /* glsl */ `
void main() { vec4 p = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    p = instanceMatrix * p;
  #endif
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * p; }`;

const QUAD = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const POST = /* glsl */ `
precision highp float; precision highp int;
uniform sampler2D uCol, uNor; uniform highp sampler2D uDepth; uniform ivec2 uSize; uniform vec2 uShift; uniform float uRange, uTime, uStars, uVignette; uniform vec3 uSky0, uSky1, uCloud, uLine;
layout(location = 0) out vec4 o;
${NOISE}
float dep(ivec2 p) { return texelFetch(uDepth, clamp(p, ivec2(0), uSize - 1), 0).r * uRange; }
vec4 nor(ivec2 p) { return texelFetch(uNor, clamp(p, ivec2(0), uSize - 1), 0); }
vec3 sky(vec2 p) {
  float v = p.y / float(uSize.y), b = bayer(p); vec3 c = mix(uSky1, uSky0, floor(clamp(v, 0.0, 1.0) * 9.0 + b) / 9.0);
  vec2 q = (p + uShift * 0.45) / 58.0;
  float n = noise(q * vec2(0.9, 1.5) + vec2(uTime * 0.03, 0.0)) * 0.65 + noise(q * vec2(2.1, 3.3) + vec2(uTime * 0.05, 4.0)) * 0.35;
  if (uStars > 0.0) { vec2 s = floor((p + uShift * 0.2) / 2.0); float h = hash(s); if (h > 0.9965) c = mix(c, vec3(1.0, 0.97, 0.85), uStars * (0.45 + 0.55 * step(0.0, sin(uTime * 2.0 + h * 9000.0)))); }
  if (n > 0.66) c = mix(c, uCloud, 0.7); else if (n > 0.58) c = mix(c, uCloud, 0.35);
  return c;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); float d = dep(p); vec3 c;
  float dl = dep(p + ivec2(-1, 0)), dr = dep(p + ivec2(1, 0)), du = dep(p + ivec2(0, 1)), dd = dep(p + ivec2(0, -1));
  if (d >= uRange * 0.9999) c = sky(gl_FragCoord.xy);
  else {
    c = texelFetch(uCol, p, 0).rgb; vec4 n = nor(p);
    float jump = max(max(dl, dr), max(du, dd)) - d;
    if (jump > 0.3 && n.a > 0.2) { c = mix(c, c * uLine, n.a < 0.4 ? 0.35 : 0.85); }
    else if (n.a > 0.9) {
      vec4 a = nor(p + ivec2(0, -1)), b = nor(p + ivec2(-1, 0)), e = nor(p + ivec2(1, 0));
      float k = max(n.y - a.y, max(n.y - b.y, n.y - e.y));
      if (k > 0.13 && abs(dd - d) < 0.25) c = min(c * 1.14 + 0.035, 1.0);
    }
  }
  vec2 v = gl_FragCoord.xy / vec2(uSize) - 0.5; c *= 1.0 - uVignette * smoothstep(0.32, 0.78, length(v * vec2(0.9, 1.0)) + (bayer(gl_FragCoord.xy) - 0.5) * 0.05);
  o = vec4(c, 1.0);
}`;

const BLIT = /* glsl */ `
precision highp float; uniform sampler2D uTex; uniform float uScale; uniform vec2 uOff; layout(location = 0) out vec4 o;
void main() { o = vec4(texelFetch(uTex, ivec2(floor((gl_FragCoord.xy + uOff) / uScale)), 0).rgb, 1.0); }`;

const vec = (hex: string) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
export { vec as rgb3 };

const FAR = 90, SUN_SIZE = 30, SUN_MAP = 1536;

/** Draws a three.js scene as pixel art: few tones, hard shadows, dark outlines, whole pixels that do not crawl. */
export class Stage {
  readonly gl: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, FAR);
  readonly toy: THREE.ShaderMaterial;
  readonly uniforms: Record<string, THREE.IUniform>;
  private sun = new THREE.OrthographicCamera(-SUN_SIZE / 2, SUN_SIZE / 2, SUN_SIZE / 2, -SUN_SIZE / 2, 1, 70);
  private shadow: THREE.WebGLRenderTarget; private low!: THREE.WebGLRenderTarget; private done!: THREE.WebGLRenderTarget;
  private depthMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: DEPTH_VERT, fragmentShader: 'precision mediump float; layout(location = 0) out vec4 o; void main() { o = vec4(1.0); }', side: THREE.DoubleSide });
  private quad: THREE.Mesh; private flat = new THREE.OrthographicCamera(); private post: THREE.ShaderMaterial; private blit: THREE.ShaderMaterial;
  /** Canvas pixels per art pixel. */
  scale = 3;
  /** Art pixels per world unit. */
  zoom = 44;
  yaw = 0;
  /** How steeply it looks down. */
  pitch = 0.92;
  readonly target = new THREE.Vector3();
  /** Extra offset in art pixels, for shakes. */
  readonly shake = new THREE.Vector2();
  private w = 1; private h = 1; private cw = 1; private ch = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    this.gl.autoClear = false; this.gl.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.shadow = new THREE.WebGLRenderTarget(SUN_MAP, SUN_MAP, { depthTexture: new THREE.DepthTexture(SUN_MAP, SUN_MAP, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const lamps = Array.from({ length: LIGHTS }, () => new THREE.Vector4(0, -99, 0, 1));
    this.uniforms = {
      uShadow: { value: this.shadow.depthTexture }, uSun: { value: new THREE.Matrix4() }, uLight: { value: new THREE.Vector3(0.5, 0.7, 0.5).normalize() }, uTime: { value: 0 }, uSide: { value: 1 }, uFlash: { value: new THREE.Vector3() },
      uSunC: { value: vec('#ffffff') }, uHalf: { value: vec('#dddddd') }, uShade: { value: vec('#8888aa') }, uFog: { value: vec('#ffffff') }, uDeep: { value: new THREE.Vector2(-2.5, -6.5) },
      uLamp: { value: lamps }, uLampC: { value: lamps.map(() => new THREE.Vector3()) },
    };
    this.toy = this.material();
    this.post = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: POST, depthTest: false, depthWrite: false, uniforms: { uCol: { value: null }, uNor: { value: null }, uDepth: { value: null }, uSize: { value: new THREE.Vector2() }, uShift: { value: new THREE.Vector2() }, uRange: { value: FAR }, uTime: this.uniforms.uTime, uStars: { value: 0 }, uVignette: { value: 0.22 }, uSky0: { value: vec('#ffffff') }, uSky1: { value: vec('#ffffff') }, uCloud: { value: vec('#ffffff') }, uLine: { value: vec('#555577') } } });
    this.blit = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: BLIT, depthTest: false, depthWrite: false, uniforms: { uTex: { value: null }, uScale: { value: 1 }, uOff: { value: new THREE.Vector2() } } });
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), this.post);
    this.quad.frustumCulled = false;
  }

  /** The one material everything uses. A copy of its own is only needed for fading or flashing. */
  material(o: { alpha?: number; double?: boolean } = {}) {
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, side: o.double ? THREE.DoubleSide : THREE.FrontSide, uniforms: { ...this.uniforms, uAlpha: { value: o.alpha ?? 1 }, uFlash: { value: new THREE.Vector3() } } });
    return m;
  }
  /** Shows where something hidden is, as a flat dotted shape. */
  ghost(color: string) {
    return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, depthFunc: THREE.GreaterDepth, depthWrite: false, uniforms: { ...this.uniforms, uC: { value: vec(color) } },
      fragmentShader: 'precision highp float; uniform vec3 uC; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b; void main() { if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) > 0.5) discard; a = vec4(uC, 1.0); b = vec4(0.5, 1.0, 0.5, 0.0); }' });
  }

  mood(m: Mood) {
    const u = this.uniforms, p = this.post.uniforms;
    (u.uLight.value as THREE.Vector3).set(...m.light).normalize();
    u.uSunC.value = vec(m.sun).multiplyScalar(1.08); u.uHalf.value = vec(m.half); u.uShade.value = vec(m.shade); u.uFog.value = vec(m.sky[1]);
    p.uSky0.value = vec(m.sky[0]); p.uSky1.value = vec(m.sky[1]); p.uCloud.value = vec(m.cloud); p.uStars.value = m.stars; p.uLine.value = vec(m.outline);
  }
  lamp(i: number, x: number, y: number, z: number, r: number, color?: THREE.Vector3) {
    if (i >= LIGHTS) return;
    (this.uniforms.uLamp.value as THREE.Vector4[])[i].set(x, y, z, r);
    if (color) (this.uniforms.uLampC.value as THREE.Vector3[])[i].copy(color);
  }

  resize(cw: number, ch: number) {
    this.cw = cw; this.ch = ch;
    this.scale = Math.max(1, Math.floor(Math.min(cw, ch) / 300));
    this.w = Math.ceil(cw / this.scale) + 2; this.h = Math.ceil(ch / this.scale) + 2;
    this.low?.dispose(); this.done?.dispose();
    const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false } as const;
    this.low = new THREE.WebGLRenderTarget(this.w, this.h, { ...near, count: 2, depthTexture: new THREE.DepthTexture(this.w, this.h, THREE.UnsignedIntType) });
    this.done = new THREE.WebGLRenderTarget(this.w, this.h, { ...near, depthBuffer: false });
    const p = this.post.uniforms;
    p.uCol.value = this.low.textures[0]; p.uNor.value = this.low.textures[1]; p.uDepth.value = this.low.depthTexture; p.uSize.value.set(this.w, this.h);
    this.blit.uniforms.uTex.value = this.done.texture; this.blit.uniforms.uScale.value = this.scale;
    this.gl.setViewport(0, 0, cw, ch);
  }
  get size() { return { w: this.w - 2, h: this.h - 2 }; }

  /** Ground direction (three.js x/z) for a direction on the screen. */
  ground(dx: number, dy: number) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), v = dy / Math.sin(this.pitch); return { x: dx * c + v * s, z: -dx * s + v * c }; }
  /** Screen position in canvas pixels. */
  project(p: THREE.Vector3) { const v = p.clone().project(this.camera); return { x: ((v.x + 1) / 2) * this.w * this.scale - this.scale, y: ((1 - v.y) / 2) * this.h * this.scale - this.scale }; }

  private aim(): THREE.Vector2 {
    const { camera: c, target: t } = this, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), back = new THREE.Vector3(sy * Math.cos(this.pitch), Math.sin(this.pitch), cy * Math.cos(this.pitch));
    const right = new THREE.Vector3(cy, 0, -sy), up = new THREE.Vector3().crossVectors(back, right);
    const u = t.dot(right) * this.zoom + this.shake.x, v = t.dot(up) * this.zoom + this.shake.y, ru = Math.round(u), rv = Math.round(v), d = t.dot(back);
    c.position.copy(right).multiplyScalar(ru / this.zoom).addScaledVector(up, rv / this.zoom).addScaledVector(back, d + FAR * 0.45);
    c.up.copy(up); c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, back));
    const hw = this.w / this.zoom / 2, hh = this.h / this.zoom / 2;
    c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh; c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.post.uniforms.uShift.value.set(ru, rv);
    return new THREE.Vector2(u - ru, v - rv);
  }

  render(dt: number) {
    const { gl, scene, sun } = this, u = this.uniforms;
    u.uTime.value = (u.uTime.value + dt) % 3600;
    const off = this.aim();
    // The sun looks at the same place, snapped to its own pixels so shadows stand still.
    const l = u.uLight.value as THREE.Vector3;
    sun.position.copy(this.target).addScaledVector(l, 34); sun.up.set(0, 1, 0); sun.lookAt(this.target); sun.updateMatrixWorld();
    const inv = sun.matrixWorld.clone().invert(), o = new THREE.Vector3(0, 0, 0).applyMatrix4(inv), tx = SUN_SIZE / SUN_MAP;
    sun.position.add(new THREE.Vector3((o.x % tx), (o.y % tx), 0).applyQuaternion(sun.quaternion)); sun.updateMatrixWorld(); sun.matrixWorldInverse.copy(sun.matrixWorld).invert();
    (u.uSun.value as THREE.Matrix4).multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
    const hidden: THREE.Object3D[] = [];
    scene.traverseVisible((x) => { if (x.userData.noShadow) hidden.push(x); });
    for (const x of hidden) x.visible = false;
    scene.overrideMaterial = this.depthMat;
    gl.setRenderTarget(this.shadow); gl.clear(); gl.render(scene, sun);
    scene.overrideMaterial = null;
    for (const x of hidden) x.visible = true;
    gl.setRenderTarget(this.low); gl.clear(); gl.render(scene, this.camera);
    this.quad.material = this.post; gl.setRenderTarget(this.done); gl.render(this.quad, this.flat);
    this.blit.uniforms.uOff.value.set(this.scale + Math.round(off.x * this.scale), this.scale + Math.round(off.y * this.scale));
    this.quad.material = this.blit; gl.setRenderTarget(null); gl.setViewport(0, 0, this.cw, this.ch); gl.render(this.quad, this.flat);
  }

  /** Many tiles at once, seen steeply from above: a picture of the plan rectangle with `unit` pixels per unit in both directions. */
  chart(o: THREE.Object3D, [x0, y0, x1, y1]: [number, number, number, number], unit: number): HTMLCanvasElement {
    const w = Math.round((x1 - x0) * unit), h = Math.round((y1 - y0) * unit), tilt = 1.12, half = ((y1 - y0) / 2) * Math.sin(tilt), rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, count: 2 });
    const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, half, -half, 1, 200), buf = new Uint8Array(w * h * 4), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    scene.add(o); cam.position.set(cx, 90 * Math.sin(tilt), -cy + 90 * Math.cos(tilt)); cam.lookAt(cx, 0, -cy); this.lit(() => { const { gl } = this; gl.setClearColor(0x000000, 0); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(rt, 0, 0, w, h, buf, undefined, 0); gl.setClearColor(0x000000, 1); gl.setRenderTarget(null); });
    rt.dispose(); scene.remove(o);
    const cv = document.createElement('canvas'), g = cv.getContext('2d')!; cv.width = w; cv.height = h;
    const img = g.createImageData(w, h); for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    for (let i = 3; i < img.data.length; i += 4) if (img.data[i]) img.data[i] = 255;
    g.putImageData(img, 0, 0);
    return cv;
  }
  /** Draws with the plain light of the menu pictures. */
  private lit(f: () => void) {
    const u = this.uniforms, was = [u.uSunC.value, u.uHalf.value, u.uShade.value, u.uLight.value, u.uSun.value, u.uLampC.value];
    u.uSunC.value = vec('#ffffff').multiplyScalar(1.05); u.uHalf.value = vec('#e2d6e6'); u.uShade.value = vec('#a493c4'); u.uLight.value = new THREE.Vector3(-0.45, 0.75, 0.6).normalize(); u.uSun.value = new THREE.Matrix4().makeTranslation(9, 9, 9); u.uLampC.value = (was[5] as THREE.Vector3[]).map(() => new THREE.Vector3());
    f();
    [u.uSunC.value, u.uHalf.value, u.uShade.value, u.uLight.value, u.uSun.value, u.uLampC.value] = was;
  }

  /** A small picture of one object, for buttons. Returns a data address. */
  portrait(o: THREE.Object3D, px = 40, size = 0.62, y = 0.02): string {
    const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false } as const, rt = new THREE.WebGLRenderTarget(px, px, { ...near, count: 2, depthTexture: new THREE.DepthTexture(px, px, THREE.UnsignedIntType) });
    const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 0.1, 10), buf = new Uint8Array(px * px * 4), nor = new Uint8Array(px * px * 4);
    scene.add(o); cam.position.set(0, y + 5 * Math.sin(0.35), 5 * Math.cos(0.35)); cam.lookAt(0, y, 0);
    const { gl } = this;
    this.lit(() => {
      gl.setClearColor(0x000000, 0); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam);
      gl.readRenderTargetPixels(rt, 0, 0, px, px, buf, undefined, 0); gl.readRenderTargetPixels(rt, 0, 0, px, px, nor, undefined, 1);
      gl.setClearColor(0x000000, 1); gl.setRenderTarget(null);
    });
    rt.dispose(); scene.remove(o);
    const cv = document.createElement('canvas'); cv.width = cv.height = px;
    const g = cv.getContext('2d')!, img = g.createImageData(px, px), full = (x: number, y: number) => x >= 0 && y >= 0 && x < px && y < px && buf[(y * px + x) * 4 + 3] > 0;
    for (let y0 = 0; y0 < px; y0++) for (let x = 0; x < px; x++) {
      const i = (y0 * px + x) * 4, j = ((px - 1 - y0) * px + x) * 4;
      if (full(x, y0)) img.data.set([buf[i], buf[i + 1], buf[i + 2], 255], j);
      else if (full(x - 1, y0) || full(x + 1, y0) || full(x, y0 - 1) || full(x, y0 + 1)) img.data.set([58, 37, 70, 255], j);
    }
    g.putImageData(img, 0, 0);
    return cv.toDataURL();
  }

  dispose() { this.low?.dispose(); this.done?.dispose(); this.shadow.dispose(); this.gl.dispose(); }
}
