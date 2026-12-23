import type { Atlas } from './atlas';
import type { Glyphs } from './font';

export type Rgb = readonly [number, number, number];
export const rgb = (hex: string): Rgb => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

export interface DrawOptions {
  flip?: boolean;
  /** Radians, clockwise on screen. */
  rot?: number;
  sx?: number; sy?: number;
  tint?: Rgb;
  alpha?: number;
  /** 0..1 towards the tint colour, for hit flashes. */
  flash?: number;
  /** Extra self-glow, 0..1. */
  glow?: number;
}

const FLOATS = 20, MAX = 6000;
const WHITE: Rgb = [1, 1, 1];
enum Kind { Sprite, Rect, Disc, Ring }
/** 'atlas', 'font' or the name of an image from `setImage`. */
type Tex = string;
interface Picture { color: ImageData; normal: ImageData | null }

class Layer {
  data = new Float32Array(MAX * FLOATS);
  n = 0;
  runs: { tex: Tex; add: boolean; from: number }[] = [];
  clear() { this.n = 0; this.runs.length = 0; }
  /** Returns the offset to write to, or -1 when full. */
  slot(tex: Tex, add: boolean) {
    if (this.n >= MAX) return -1;
    const r = this.runs[this.runs.length - 1];
    if (!r || r.tex !== tex || r.add !== add) this.runs.push({ tex, add, from: this.n });
    return this.n++ * FLOATS;
  }
}

const SPRITE_VS = `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec4 posPivot; layout(location=2) in vec4 sizeScale; layout(location=3) in vec4 uvRect; layout(location=4) in vec4 tint; layout(location=5) in vec4 misc;
uniform vec2 view, texSize;
out vec2 vUv, vLocal; flat out vec4 vTint, vMisc; flat out float vFlip; flat out vec2 vSize;
void main() {
  vec2 p = (corner * sizeScale.xy - posPivot.zw) * sizeScale.zw;
  float c = cos(misc.x), s = sin(misc.x);
  vec2 at = misc.x == 0.0 ? floor(posPivot.xy + 0.5) : posPivot.xy;
  p = at + vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  gl_Position = vec4(p.x / view.x * 2.0 - 1.0, 1.0 - p.y / view.y * 2.0, 0, 1);
  vUv = (uvRect.xy + corner * uvRect.zw) / texSize; vLocal = corner * 2.0 - 1.0; vTint = tint; vMisc = misc; vFlip = sign(sizeScale.z); vSize = abs(sizeScale.xy * sizeScale.zw);
}`;
// misc: rotation, flash, kind, param (glow for sprites, thickness for rings)
const SHAPE = `
in vec2 vUv, vLocal; flat in vec4 vTint, vMisc; flat in float vFlip; flat in vec2 vSize;
uniform sampler2D tex, normals;
vec4 shade() {
  if (vMisc.z < 0.5) { vec4 t = texture(tex, vUv); return vec4(mix(t.rgb * vTint.rgb, vTint.rgb, vMisc.y), t.a * vTint.a); }
  float d = length(vLocal);
  if (vMisc.z > 1.5 && d > 1.0) discard;
  if (vMisc.z > 2.5 && d < 1.0 - vMisc.w * 2.0 / vSize.x) discard;
  return vTint;
}`;
const WORLD_FS = `#version 300 es
precision highp float;${SHAPE}
layout(location=0) out vec4 color; layout(location=1) out vec4 surface;
void main() {
  vec4 c = shade(); if (c.a < 0.004) discard;
  vec4 n = vec4(0.5, 0.8, 0.0, 1.0);
  if (vMisc.z < 0.5) { n = texture(normals, vUv); if (vFlip < 0.0) n.r = 1.0 - n.r; n.b = max(n.b, max(vMisc.w, vMisc.y * 0.8)); } else n.b = vMisc.z < 2.5 ? 0.0 : 1.0;
  color = vec4(c.rgb * c.a, c.a); surface = vec4(n.rgb * c.a, c.a);
}`;
const OVER_FS = `#version 300 es
precision highp float;${SHAPE}
out vec4 color;
void main() { vec4 c = shade(); if (c.a < 0.004) discard; color = vec4(c.rgb * c.a, c.a); }`;
const FULL_VS = `#version 300 es
layout(location=0) in vec2 corner; out vec2 uv;
void main() { uv = corner; gl_Position = vec4(corner * 2.0 - 1.0, 0, 1); }`;
const GROUND_FS = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D tex; uniform vec2 view, cam, texSize;
layout(location=0) out vec4 color; layout(location=1) out vec4 surface;
void main() { vec2 p = floor(vec2(uv.x, 1.0 - uv.y) * view) + cam; color = vec4(texture(tex, (p + 0.5) / texSize).rgb, 1); surface = vec4(0.5, 0.8, 0, 1); }`;
const LIGHT_VS = `#version 300 es
layout(location=0) in vec2 corner; layout(location=1) in vec4 posR; layout(location=2) in vec4 hue;
uniform vec2 view; out vec2 d; flat out vec4 vHue; flat out float vZ;
void main() { d = corner * 2.0 - 1.0; vHue = hue; vZ = posR.w; vec2 p = posR.xy + d * posR.z; gl_Position = vec4(p.x / view.x * 2.0 - 1.0, 1.0 - p.y / view.y * 2.0, 0, 1); }`;
const LIGHT_FS = `#version 300 es
precision highp float; in vec2 d; flat in vec4 vHue; flat in float vZ; uniform sampler2D normals; out vec4 color;
void main() {
  float r = length(d); if (r > 1.0) discard;
  vec2 xy = texelFetch(normals, ivec2(gl_FragCoord.xy), 0).rg * 2.0 - 1.0;
  vec3 n = vec3(xy, sqrt(max(0.0, 1.0 - dot(xy, xy)))), l = normalize(vec3(-d.x, d.y, vZ));
  float a = 1.0 - r * r; a *= a;
  color = vec4(vHue.rgb * vHue.a * a * (0.35 + 0.65 * max(0.0, dot(n, l))) * 0.5, 1);
}`;
const COMPOSE_FS = `#version 300 es
precision highp float; uniform sampler2D albedo, surface, light; uniform vec3 ambient, haze; uniform float vignette, fade; uniform vec2 view; uniform vec3 fadeTo; out vec4 color;
const float B[16] = float[](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 a = texelFetch(albedo, p, 0).rgb, l = texelFetch(light, p, 0).rgb * 2.0; float g = texelFetch(surface, p, 0).b;
  // Light falls off in steps with an ordered dither, so it reads as pixel art.
  float m = max(l.r, max(l.g, l.b)), dither = (B[(p.x & 3) + (p.y & 3) * 4] + 0.5) / 16.0;
  // Overlapping lamps saturate softly instead of burning out.
  float soft = 1.32 * (1.0 - exp(-m * 1.1)), q = floor(soft * 9.0 + dither * 0.9) / 9.0; if (m > 0.001) l *= q / m;
  vec3 c = a * (ambient * (1.0 - 0.6 * min(1.0, m)) + l); c = mix(c, max(c, a * 1.04), g) + l * haze;
  vec2 v = gl_FragCoord.xy / view * 2.0 - 1.0; c *= 1.0 - vignette * smoothstep(0.55, 1.5, length(v)) * (1.0 - g);
  color = vec4(mix(c, fadeTo, fade), 1);
}`;

interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }

/**
 * Low-resolution sprite renderer with live lighting: sprites carry normals from the 3D
 * pipeline, every light shades them, and the result is stepped and dithered.
 *
 * Per frame: begin(), then ground / sprite / disc / light in any order (sprites draw in call
 * order, so sort by y), `over.*` for things on top that ignore light, then end().
 */
export class Renderer {
  readonly gl: WebGL2RenderingContext;
  width = 1; height = 1;
  camX = 0; camY = 0;
  private world = new Layer();
  private top = new Layer();
  private layer = this.world;
  private lights = new Float32Array(256 * 8);
  private nLights = 0;
  private g: { sprite: Program; over: Program; ground: Program; light: Program; compose: Program; quad: WebGLBuffer; inst: WebGLBuffer; lightBuf: WebGLBuffer; vao: WebGLVertexArrayObject; lightVao: WebGLVertexArrayObject; fullVao: WebGLVertexArrayObject; atlas?: WebGLTexture; normals?: WebGLTexture; font?: WebGLTexture; ground_?: WebGLTexture; flat: WebGLTexture; images: Map<string, { color: WebGLTexture; normal: WebGLTexture | null }>; scene: WebGLFramebuffer; lit: WebGLFramebuffer; tAlbedo: WebGLTexture; tSurface: WebGLTexture; tLight: WebGLTexture } | null = null;
  private groundImage: ImageData | null = null;
  private groundOn = false;
  private pictures = new Map<string, Picture>();

  constructor(private canvas: HTMLCanvasElement, readonly atlas: Atlas, private font: Glyphs | null = null) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('Dieses Gerät kann kein WebGL 2.');
    this.gl = gl;
    // Phones drop the context when the tab sleeps; everything is rebuilt from the sources we keep.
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

  private texture(src: TexImageSource | null, repeat = false) {
    const { gl } = this, t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    return t;
  }

  private setup() {
    const { gl } = this, quad = gl.createBuffer()!, inst = gl.createBuffer()!, lightBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const vao = (buf: WebGLBuffer | null, size: number, attrs: number) => {
      const v = gl.createVertexArray()!;
      gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      if (buf) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, size, gl.DYNAMIC_DRAW);
        for (let i = 0; i < attrs; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, attrs * 16, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
      }
      return v;
    };
    const tAlbedo = this.texture(null), tSurface = this.texture(null), tLight = this.texture(null);
    this.g = {
      sprite: this.program(SPRITE_VS, WORLD_FS), over: this.program(SPRITE_VS, OVER_FS), ground: this.program(FULL_VS, GROUND_FS), light: this.program(LIGHT_VS, LIGHT_FS), compose: this.program(FULL_VS, COMPOSE_FS),
      quad, inst, lightBuf, vao: vao(inst, MAX * FLOATS * 4, 5), lightVao: vao(lightBuf, this.lights.byteLength, 2), fullVao: vao(null, 0, 0),
      atlas: this.texture(this.atlas.color), normals: this.texture(this.atlas.normal), font: this.font ? this.texture(this.font.image) : undefined, ground_: this.groundImage ? this.texture(this.groundImage, true) : undefined,
      flat: this.texture(new ImageData(new Uint8ClampedArray([128, 204, 0, 255]), 1, 1)), images: new Map(),
      tAlbedo, tSurface, tLight, scene: gl.createFramebuffer()!, lit: gl.createFramebuffer()!,
    };
    for (const name of this.pictures.keys()) this.upload(name);
    this.width = 0;
  }

  private targets() {
    const { gl } = this, g = this.g!, w = (this.width = this.canvas.width), h = (this.height = this.canvas.height);
    for (const t of [g.tAlbedo, g.tSurface, g.tLight]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, g.scene);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, g.tAlbedo, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, g.tSurface, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, g.lit);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, g.tLight, 0);
  }

  /** Tile that repeats across the whole world. Sides must be powers of two. */
  setGround(image: ImageData) {
    this.groundImage = image;
    if (!this.g) return;
    if (this.g.ground_) this.gl.deleteTexture(this.g.ground_);
    this.g.ground_ = this.texture(image, true);
  }

  /**
   * Extra picture next to the atlas, for example painted terrain or a backdrop. `normal` uses the
   * pipeline's format (r, g = direction, b = glow); without it the picture is lit evenly.
   * A picture with the same name is replaced.
   */
  setImage(name: string, color: ImageData, normal: ImageData | null = null) {
    this.dropImage(name);
    this.pictures.set(name, { color, normal });
    this.upload(name);
  }
  dropImage(name: string) {
    this.pictures.delete(name);
    const t = this.g?.images.get(name);
    if (!t) return;
    this.gl.deleteTexture(t.color); if (t.normal) this.gl.deleteTexture(t.normal);
    this.g!.images.delete(name);
  }
  private upload(name: string) {
    const p = this.pictures.get(name)!;
    this.g?.images.set(name, { color: this.texture(p.color), normal: p.normal && this.texture(p.normal) });
  }

  begin(camX: number, camY: number) {
    this.camX = Math.round(camX); this.camY = Math.round(camY);
    this.world.clear(); this.top.clear(); this.nLights = 0; this.groundOn = false; this.layer = this.world;
  }

  ground() { this.groundOn = true; }

  /** Everything drawn inside sits on top, in full brightness. `add` blends additively. */
  onTop(draw: () => void, add = false) {
    this.layer = this.top; this.add = add;
    draw();
    this.layer = this.world; this.add = false;
  }
  private add = false;

  private put(tex: Tex, x: number, y: number, px: number, py: number, w: number, h: number, sx: number, sy: number, u: number, v: number, uw: number, vh: number, c: Rgb, a: number, rot: number, flash: number, kind: Kind, param: number) {
    const i = this.layer.slot(tex, this.add);
    if (i < 0) return;
    const d = this.layer.data;
    d[i] = x; d[i + 1] = y; d[i + 2] = px; d[i + 3] = py; d[i + 4] = w; d[i + 5] = h; d[i + 6] = sx; d[i + 7] = sy;
    d[i + 8] = u; d[i + 9] = v; d[i + 10] = uw; d[i + 11] = vh; d[i + 12] = c[0]; d[i + 13] = c[1]; d[i + 14] = c[2]; d[i + 15] = a;
    d[i + 16] = rot; d[i + 17] = flash; d[i + 18] = kind; d[i + 19] = param;
  }

  /** World coordinates; the sprite's pivot lands on x, y. */
  sprite(frame: number, x: number, y: number, o: DrawOptions = {}) { this.spriteAt(frame, x - this.camX, y - this.camY, o); }
  /** Screen coordinates. */
  spriteAt(frame: number, x: number, y: number, o: DrawOptions = {}) {
    const f = this.atlas.json.frames, i = frame * 6, w = f[i + 2], h = f[i + 3], sx = o.sx ?? 1, sy = o.sy ?? 1, reach = (w + h) * Math.max(sx, sy);
    if (x < -reach || y < -reach || x > this.width + reach || y > this.height + reach) return;
    this.put('atlas', x, y, f[i + 4], f[i + 5], w, h, o.flip ? -sx : sx, sy, f[i], f[i + 1], w, h, o.tint ?? WHITE, o.alpha ?? 1, o.rot ?? 0, o.flash ?? 0, Kind.Sprite, o.glow ?? 0);
  }
  /** Part of a picture from `setImage`, its top left corner at the world position x, y. */
  image(name: string, u: number, v: number, w: number, h: number, x: number, y: number, o: DrawOptions = {}) { this.imageAt(name, u, v, w, h, x - this.camX, y - this.camY, o); }
  /** Screen coordinates. */
  imageAt(name: string, u: number, v: number, w: number, h: number, x: number, y: number, o: DrawOptions = {}) {
    const sx = o.sx ?? 1, sy = o.sy ?? 1;
    if (x > this.width || y > this.height || x + w * sx < 0 || y + h * sy < 0) return;
    this.put(name, x, y, 0, 0, w, h, sx, sy, u, v, w, h, o.tint ?? WHITE, o.alpha ?? 1, 0, o.flash ?? 0, Kind.Sprite, o.glow ?? 0);
  }
  rect(x: number, y: number, w: number, h: number, c: Rgb, alpha = 1, rot = 0) { this.put('atlas', x - this.camX, y - this.camY, w / 2, h / 2, w, h, 1, 1, 0, 0, 0, 0, c, alpha, rot, 0, Kind.Rect, 0); }
  rectAt(x: number, y: number, w: number, h: number, c: Rgb, alpha = 1) { this.put('atlas', x, y, 0, 0, w, h, 1, 1, 0, 0, 0, 0, c, alpha, 0, 0, Kind.Rect, 0); }
  disc(x: number, y: number, rx: number, ry: number, c: Rgb, alpha = 1) { this.put('atlas', x - this.camX, y - this.camY, rx, ry, rx * 2, ry * 2, 1, 1, 0, 0, 0, 0, c, alpha, 0, 0, Kind.Disc, 0); }
  ring(x: number, y: number, rx: number, ry: number, c: Rgb, alpha = 1, thick = 2) { this.put('atlas', x - this.camX, y - this.camY, rx, ry, rx * 2, ry * 2, 1, 1, 0, 0, 0, 0, c, alpha, 0, 0, Kind.Ring, thick); }

  measure(s: string) { let w = 0; for (const ch of s) w += (this.font?.map.get(ch)?.[2] ?? 4) + 1; return w - 1; }
  text(s: string, x: number, y: number, o: { color?: Rgb; alpha?: number; scale?: number; align?: 0 | 0.5 | 1; shadow?: Rgb | null; screen?: boolean } = {}) {
    if (!this.font) return;
    const k = o.scale ?? 1, a = o.alpha ?? 1, h = this.font.height, x0 = Math.round(x - (o.screen ? 0 : this.camX) - this.measure(s) * k * (o.align ?? 0.5)), y0 = Math.round(y - (o.screen ? 0 : this.camY));
    const run = (dx: number, dy: number, c: Rgb) => {
      let cx = x0 + dx;
      for (const ch of s) {
        const m = this.font!.map.get(ch);
        if (!m) { cx += 5 * k; continue; }
        if (ch !== ' ') this.put('font', cx, y0 + dy, 0, h / 2, m[2] + 1, h, k, k, m[0], m[1], m[2] + 1, h, c, a, 0, 0, Kind.Sprite, 0);
        cx += (m[2] + 1) * k;
      }
    };
    if (o.shadow !== null) { const c = o.shadow ?? [0.13, 0.08, 0.2]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) run(dx, dy, c); }
    run(0, 0, o.color ?? WHITE);
  }

  /** `height` lifts the lamp towards the viewer: low values rake, high values flatten. */
  light(x: number, y: number, radius: number, c: Rgb, power = 1, height = 0.45) {
    x -= this.camX; y -= this.camY;
    if (this.nLights >= 256 || x < -radius || y < -radius || x > this.width + radius || y > this.height + radius) return;
    const d = this.lights, i = this.nLights++ * 8;
    d[i] = x; d[i + 1] = y; d[i + 2] = radius; d[i + 3] = height; d[i + 4] = c[0]; d[i + 5] = c[1]; d[i + 6] = c[2]; d[i + 7] = power;
  }

  private drawLayer(l: Layer, p: Program) {
    if (!l.n) return;
    const { gl } = this, g = this.g!;
    gl.useProgram(p.p); gl.bindVertexArray(g.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, g.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, l.data, 0, l.n * FLOATS);
    gl.uniform2f(p.u.view, this.width, this.height); gl.uniform1i(p.u.tex, 0); if (p.u.normals) gl.uniform1i(p.u.normals, 1);
    l.runs.forEach((r, i) => {
      const n = (l.runs[i + 1]?.from ?? l.n) - r.from, font = r.tex === 'font', atlas = r.tex === 'atlas', image = g.images.get(r.tex), picture = this.pictures.get(r.tex);
      if (!font && !atlas && !image) return;
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, image ? image.normal ?? g.flat : g.normals!);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, image ? image.color : font ? g.font! : g.atlas!);
      gl.uniform2f(p.u.texSize, picture?.color.width ?? (font ? 256 : this.atlas.json.w), picture?.color.height ?? (font ? 256 : this.atlas.json.h));
      gl.blendFunc(gl.ONE, r.add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      // WebGL 2 has no base instance, so each run moves the pointers instead.
      for (let a = 0; a < 5; a++) gl.vertexAttribPointer(a + 1, 4, gl.FLOAT, false, FLOATS * 4, r.from * FLOATS * 4 + a * 16);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    });
  }

  end(o: { ambient: Rgb; haze?: Rgb; vignette?: number; fade?: number; fadeTo?: Rgb; clear?: Rgb }) {
    const { gl } = this, g = this.g;
    if (!g || gl.isContextLost()) return;
    if (this.canvas.width !== this.width || this.canvas.height !== this.height) this.targets();
    gl.viewport(0, 0, this.width, this.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, g.scene);
    gl.clearBufferfv(gl.COLOR, 0, [...(o.clear ?? [0, 0, 0]), 1]); gl.clearBufferfv(gl.COLOR, 1, [0.5, 0.8, 0, 1]);
    gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
    if (this.groundOn && g.ground_ && this.groundImage) {
      gl.useProgram(g.ground.p); gl.bindVertexArray(g.fullVao); gl.bindTexture(gl.TEXTURE_2D, g.ground_);
      gl.uniform2f(g.ground.u.view, this.width, this.height); gl.uniform2f(g.ground.u.texSize, this.groundImage.width, this.groundImage.height);
      gl.uniform2f(g.ground.u.cam, mod(this.camX, this.groundImage.width), mod(this.camY, this.groundImage.height));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.enable(gl.BLEND);
    this.drawLayer(this.world, g.sprite);

    gl.bindFramebuffer(gl.FRAMEBUFFER, g.lit);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]);
    if (this.nLights) {
      gl.useProgram(g.light.p); gl.bindVertexArray(g.lightVao); gl.bindBuffer(gl.ARRAY_BUFFER, g.lightBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.lights, 0, this.nLights * 8);
      gl.bindTexture(gl.TEXTURE_2D, g.tSurface); gl.uniform2f(g.light.u.view, this.width, this.height); gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nLights);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    const c = g.compose;
    gl.useProgram(c.p); gl.bindVertexArray(g.fullVao);
    [g.tAlbedo, g.tSurface, g.tLight].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.uniform1i(c.u.albedo, 0); gl.uniform1i(c.u.surface, 1); gl.uniform1i(c.u.light, 2);
    gl.uniform3fv(c.u.ambient, o.ambient); gl.uniform3fv(c.u.haze, o.haze ?? [0.05, 0.04, 0.03]); gl.uniform1f(c.u.vignette, o.vignette ?? 0.35); gl.uniform1f(c.u.fade, o.fade ?? 0); gl.uniform3fv(c.u.fadeTo, o.fadeTo ?? [0, 0, 0]); gl.uniform2f(c.u.view, this.width, this.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
    this.drawLayer(this.top, g.over);
  }

  destroy() { this.g = null; this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}

const mod = (a: number, n: number) => ((a % n) + n) % n;
