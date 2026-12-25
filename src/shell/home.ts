import { Audio } from '@kit/audio';
import { haptic } from '@kit/settings';

/** Everything on the home page that reacts to a finger. Without it the page is still a list of links. */
interface Facts { title: string; genre: string; tagline: string; about: string; facts: string[]; look: string }
const $ = <T extends HTMLElement = HTMLElement>(s: string, from: ParentNode = document) => from.querySelector<T>(s)!;
const all = JSON.parse($('#spiele').textContent!) as Record<string, Facts>;
const tiles = [...document.querySelectorAll<HTMLElement>('[data-slug]')], order = tiles.map((t) => t.dataset.slug!);
const audio = new Audio();

/* ------------------------------------------------ stickers */
const read = (key: string): string[] => { try { return JSON.parse(localStorage.getItem(key) ?? '[]'); } catch { return []; } };
const write = (key: string, v: string[]) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } };
let saves: string[] = [];
try { saves = Object.keys(localStorage); } catch { /* private mode */ }
const been = order.filter((s) => saves.some((k) => k.startsWith(`spielebox:${s}:`)));
// Games that arrived since the last visit wear a sticker until somebody looks at them.
const known = read('spielebox:bekannt'), seen = new Set(known.length ? known : order);
for (const t of tiles) { if (been.includes(t.dataset.slug!)) t.dataset.been = ''; else if (!seen.has(t.dataset.slug!)) t.dataset.fresh = ''; }
if (!known.length) write('spielebox:bekannt', order);
const look = (slug: string) => { if (seen.has(slug)) return; seen.add(slug); write('spielebox:bekannt', [...seen]); tiles.find((t) => t.dataset.slug === slug)?.removeAttribute('data-fresh'); };
if (been.length) { const p = $('#been'); p.hidden = false; p.textContent = been.length === order.length ? 'Du warst schon in jeder Welt. Krümel ist beeindruckt.' : `Du warst schon in ${been.length} von ${order.length} Welten.`; }

/* ------------------------------------------------ a look inside */
const peek = $<HTMLDialogElement>('.peek'), again = $('[data-again]', peek), key = $<HTMLAnchorElement>('a.key', peek);
let at = '', diced = false;
function fill(slug: string, way = 0) {
  const g = all[slug], pic = $('.peek-pic', peek);
  at = slug; look(slug);
  peek.style.cssText = g.look;
  $('.peek-genre', peek).textContent = g.genre; $('#peek-title', peek).textContent = g.title; $('.peek-line', peek).textContent = g.tagline; $('.peek-about', peek).textContent = g.about;
  $('ul', peek).replaceChildren(...g.facts.map((f) => { const li = document.createElement('li'); li.textContent = f; return li; }));
  key.href = `/spiele/${slug}`; key.textContent = been.includes(slug) ? 'Weiterspielen' : 'Spielen';
  peek.scrollTop = 0;
  pic.classList.remove('left', 'right', 'drop');
  if (way || diced) { void pic.offsetWidth; pic.classList.add(diced ? 'drop' : way > 0 ? 'right' : 'left'); }
}
function open(slug: string, dice = false) {
  diced = dice; again.hidden = !dice; peek.classList.toggle('diced', dice);
  fill(slug);
  if (!peek.open) peek.showModal();
  key.focus({ preventScroll: true });
}
const turn = (way: number) => { diced = false; haptic('tick'); fill(order[(order.indexOf(at) + way + order.length) % order.length], way); };
const plain = (e: MouseEvent) => !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0;
for (const a of document.querySelectorAll<HTMLElement>('a.cell')) a.addEventListener('click', (e) => {
  // Whoever taps what they played last wants to play, not read.
  if (!plain(e) || 'own' in a.dataset) return;
  e.preventDefault(); haptic('tick'); open(a.dataset.slug ?? a.dataset.pick!);
});
$('[data-close]', peek).onclick = () => peek.close();
for (const b of peek.querySelectorAll<HTMLElement>('[data-turn]')) b.onclick = () => turn(Number(b.dataset.turn));
peek.addEventListener('click', (e) => { if (e.target === peek) peek.close(); });
peek.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') turn(-1); if (e.key === 'ArrowRight') turn(1); });
let x0 = 0, y0 = 0;
peek.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
peek.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6) turn(dx < 0 ? 1 : -1); }, { passive: true });

/* ------------------------------------------------ the dice */
const hop = (b: HTMLElement) => { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); };
const die = $('[data-dice]');
let rolled: string[] = [];
function roll() {
  // Worlds nobody has visited yet come first, and nothing twice in a row.
  const news = order.filter((s) => !been.includes(s) && !rolled.includes(s)), rest = order.filter((s) => !rolled.includes(s));
  if (!rest.length) rolled = [at];
  const pool = news.length ? news : rest.length ? rest : order.filter((s) => s !== at), slug = pool[Math.floor(Math.random() * pool.length)];
  rolled.push(slug);
  haptic('bump');
  audio.sfx({ wave: 'square', from: 300, to: 220, time: 0.05, gain: 0.08, soft: 1500, arp: [0, 5, 2, 7, 4, 9], echo: 0.2 });
  return slug;
}
die.onclick = () => { hop(die); const slug = roll(); setTimeout(() => open(slug, true), 420); };
again.onclick = () => { diced = true; fill(roll()); };

/* ------------------------------------------------ trinkets and signposts */
// Every trinket has a voice of its own; Krümel purrs.
const scale = [0, 2, 4, 7, 9, 12, 14, 16];
for (const b of document.querySelectorAll<HTMLElement>('[data-squeak]')) b.addEventListener('click', () => {
  const n = Number(b.dataset.squeak);
  haptic(n ? 'tick' : 'bump');
  if (n) audio.sfx({ wave: 'triangle', from: 440 * 2 ** (scale[n % scale.length] / 12), time: 0.32, gain: 0.3, arp: [0, 7, 12], echo: 0.5 });
  else audio.sfx({ wave: 'sawtooth', from: 52, to: 46, time: 1.1, gain: 0.3, attack: 0.2, soft: 320, vibrato: 0.25 });
  hop(b);
});
const links = [...document.querySelectorAll<HTMLAnchorElement>('.jump a')], shelves = links.map((a) => $(a.hash));
const mark = () => {
  const line = innerHeight * 0.45, end = scrollY + innerHeight > document.documentElement.scrollHeight - 40;
  let on = -1; shelves.forEach((s, i) => { if (s.getBoundingClientRect().top < line) on = i; }); if (end) on = links.length - 1;
  links.forEach((a, i) => (i === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
};
addEventListener('scroll', mark, { passive: true }); mark();
// Coming back with the back button: the page may be an old picture of itself.
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
