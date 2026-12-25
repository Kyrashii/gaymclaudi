/** Turns the picture on the canvas into a postcard: paper frame, name, stamp. Reads the canvas at once, before the browser clears it. */
export function postcard(src: HTMLCanvasElement, name: string, line: string): Promise<Blob | null> {
  // No more than about five times as high as wide would look like a card, so tall screens are cut above and below.
  const sw = src.width, sh = Math.min(src.height, Math.round(sw * 1.3)), sy = Math.round((src.height - sh) / 2), k = Math.max(1, Math.round(1200 / Math.max(sw, sh))), w = sw * k, h = sh * k, edge = Math.round(Math.max(w, h) * 0.035), foot = Math.round(Math.max(w, h) * 0.13);
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = w + edge * 2; c.height = h + edge + foot;
  g.fillStyle = '#fff6e4'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(src, 0, sy, sw, sh, edge, edge, w, h);
  g.strokeStyle = '#e3c398'; g.lineWidth = Math.max(2, edge / 9); g.strokeRect(edge, edge, w, h);
  const font = getComputedStyle(document.documentElement), text = (s: string, y: number, size: number, color: string, family: string, max: number) => { g.font = `${size}px ${family}`; g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(s, edge * 1.3, y, max); };
  const right = foot * 0.9, body = font.getPropertyValue('--font') || getComputedStyle(document.body).fontFamily;
  text(name, h + edge + foot * 0.36, foot * 0.42, '#4a2f45', body, c.width - edge * 3 - right); text(`Grüße aus Knopfhausen! ${line}`, h + edge + foot * 0.74, foot * 0.24, '#8a6673', body, c.width - edge * 3 - right);
  // The stamp is a button with four holes.
  const x = c.width - edge - foot * 0.4, y = h + edge + foot * 0.5, q = foot * 0.34, disc = (dx: number, dy: number, r: number, color: string) => { g.fillStyle = color; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); };
  disc(0, q * 0.12, q, '#a63f3a'); disc(0, 0, q, '#e2574f'); disc(0, 0, q * 0.72, '#f2796c'); for (const i of [-1, 1]) for (const j of [-1, 1]) disc(i * q * 0.24, j * q * 0.24, q * 0.12, '#4a2f45');
  return new Promise((done) => c.toBlob(done, 'image/png'));
}
