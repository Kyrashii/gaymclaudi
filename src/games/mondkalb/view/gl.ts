import type { Atlas, Rgb } from '@kit';

/** Pixels of one cell, and of one step of height. */
export const CW = 28, CH = 24, HIGH = 12.5;
/** Texels per cell in the relief that casts the shadows. */
export const RES = 8, PAD = 1;

const FLOATS = 24, MAX = 1600;
const enum Kind { Sprite, Rect, Disc, Ring, Glow }

const VS = `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec4 posPivot; layout(location=2) in vec4 sizeScale; layout(location=3) in vec4 uvRect; layout(location=4) in vec4 tint; layout(location=5) in vec4 misc; layout(location=6) in vec4 base;
uniform vec2 view, texSize;
out vec2 vUv, vLocal, vPix; flat out vec4 vTint, vMisc, vBase; flat out float vFlip; flat out vec2 vSize;
void main() {
  vec2 p = (corner * sizeScale.xy - posPivot.zw) * sizeScale.zw;
  float c = cos(misc.x), s = sin(misc.x);
  vec2 at = misc.x == 0.0 ? floor(posPivot.xy + 0.5) : posPivot.xy;
  p = at + vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  gl_Position = vec4(p.x / view.x * 2.0 - 1.0, 1.0 - p.y / view.y * 2.0, 0, 1);
  vUv = (uvRect.xy + corner * uvRect.zw) / texSize; vLocal = corner * 2.0 - 1.0; vPix = p; vTint = tint; vMisc = misc; vBase = base; vFlip = sign(sizeScale.z); vSize = abs(sizeScale.xy * sizeScale.zw);
}`;

/** Marches from a point towards the sun through the relief. Everything on the board shares this one test, so shadows climb over things. */
const SHADE = `
uniform sampler2D relief; uniform vec2 origin, grid, sun; uniform float reach;
vec2 cellAt(vec2 pix) { return (pix - origin) / vec2(${CW}.0, ${CH}.0); }
vec3 lookAt(vec2 c) { return texture(relief, (c + ${PAD}.0) / (grid + ${PAD * 2}.0)).rgb; }
bool dark(vec2 c, float z, float from) {
  if (z < 1.1 && c.x > 0.0 && c.y > 0.0 && c.x < grid.x && c.y < grid.y && lookAt(c).b > 0.5) return false;
  if (c.x > -0.5 && c.y > -0.5 && c.x < grid.x + 0.5 && c.y < grid.y + 0.5 && lookAt(c).g > 0.5 && z < 2.6) return true;
  for (int i = 0; i < 50; i++) {
    float s = from + float(i) * 0.125; if (s > 3.2 * reach) break;
    vec2 q = c + sun * s; if (q.x < 0.0 || q.y < 0.0 || q.x > grid.x || q.y > grid.y) continue;
    if ((lookAt(q).r * 4.0 - z) * reach + 0.07 > s && lookAt(q).r * 4.0 > 0.12) return true;
  }
  return false;
}`;
const SPRITE_FS = `#version 300 es
precision highp float;
in vec2 vUv, vLocal, vPix; flat in vec4 vTint, vMisc, vBase; flat in float vFlip; flat in vec2 vSize;
uniform sampler2D tex, normals; uniform vec3 sunView, lit, shade; uniform float time;
out vec4 color;${SHADE}
void main() {
  float kind = vMisc.z;
  if (kind > 0.5) {
    float d = length(vLocal); vec4 c = vTint;
    if (kind > 1.5 && d > 1.0) discard;
    if (kind > 2.5 && kind < 3.5 && d < 1.0 - vMisc.w * 2.0 / vSize.x) discard;
    if (kind > 3.5) { float a = 1.0 - d; c.a *= floor(a * a * 7.0 + 0.5) / 7.0; color = vec4(c.rgb * c.a, 0.0); return; }
    color = vec4(c.rgb * c.a, c.a); return;
  }
  vec4 t = texture(tex, vUv); if (t.a < 0.5) discard;
  vec4 n = texture(normals, vUv);
  vec3 c = t.rgb;
  // base: board position of the feet, height above ground, mode (0 unlit, 1 standing, 2 flat on the ground)
  if (vBase.w > 0.5) {
    vec2 xy = n.rg * 2.0 - 1.0; if (vFlip < 0.0) xy.x = -xy.x;
    vec3 m = vec3(xy, sqrt(max(0.0, 1.0 - dot(xy, xy))));
    float up = origin.y + vBase.y * ${CH}.0 - vPix.y - vBase.z * ${HIGH}, z = vBase.z + max(0.0, up) / ${HIGH};
    vec2 at = vBase.w > 1.5 ? cellAt(vPix) : vec2((vPix.x - origin.x) / ${CW}.0, vBase.y);
    if (vBase.w < 1.5) at.x = mix(vBase.x, at.x, 0.8);
    bool d = dark(at, vBase.w > 1.5 ? 0.0 : z, vBase.w > 1.5 ? 0.05 : 0.55);
    float k = dot(m, sunView);
    vec3 l = d ? mix(shade, vec3(1.0), 0.16 + vMisc.w) * (m.y > 0.35 ? 1.08 : 0.96) : k > 0.72 ? lit * 1.13 : k > 0.28 ? lit : k > -0.05 ? mix(shade, lit, 0.62) : mix(shade, lit, 0.36);
    c = mix(c * l, c * (d ? 1.12 : 1.0), n.b);
  }
  c = mix(c * vTint.rgb, vTint.rgb, vMisc.y);
  color = vec4(c * vTint.a, vTint.a);
}`;
const FULL_VS = `#version 300 es
layout(location=0) in vec2 corner; uniform vec2 view; out vec2 pix;
void main() { pix = vec2(corner.x, 1.0 - corner.y) * view; gl_Position = vec4(corner * 2.0 - 1.0, 0, 1); }`;
/** The board: painted ground whose alpha says what it is. In the shade it is night, so little stars come out. */
const GROUND_FS = `#version 300 es
precision highp float; in vec2 pix; out vec4 color;
uniform sampler2D ground; uniform vec2 view, groundSize, groundAt; uniform vec3 lit, shade, skyA, skyB, star; uniform vec2 glare; uniform float time, sky;${SHADE}
const float B[16] = float[](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = floor(pix), g = p - groundAt; ivec2 ip = ivec2(p);
  float bayer = (B[(ip.x & 3) + (ip.y & 3) * 4] + 0.5) / 16.0;
  vec4 t = g.x >= 0.0 && g.y >= 0.0 && g.x < groundSize.x && g.y < groundSize.y ? texelFetch(ground, ivec2(g), 0) : vec4(0);
  if (sky < 0.5 && t.a < 0.1) discard;
  if (sky > 0.5) {
    float v = p.y / view.y * 9.0 + bayer * 0.9, halo = max(0.0, 1.0 - length((p - glare) / max(view.x, view.y)) * 1.5);
    vec3 c = mix(skyA, skyB, clamp(floor(v) / 9.0, 0.0, 1.0)); c += lit * floor(halo * halo * 6.0 + bayer) / 6.0 * 0.22;
    color = vec4(c, 1); return;
  }
  float code = floor(t.a * 255.0 + 0.5);
  if (code < 215.0) { color = vec4(t.rgb * mix(shade, lit, 0.55), 1); return; }
  vec2 c = cellAt(p + 0.5); bool d = dark(c, 0.0, 0.03);
  vec3 col = t.rgb;
  if (code < 235.0) { float w = sin(p.y * 0.9 + sin(p.x * 0.35 + time * 1.3) * 1.6 + time * 1.7); if (w > 0.93) col += 0.16; if (w < -0.94) col -= 0.05; }
  if (!d) { color = vec4(col * lit, 1); return; }
  col = mix(col * shade * 1.2, shade * vec3(0.72, 0.78, 1.0), 0.42);
  if (code > 252.0) { if (code < 254.5) { float h = hash(g), tw = 0.55 + 0.45 * sin(time * (1.5 + h * 2.5) + h * 40.0); col = mix(col, star, tw * (code < 253.5 ? 0.45 : 0.95)); } }
  color = vec4(col, 1);
}`;

interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
export interface Light { sun: [number, number]; sunView: [number, number, number]; reach: number; lit: Rgb; shade: Rgb; skyA: Rgb; skyB: Rgb; star: Rgb; glare: [number, number]; time: number }
export interface Draw { flip?: boolean; rot?: number; sx?: number; sy?: number; tint?: Rgb; alpha?: number; flash?: number; /** Feet on the board in cells; without it the sprite ignores the light. */ at?: [number, number]; z?: number; flat?: boolean; /** Keeps some brightness in the shade, 0..1. */ own?: number }
const WHITE: Rgb = [1, 1, 1];

/** Small renderer of its own: one sun, one relief, and shadows computed per pixel, so they can sweep smoothly. */
export class Stage {
  readonly gl: WebGL2RenderingContext;
  width = 1; height = 1;
  private data = new Float32Array(MAX * FLOATS);
  private n = 0; private behind = 0;
  private g: { sprite: Program; ground: Program; vao: WebGLVertexArrayObject; full: WebGLVertexArrayObject; inst: WebGLBuffer; atlas: WebGLTexture; normals: WebGLTexture; board: WebGLTexture; relief: WebGLTexture } | null = null;
  private board: ImageData = new ImageData(1, 1);
  private relief: { w: number; h: number; data: Uint8Array<ArrayBuffer> } = { w: 1, h: 1, data: new Uint8Array(4) };
  private grid: [number, number] = [1, 1];
  /** Screen position of the board's top left corner, and of the painting around it. */
  origin: [number, number] = [0, 0]; margin: [number, number] = [0, 0];

  constructor(private canvas: HTMLCanvasElement, readonly atlas: Atlas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
    if (!gl) throw new Error('Dieses Gerät kann kein WebGL 2.');
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.g = null; });
    canvas.addEventListener('webglcontextrestored', () => this.setup());
    this.setup();
  }

  private program(vs: string, fs: string): Program {
    const { gl } = this, p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    }
    gl.linkProgram(p);
    const u: Program['u'] = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0; i < n; i++) { const a = gl.getActiveUniform(p, i)!; u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }

  private texture(filter: number, src?: TexImageSource) {
    const { gl } = this, t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, filter);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    return t;
  }

  private setup() {
    const { gl } = this, quad = gl.createBuffer()!, inst = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const vao = (buf: WebGLBuffer | null) => {
      const v = gl.createVertexArray()!;
      gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      if (buf) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, FLOATS * 4, i * 16); gl.vertexAttribDivisor(i + 1, 1); } }
      return v;
    };
    this.g = { sprite: this.program(VS, SPRITE_FS), ground: this.program(FULL_VS, GROUND_FS), vao: vao(inst), full: vao(null), inst, atlas: this.texture(gl.NEAREST, this.atlas.color), normals: this.texture(gl.NEAREST, this.atlas.normal), board: this.texture(gl.NEAREST, this.board), relief: this.texture(gl.LINEAR) };
    this.sendRelief();
  }

  setBoard(image: ImageData, grid: [number, number], margin: [number, number]) {
    this.board = image; this.grid = grid; this.margin = margin;
    if (!this.g) return;
    this.gl.deleteTexture(this.g.board); this.g.board = this.texture(this.gl.NEAREST, image);
  }
  /** Three bytes per texel: height * 64, cloud cover, and the beams of crystals. */
  setRelief(w: number, h: number, data: Uint8Array<ArrayBuffer>) { this.relief = { w, h, data }; this.sendRelief(); }
  private sendRelief() {
    if (!this.g) return;
    const { gl } = this, { w, h, data } = this.relief;
    gl.bindTexture(gl.TEXTURE_2D, this.g.relief); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, w, h, 0, gl.RGB, gl.UNSIGNED_BYTE, data.length >= w * h * 3 ? data : null);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }

  begin() { this.n = 0; this.behind = 0; this.width = this.canvas.width; this.height = this.canvas.height; }
  /** Everything drawn so far lies behind the board. */
  floor() { this.behind = this.n; }

  private put(x: number, y: number, px: number, py: number, w: number, h: number, sx: number, sy: number, u: number, v: number, c: Rgb, a: number, rot: number, flash: number, kind: Kind, param: number, bx = 0, by = 0, bz = 0, mode = 0) {
    if (this.n >= MAX || a <= 0) return;
    this.data.set([x, y, px, py, w, h, sx, sy, u, v, w, h, c[0], c[1], c[2], a, rot, flash, kind, param, bx, by, bz, mode], this.n++ * FLOATS);
  }
  /** Screen pixels; the sprite's pivot lands on x, y. */
  sprite(frame: number, x: number, y: number, o: Draw = {}) {
    const f = this.atlas.json.frames, i = frame * 6, sx = o.sx ?? 1;
    this.put(x, y, f[i + 4], f[i + 5], f[i + 2], f[i + 3], o.flip ? -sx : sx, o.sy ?? 1, f[i], f[i + 1], o.tint ?? WHITE, o.alpha ?? 1, o.rot ?? 0, o.flash ?? 0, Kind.Sprite, o.own ?? 0, o.at?.[0], o.at?.[1], o.z ?? 0, o.at ? (o.flat ? 2 : 1) : 0);
  }
  rect(x: number, y: number, w: number, h: number, c: Rgb, a = 1, rot = 0) { this.put(x, y, w / 2, h / 2, w, h, 1, 1, 0, 0, c, a, rot, 0, Kind.Rect, 0); }
  disc(x: number, y: number, rx: number, ry: number, c: Rgb, a = 1) { this.put(x, y, rx, ry, rx * 2, ry * 2, 1, 1, 0, 0, c, a, 0, 0, Kind.Disc, 0); }
  ring(x: number, y: number, rx: number, ry: number, c: Rgb, a = 1, thick = 1) { this.put(x, y, rx, ry, rx * 2, ry * 2, 1, 1, 0, 0, c, a, 0, 0, Kind.Ring, thick); }
  /** Adds light in soft steps. */
  glow(x: number, y: number, rx: number, ry: number, c: Rgb, a = 1) { this.put(x, y, rx, ry, rx * 2, ry * 2, 1, 1, 0, 0, c, a, 0, 0, Kind.Glow, 0); }

  end(l: Light) {
    const { gl, g } = this;
    if (!g || gl.isContextLost()) return;
    gl.viewport(0, 0, this.width, this.height); gl.disable(gl.BLEND);
    const share = (u: Program['u']) => {
      gl.uniform2f(u.view, this.width, this.height); gl.uniform2fv(u.origin, this.origin); gl.uniform2fv(u.grid, this.grid); gl.uniform2fv(u.sun, l.sun); gl.uniform1f(u.reach, l.reach);
      gl.uniform3fv(u.lit, l.lit); gl.uniform3fv(u.shade, l.shade); gl.uniform1f(u.time, l.time); gl.uniform1i(u.relief, 2);
    };
    [g.atlas, g.normals, g.relief, g.board].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    const ground = (sky: number) => {
      const { u, p } = g.ground;
      gl.useProgram(p); share(u); gl.bindVertexArray(g.full); gl.uniform1i(u.ground, 3); gl.uniform1f(u.sky, sky);
      gl.uniform2f(u.groundSize, this.board.width, this.board.height); gl.uniform2f(u.groundAt, this.origin[0] - this.margin[0], this.origin[1] - this.margin[1]);
      gl.uniform3fv(u.skyA, l.skyA); gl.uniform3fv(u.skyB, l.skyB); gl.uniform3fv(u.star, l.star); gl.uniform2fv(u.glare, l.glare);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const sprites = (from: number, to: number) => {
      if (to <= from) return;
      const { u, p } = g.sprite;
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(p); share(u); gl.bindVertexArray(g.vao); gl.bindBuffer(gl.ARRAY_BUFFER, g.inst);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, from * FLOATS, (to - from) * FLOATS);
      gl.uniform1i(u.tex, 0); gl.uniform1i(u.normals, 1); gl.uniform2f(u.texSize, this.atlas.json.w, this.atlas.json.h); gl.uniform3fv(u.sunView, l.sunView);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from); gl.disable(gl.BLEND);
    };
    ground(1); sprites(0, this.behind); ground(0); sprites(this.behind, this.n);
    gl.activeTexture(gl.TEXTURE0);
  }

  destroy() { this.g = null; this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
