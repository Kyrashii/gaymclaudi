import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { FRISCH, Fortschritt } from './fortschritt';
import { SFX, SONGS, murmel, type Lied } from './sound';
import { Amt } from './spiel/amt';
import { Ermittlung, type Umfeld } from './spiel/ermittlung';
import { Kruemel } from './spiel/kruemel';
import { Ui } from './ui/ui';
import './ui/ui.css';
import { bild, vorladen } from './view/bilder';
import { Buehne } from './view/buehne';

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input, view } = ctx, [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13), vorladen(bild.dinge)]);
  const buehne = new Buehne(new Renderer(ctx.canvas, atlas, font)), f = new Fortschritt(ctx.save('fortschritt', FRISCH));
  const ui = new Ui({ view, buehne, haptic, klang: (k, hoch = 0) => audio.sfx(SFX[k], hoch), murmel: (t) => murmel(audio, t) }, ctx.ui);
  let fall: Ermittlung | null = null, amt: Amt | null = null, akten: Kruemel | null = null, jetzt: Lied | null = null;
  const u: Umfeld = { ui, f, heim, pausierbar: (an) => ctx.pausable(an), lied(l) { if (l !== jetzt) { jetzt = l; audio.play(SONGS[l]); } audio.layer('eng', l === 'verdacht' || l === 'spuren' ? 1 : 0); } };
  const raeum = () => { fall?.schliesse(); amt?.schliesse(); akten?.schliesse(); fall = amt = akten = null; ui.raeum(); buehne.zeigePfeile = true; input.release(); };
  function heim() { raeum(); amt = new Amt(u, los, krumelakten); void amt.start(); }
  function los(id: string) { raeum(); ctx.pausable(true); fall = new Ermittlung(u, id); void fall.start(); }
  function krumelakten() { akten?.schliesse(); akten = new Kruemel(u, () => { akten = null; heim(); }); akten.start(); }

  ctx.pauseAction('Zurück zur Detektei', heim);
  let zieht = false, hell = true;
  input.on('down', (t) => { zieht = false; if (!buehne.imFeld(t.x, t.y)) t.owner = 'daneben'; });
  let vor = { x: 0, y: 0 }; input.on('down', (t) => { vor = { x: t.x, y: t.y }; hell = !buehne.dunkel || buehne.hell(t.x, t.y); if (buehne.dunkel && t.owner !== 'daneben') buehne.halte({ x: t.x, y: t.y }); });
  input.on('up', () => buehne.halte(null));
  input.on('move', (t) => { if (t.owner === 'daneben') return; if (buehne.dunkel) return buehne.halte({ x: t.x, y: t.y }); if (!zieht && Math.hypot(t.x - t.startX, t.y - t.startY) * view.css < 9) return; if (!zieht) { zieht = true; fall?.gezogen(); vor = { x: t.x, y: t.y }; return; } buehne.zieh(t.x - vor.x, t.y - vor.y); vor = { x: t.x, y: t.y }; });
  input.on('tap', (t) => { if (zieht || t.owner === 'daneben') return; if (ui.tippWeiter()) return; if (!hell) return; void fall?.tipp_(t.x, t.y); if (akten?.sucht) akten.tipp(t.x, t.y); else if (!akten) void amt?.tipp(t.x, t.y); });
  input.on('key', (k) => { if (k === 'ArrowLeft') buehne.zieh(60, 0); else if (k === 'ArrowRight') buehne.zieh(-60, 0); else ui.taste(k); });
  const ab = view.onResize(() => ui.lege());
  heim();

  const game: Game & { debug?: unknown } = {
    update(dt) { buehne.update(dt); }, render() { buehne.draw(); }, pause() { f.write(); },
    destroy() { ab(); raeum(); ui.destroy(); buehne.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { f, ui, buehne, heim, los, krumelakten, get fall() { return fall; }, get amt() { return amt; }, get akten() { return akten; } } });
  return game;
};
export default create;
