/** Browser half of the pipeline: renders sheets at 4x and reduces them to pixel art. */
import { THREE, Kit, autoRamp, type Mat, type SheetDef } from './api';

const SS = 4;
const modules = import.meta.glob<{ default: SheetDef | SheetDef[] }>('/src/**/sprites/*.sprite.ts');

export interface Frame { w: number; h: number; ox: number; oy: number; color: string; normal: string }

const surface = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  side: THREE.DoubleSide,
  uniforms: { lightVP: { value: new THREE.Matrix4() }, shadowMap: { value: null }, pass: { value: 0 } },
  vertexShader: `
    in float mid; flat out float vMid; out vec3 vN; out float vDepth; out vec4 vL;
    uniform mat4 lightVP;
    void main() {
      vMid = mid;
      vN = normalize(normalMatrix * normal);
      vec4 w = modelMatrix * vec4(position, 1.0), v = viewMatrix * w;
      vDepth = -v.z; vL = lightVP * w;
      gl_Position = projectionMatrix * v;
    }`,
  fragmentShader: `
    precision highp float;
    flat in float vMid; in vec3 vN; in float vDepth; in vec4 vL;
    uniform sampler2D shadowMap; uniform float pass;
    layout(location = 0) out vec4 A; layout(location = 1) out vec4 B;
    void main() {
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
      float lit = 1.0;
      if (pass > 0.5) {
        vec3 l = vL.xyz / vL.w * 0.5 + 0.5; lit = 0.0;
        for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
          float d = texture(shadowMap, l.xy + (vec2(x, y) - 0.5) / 700.0).a;
          lit += (d == 0.0 || l.z < d + 0.006) ? 0.25 : 0.0;
        }
      }
      A = vec4(vMid, lit, vDepth, pass > 0.5 ? 1.0 : gl_FragCoord.z);
      B = vec4(n, 1.0);
    }`,
});

const gl = new THREE.WebGLRenderer({ antialias: false, alpha: true });
gl.setClearColor(0, 0);
const target = (w: number, h: number) =>
  new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const shadow = target(1024, 1024);

const b64 = (a: Uint8Array) => {
  let s = '';
  for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
  return btoa(s);
};
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

function pixelate(def: SheetDef, mats: Mat[], A: Float32Array, B: Float32Array, W: number, H: number, light: THREE.Vector3) {
  const color = new Uint8Array(W * H * 4), normal = new Uint8Array(W * H * 4);
  const id = new Uint16Array(W * H), depth = new Float32Array(W * H), tone = new Int8Array(W * H);
  const ramps = mats.map((m) => m.ramp.map(rgb));
  const darker = mats.map((m) => rgb(autoRamp(m.ramp[0])[0]));
  const contrast = def.contrast ?? 1, votes = new Float32Array(mats.length + 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x;
    votes.fill(0);
    let covered = 0, best = 0;
    // GL rows run bottom-up.
    const each = (fn: (i: number) => void) => {
      for (let v = 0; v < SS; v++) for (let u = 0; u < SS; u++) {
        const i = (((H - 1 - y) * SS + v) * W * SS + x * SS + u) * 4;
        if (A[i + 3] > 0) fn(i);
      }
    };
    each((i) => { const m = Math.round(A[i]); covered++; votes[m] += mats[m - 1].weight; if (!best || votes[m] > votes[best]) best = m; });
    if (covered < (SS * SS) / 2) continue;
    let nx = 0, ny = 0, nz = 0, lit = 0, d = 0, c = 0;
    each((i) => { if (Math.round(A[i]) !== best) return; nx += B[i]; ny += B[i + 1]; nz += B[i + 2]; lit += A[i + 1]; d += A[i + 2]; c++; });
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l; lit /= c;
    const m = mats[best - 1];
    let ndl = nx * light.x + ny * light.y + nz * light.z;
    if (ndl > 0) ndl *= 0.12 + 0.88 * lit;
    const s = 0.42 + (ndl - 0.42) * contrast;
    tone[o] = m.flat ? 2 : s < -0.3 ? 0 : s < 0.16 ? 1 : s < 0.8 ? 2 : s < 0.955 ? 3 : 4;
    id[o] = best; depth[o] = d / c;
    // 16 steps per axis are plenty at this size and halve the file.
    normal[o * 4] = Math.round((nx * 0.5 + 0.5) * 15) * 17; normal[o * 4 + 1] = Math.round((ny * 0.5 + 0.5) * 15) * 17;
    normal[o * 4 + 2] = Math.round(m.glow * 255); normal[o * 4 + 3] = 255;
  }
  const near = [[0, -1], [-1, 0], [1, 0], [0, 1]];
  const step = 4.2 / def.scale;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, m = id[o];
    let c: number[] | null = null;
    if (m) {
      const mat = mats[m - 1];
      let t = Math.min(tone[o], mat.ramp.length - 1);
      const edge = !mat.soft && !mat.flat && near.some(([dx, dy]) => {
        const q = o + dx + dy * W;
        return x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < H && id[q] && depth[o] - depth[q] > step;
      });
      if (edge) t -= 1;
      c = t < 0 ? darker[m - 1] : ramps[m - 1][t];
    } else if (def.outline !== 'none') {
      let from = 0, dz = Infinity, at = 0;
      for (const [dx, dy] of near) {
        const q = o + dx + dy * W;
        if (x + dx < 0 || x + dx >= W || y + dy < 0 || y + dy >= H || !id[q]) continue;
        if (depth[q] < dz) { dz = depth[q]; from = id[q]; at = q; }
      }
      if (from) {
        c = def.outline && def.outline !== 'auto' ? rgb(def.outline) : darker[from - 1];
        for (let i = 0; i < 4; i++) normal[o * 4 + i] = normal[at * 4 + i];
      }
    }
    if (c) { color[o * 4] = c[0]; color[o * 4 + 1] = c[1]; color[o * 4 + 2] = c[2]; color[o * 4 + 3] = 255; }
  }
  return { color, normal };
}

function trim(color: Uint8Array, normal: Uint8Array, W: number, H: number, px: number, py: number, keep: boolean): Frame {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  if (keep) { x0 = y0 = 0; x1 = W - 1; y1 = H - 1; }
  else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (color[(y * W + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) { x0 = y0 = x1 = y1 = 0; }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, c = new Uint8Array(w * h * 4), n = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const s = ((y + y0) * W + x0) * 4;
    c.set(color.subarray(s, s + w * 4), y * w * 4); n.set(normal.subarray(s, s + w * 4), y * w * 4);
  }
  return { w, h, ox: px - x0, oy: py - y0, color: b64(c), normal: b64(n) };
}

function renderSheet(def: SheetDef) {
  const [W, H] = Array.isArray(def.canvas) ? def.canvas : [def.canvas ?? 64, def.canvas ?? 64];
  const kit = new Kit(surface), rig = def.build(kit), scene = new THREE.Scene(), spin = new THREE.Group();
  spin.add(rig.root); scene.add(spin);
  const pitch = THREE.MathUtils.degToRad(def.pitch ?? 40), cy = def.centerY ?? 0.8;
  const hw = W / 2 / def.scale, hh = H / 2 / def.scale, far = 60;
  const cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, 0.1, far * 2);
  cam.position.set(0, cy + Math.sin(pitch) * far, Math.cos(pitch) * far); cam.lookAt(0, cy, 0); cam.updateMatrixWorld();
  const light = new THREE.Vector3(...(def.light ?? [-0.5, 0.72, 0.52])).normalize();
  const world = light.clone().applyQuaternion(cam.quaternion), r = Math.hypot(hw, hh) * 1.1;
  const sun = new THREE.OrthographicCamera(-r, r, r, -r, 0.1, r * 6);
  sun.position.set(0, cy, 0).addScaledVector(world, r * 3); sun.lookAt(0, cy, 0); sun.updateMatrixWorld(); sun.updateProjectionMatrix();
  const u = surface.uniforms;
  u.lightVP.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  const rt = target(W * SS, H * SS), A = new Float32Array(W * H * SS * SS * 4), B = new Float32Array(A.length);
  const dirs = def.dirs ?? [0], clips = def.clips ?? { idle: { frames: 1, fps: 1 } };
  const px = Math.round(W / 2), py = Math.round(H / 2 + cy * Math.cos(pitch) * def.scale), out: Record<string, Frame[][]> = {};
  for (const [clip, c] of Object.entries(clips)) out[clip] = dirs.map((yaw) => Array.from({ length: c.frames }, (_, frame) => {
    const t = c.loop === false && c.frames > 1 ? frame / (c.frames - 1) : frame / c.frames;
    spin.rotation.y = THREE.MathUtils.degToRad(yaw);
    rig.pose?.({ clip, t, a: t * Math.PI * 2, frame, yaw });
    scene.updateMatrixWorld(true);
    u.pass.value = 0; u.shadowMap.value = null; gl.setRenderTarget(shadow); gl.clear(); gl.render(scene, sun);
    u.pass.value = 1; u.shadowMap.value = shadow.textures[0]; gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam);
    gl.readRenderTargetPixels(rt, 0, 0, W * SS, H * SS, A, undefined, 0);
    gl.readRenderTargetPixels(rt, 0, 0, W * SS, H * SS, B, undefined, 1);
    const p = pixelate(def, kit.mats, A, B, W, H, light);
    return trim(p.color, p.normal, W, H, px, py, !!def.standalone);
  }));
  rt.dispose();
  scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
  return { name: def.name, dirs, clips, standalone: !!def.standalone, frames: out };
}

export type Rendered = ReturnType<typeof renderSheet>;

const defs = new Map<string, SheetDef>();
Object.assign(window, {
  /** Loads every sheet below a sprites folder and returns their names. */
  async list(dir: string) {
    for (const [path, load] of Object.entries(modules)) if (path.startsWith(dir)) for (const d of [(await load()).default].flat()) {
      if (defs.has(d.name)) throw new Error(`Two sheets are called "${d.name}"`);
      defs.set(d.name, d);
    }
    return [...defs.keys()];
  },
  draw: (name: string) => renderSheet(defs.get(name)!),
  ready: true,
});
