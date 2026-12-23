export interface ViewOptions {
  /**
   * How many game pixels the short side of the screen shows, at least. The real number is
   * a bit higher, because one game pixel always covers a whole number of device pixels.
   */
  short?: number;
  /** false gives a canvas at full device resolution, for games that are not pixel art. */
  pixel?: boolean;
}

export class Viewport {
  /** Size in game pixels. */
  width = 1;
  height = 1;
  /** CSS pixels per game pixel. */
  css = 1;
  /** Notch and home indicator, in game pixels. */
  safe = { top: 0, right: 0, bottom: 0, left: 0 };
  private listeners = new Set<(v: Viewport) => void>();
  private options: Required<ViewOptions> = { short: 216, pixel: true };

  constructor(readonly canvas: HTMLCanvasElement, private stage: HTMLElement) {
    new ResizeObserver(() => this.measure()).observe(stage);
    window.addEventListener('orientationchange', () => setTimeout(() => this.measure(), 250));
    this.measure();
  }

  configure(o: ViewOptions) {
    Object.assign(this.options, o);
    this.measure();
  }

  onResize(f: (v: Viewport) => void) {
    this.listeners.add(f);
    f(this);
    return () => void this.listeners.delete(f);
  }

  private measure() {
    const w = this.stage.clientWidth, h = this.stage.clientHeight, dpr = window.devicePixelRatio || 1;
    if (!w || !h) return;
    const scale = fitScale(Math.min(w, h) * dpr, this.options.short, this.options.pixel);
    this.css = scale / dpr;
    this.width = Math.ceil((w * dpr) / scale);
    this.height = Math.ceil((h * dpr) / scale);
    const { canvas } = this;
    if (canvas.width !== this.width || canvas.height !== this.height) { canvas.width = this.width; canvas.height = this.height; }
    canvas.style.width = `${this.width * this.css}px`;
    canvas.style.height = `${this.height * this.css}px`;
    canvas.style.imageRendering = this.options.pixel ? 'pixelated' : 'auto';
    this.stage.style.setProperty('--px', `${this.css}px`);
    const s = getComputedStyle(this.stage), inset = (side: string) => (parseFloat(s.getPropertyValue(`padding-${side}`)) || 0) / this.css;
    this.safe = { top: inset('top'), right: inset('right'), bottom: inset('bottom'), left: inset('left') };
    this.listeners.forEach((f) => f(this));
  }
}

/** Device pixels per game pixel. */
export function fitScale(shortDevicePx: number, short: number, pixel = true) {
  return pixel ? Math.max(1, Math.floor(shortDevicePx / short)) : 1;
}
