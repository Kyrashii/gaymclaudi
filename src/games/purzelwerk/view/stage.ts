import * as THREE from 'three';
import { Kit, autoRamp, type Paint, type Sdf } from '@sprites';

/**
 * Draws small 3D models as pixel art while the game runs: every canvas pixel picks one tone of its material's ramp,
 * and a second pass sets an outline wherever something stands in front of something else.
 * The camera looks straight at the wall and is sheared upwards, so what the rules call x and y is exactly what the thumb touches.
 */
export const WALL = -1.45, SHEAR = 0.34;
const LIGHT = new THREE.Vector3(-0.5, 0.72, 0.52).normalize(), ROWS = 1024, NEAR = 3.2;

const vertex = `
  in float mid; flat out float vMid; out vec3 vN; out float vZ; out vec2 vP;
  uniform vec4 view; uniform vec2 screen; uniform float mode; uniform float wall;
  void main() {
    vMid = mid; vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xy;
    float z = w.z;
    if (mode > 1.5) { if (modelMatrix[3].y > 3.2) { gl_Position = vec4(9.0, 9.0, 9.0, 1.0); return; } w.x += max(w.y, 0.0) * 0.25; w.y = 0.0; z = w.z; }
    else if (mode > 0.5) { w.x += (z - wall) * 0.42; w.y -= (z - wall) * 0.62; z = wall; }
    vZ = z;
    gl_Position = vec4((vec2(w.x, w.y - z * ${SHEAR}) - view.xy) * view.zw, -z / ${NEAR.toFixed(1)}, 1.0);
  }`;
const fragment = `
  precision highp float;
  flat in float vMid; in vec3 vN; in float vZ; in vec2 vP;
  uniform sampler2D ramps, floorShade; uniform vec3 light; uniform float ghost; uniform vec4 tint; uniform vec2 screen;
  layout(location = 0) out vec4 A; layout(location = 1) out vec4 B;
  vec4 tone(float t) { return texelFetch(ramps, ivec2(int(t), int(vMid)), 0); }
  void main() {
    ivec2 px = ivec2(gl_FragCoord.xy);
    if (ghost > 0.5 && (px.x + px.y) % 2 == 0) discard;
    vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
    vec4 flags = tone(6.0); float s = dot(n, light);
    float t = flags.r > 0.5 ? 2.0 : s < -0.3 ? 0.0 : s < 0.16 ? 1.0 : s < 0.8 ? 2.0 : s < 0.955 ? 3.0 : 4.0;
    vec2 uv = gl_FragCoord.xy / screen;
    vec3 c = tone(t).rgb; if (flags.b > 0.5 && n.y > 0.5 && texture(floorShade, uv).r > 0.5) c *= vec3(0.76, 0.75, 0.86);
    c = mix(c, tint.rgb, tint.a);
    A = vec4(c, 1.0); B = vec4(tone(5.0).rgb, clamp(vZ / ${(NEAR * 2).toFixed(1)} + 0.5, 0.0, 1.0));
  }`;

/** Same models as the sprite pipeline, with as many triangles as this size can show. */
class LiveKit extends Kit {
  private balls = [new THREE.SphereGeometry(1, 9, 7), new THREE.SphereGeometry(1, 18, 13)];
  override ball(r: number, paint: Paint, at: [number, number, number] = [0, 0, 0], squash: [number, number, number] = [1, 1, 1]) { const m = this.geo(this.balls[r * Math.max(...squash) > 0.19 ? 1 : 0], paint, at); m.scale.set(r * squash[0], r * squash[1], r * squash[2]); return m; }
  override sdf(f: Sdf, paint: Paint, box: [[number, number, number], [number, number, number]], cell = 0.05, at: [number, number, number] = [0, 0, 0]) { return super.sdf(f, paint, box, Math.max(0.07, cell * 1.35), at); }
  override tube(r0: number, r1: number, h: number, paint: Paint, at: [number, number, number] = [0, 0, 0], sides = 24) { const g = new THREE.CylinderGeometry(r1, r0, h, Math.min(sides, 14), 1); g.translate(0, h / 2, 0); return this.geo(g, paint, at); }
}

export type Look = 'plain' | 'ghost' | 'bad' | 'chosen';

export class Stage {
  readonly gl: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly kit: Kit;
  /** Lower left corner of the screen in units, and pixels per unit. */
  view = { x: 0, y: 0, u: 20 };
  private looks: Record<Look, THREE.ShaderMaterial>; private shared: Record<string, THREE.IUniform>;
  private ramps: THREE.DataTexture; private known = 0;
  private color!: THREE.WebGLRenderTarget; private shade = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
  private caster: THREE.ShaderMaterial; private quad: THREE.Mesh; private last: THREE.ShaderMaterial; private paper: THREE.ShaderMaterial; private paperScene = new THREE.Scene(); private lastScene = new THREE.Scene(); private camera = new THREE.Camera();
  private dotGeo = new THREE.BufferGeometry(); private dotScene = new THREE.Scene(); private dotPos = new Float32Array(1500 * 3); private dotCol = new Float32Array(1500 * 4); private dotMat: THREE.ShaderMaterial; private dots = 0;
  private w = 0; private h = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' }); this.gl.autoClear = false; this.gl.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.ramps = new THREE.DataTexture(new Uint8Array(8 * ROWS * 4), 8, ROWS); this.ramps.minFilter = this.ramps.magFilter = THREE.NearestFilter;
    this.shared = { ramps: { value: this.ramps }, wallShade: { value: this.shade[0].texture }, floorShade: { value: this.shade[1].texture }, light: { value: LIGHT }, view: { value: new THREE.Vector4() }, screen: { value: new THREE.Vector2() }, mode: { value: 0 }, wall: { value: WALL } };
    const surface = (ghost: number, tint: [number, number, number, number]) => { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: vertex, fragmentShader: fragment }); m.uniforms = { ...this.shared, ghost: { value: ghost }, tint: { value: new THREE.Vector4(...tint) } }; return m; };
    this.looks = { plain: surface(0, [0, 0, 0, 0]), ghost: surface(1, [1, 0.95, 0.7, 0.35]), bad: surface(0, [0.95, 0.2, 0.25, 0.5]), chosen: surface(0, [1, 0.95, 0.75, 0.22]) };
    this.caster = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: vertex, fragmentShader: 'precision highp float; out vec4 A; void main() { A = vec4(1.0); }' }); this.caster.uniforms = { view: this.shared.view, screen: this.shared.screen, mode: this.shared.mode, wall: this.shared.wall };
    this.kit = new LiveKit(this.looks.plain);
    const full = (frag: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms, vertexShader: 'out vec2 uv0; void main() { uv0 = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `precision highp float; in vec2 uv0; ${frag}` });
    this.paper = full('uniform sampler2D map, shade; uniform int slide; layout(location = 0) out vec4 A; layout(location = 1) out vec4 B; void main() { vec3 c = texelFetch(map, ivec2(int(gl_FragCoord.x), min(int(gl_FragCoord.y) + slide, textureSize(map, 0).y - 1)), 0).rgb; if (texture(shade, uv0).r > 0.5) c = c * vec3(0.72, 0.68, 0.84); A = vec4(c, 1.0); B = vec4(c * 0.6, 0.0); }', { map: { value: null }, slide: { value: 0 }, shade: this.shared.wallShade });
    this.last = full(`uniform sampler2D a, b; out vec4 C;
      void main() {
        ivec2 p = ivec2(gl_FragCoord.xy); vec3 c = texelFetch(a, p, 0).rgb; float d = texelFetch(b, p, 0).a, best = d + 0.034;
        for (int i = 0; i < 4; i++) { ivec2 q = p + ivec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0); vec4 o = texelFetch(b, clamp(q, ivec2(0), textureSize(b, 0) - 1), 0); if (o.a > best) { best = o.a; c = o.rgb; } }
        C = vec4(c, 1.0);
      }`, { a: { value: null }, b: { value: null } });
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(tri, this.last); this.quad.frustumCulled = false; this.lastScene.add(this.quad); const wall = new THREE.Mesh(tri, this.paper); wall.frustumCulled = false; this.paperScene.add(wall);
    this.dotGeo.setAttribute('position', new THREE.BufferAttribute(this.dotPos, 3)); this.dotGeo.setAttribute('ink', new THREE.BufferAttribute(this.dotCol, 4));
    this.dotMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { view: this.shared.view }, vertexShader: 'in vec4 ink; flat out vec4 vC; uniform vec4 view; void main() { vC = ink; gl_Position = vec4((position.xy - view.xy) * view.zw, 0.0, 1.0); gl_PointSize = position.z; }', fragmentShader: 'precision highp float; flat in vec4 vC; out vec4 C; void main() { if (vC.a > 0.5 && length(gl_PointCoord - 0.5) > 0.5) discard; C = vec4(vC.rgb, 1.0); }' });
    const points = new THREE.Points(this.dotGeo, this.dotMat); points.frustumCulled = false; this.dotScene.add(points);
  }

  size(w: number, h: number) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h;
    this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); this.color?.dispose();
    this.color = new THREE.WebGLRenderTarget(w, h, { count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    for (const s of this.shade) s.setSize(w, h); this.shared.screen.value.set(w, h);
    this.last.uniforms.a.value = this.color.textures[0]; this.last.uniforms.b.value = this.color.textures[1];
  }
  /** How many pixels of the painted wall lie below the screen. */
  slide(px: number) { this.paper.uniforms.slide.value = px; }
  /** The painted wall, as wide as the canvas and at least as tall. */
  paint(picture: HTMLCanvasElement) { (this.paper.uniforms.map.value as THREE.Texture | null)?.dispose(); const t = new THREE.CanvasTexture(picture); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; this.paper.uniforms.map.value = t; }
  look(o: THREE.Object3D, look: Look) { const m = this.looks[look]; o.traverse((c) => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).material = m; }); }

  /** A square of `size` pixels, or a disc. */
  dot(x: number, y: number, size: number, color: number, round = false) {
    if (this.dots >= 1500) return; const i = this.dots++, p = i * 3, c = i * 4; this.dotPos[p] = x; this.dotPos[p + 1] = y; this.dotPos[p + 2] = size;
    this.dotCol[c] = (color >> 16) / 255; this.dotCol[c + 1] = ((color >> 8) & 255) / 255; this.dotCol[c + 2] = (color & 255) / 255; this.dotCol[c + 3] = round ? 1 : 0;
  }
  private palette() {
    const { mats } = this.kit; if (this.known === mats.length) return; const d = this.ramps.image.data as Uint8Array;
    for (let i = this.known; i < mats.length && i < ROWS - 1; i++) {
      const m = mats[i], put = (x: number, hex: string) => { const n = parseInt(hex.slice(1), 16), o = ((i + 1) * 8 + x) * 4; d[o] = n >> 16; d[o + 1] = (n >> 8) & 255; d[o + 2] = n & 255; d[o + 3] = 255; };
      for (let t = 0; t < 5; t++) put(t, m.ramp[Math.min(t, m.ramp.length - 1)]); put(5, autoRamp(m.ramp[0])[0]);
      const o = ((i + 1) * 8 + 6) * 4; d[o] = m.flat ? 255 : 0; d[o + 1] = m.soft ? 255 : 0; d[o + 2] = m.glow === -1 ? 255 : 0; d[o + 3] = 255;
    }
    this.known = mats.length; this.ramps.needsUpdate = true;
  }
  draw() {
    const { gl, shared, view, w, h } = this; if (!w) return; this.palette();
    shared.view.value.set(view.x + w / view.u / 2, view.y + h / view.u / 2, (2 * view.u) / w, (2 * view.u) / h);
    gl.setClearColor(0, 0); this.scene.overrideMaterial = this.caster;
    for (let i = 0; i < 2; i++) { shared.mode.value = i + 1; gl.setRenderTarget(this.shade[i]); gl.clear(); this.camera.layers.set(1); gl.render(this.scene, this.camera); }
    shared.mode.value = 0; this.scene.overrideMaterial = null; this.camera.layers.enableAll(); gl.setRenderTarget(this.color); gl.clear(); gl.render(this.paperScene, this.camera); gl.render(this.scene, this.camera);
    gl.setRenderTarget(null); gl.render(this.lastScene, this.camera);
    if (this.dots) { this.dotGeo.setDrawRange(0, this.dots); this.dotGeo.getAttribute('position').needsUpdate = true; this.dotGeo.getAttribute('ink').needsUpdate = true; gl.render(this.dotScene, this.camera); }
    this.dots = 0;
  }
  destroy() { this.gl.dispose(); this.gl.forceContextLoss(); }
}
/** Melts all meshes of a still model into one, which saves most of the draw calls. */
export function fuse(o: THREE.Object3D): THREE.Mesh {
  o.updateMatrixWorld(true); const back = o.matrixWorld.clone().invert(), pos: number[] = [], nor: number[] = [], mid: number[] = [], v = new THREE.Vector3(); let material!: THREE.Material;
  o.traverse((c) => {
    const m = c as THREE.Mesh; if (!m.isMesh) return; material = m.material as THREE.Material; const w = back.clone().multiply(m.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(w), g = m.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), id = g.getAttribute('mid');
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(w); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); mid.push(id.getX(i)); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('mid', new THREE.Float32BufferAttribute(mid, 1));
  return new THREE.Mesh(g, material);
}
