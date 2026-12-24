import type { BossId, FoeId } from '../sim/foes';

/** What Mirle writes about everybody she met, and what helps. */
export const PAGES: Record<Exclude<FoeId, 'nebelkind'> | BossId, { text: string; tip: string }> = {
  tropf: { text: 'Hüpft aus reiner Freude. Dass jemand im Weg steht, tut ihm hinterher sehr leid.', tip: 'Nach dem Hüpfer ruht er sich aus.' },
  distel: { text: 'Will eigentlich nur gestreichelt werden. Hat das Problem noch nicht gefunden.', tip: 'Warte, bis die Stacheln wieder liegen.' },
  kaefer: { text: 'Trägt seinen Schild seit der Taufe. Von hinten ist er ein ganz normaler Käfer.', tip: 'Von hinten treffen, oder mit dem Ahornflügler verwirren.' },
  blume: { text: 'Spuckt Samen, und zwar erstaunlich weit. Ihre Mutter ist sehr stolz.', tip: 'Schlag die Samen einfach zurück.' },
  fledder: { text: 'Hat Angst im Dunkeln und wohnt trotzdem in Höhlen. Die Miete ist günstig.', tip: 'Ein Hieb genügt. Es sind nur immer so viele.' },
  krabbe: { text: 'Läuft seitwärts, weil vorwärts schon jemand anderes macht.', tip: 'Roll zur Seite, wenn sie losklackert.' },
  assel: { text: 'Rollt sich ein, sobald sie sich schämt. Sie schämt sich oft und mit viel Schwung.', tip: 'Gegen die Wand laufen lassen. Dann ist ihr schwindlig.' },
  flocke: { text: 'Jede ist einzigartig. Das erzählt sie auch jedem, ungefragt.', tip: 'Mag überhaupt kein Feuer.' },
  wicht: { text: 'War mal ein Gänseblümchen. Redet nicht gern darüber.', tip: 'Er duckt sich, bevor er springt. Dann rollen!' },
  schaf: { text: 'Pustet jeden an, den es mag. Es mag alle.', tip: 'Stell dich nie zwischen Schaf und Abgrund.' },
  donner: { text: 'Kleine Wolke, große Gefühle. Weint nur Blitze.', tip: 'Es zielt genau unter sich. Einfach weitergehen.' },
  nebel: { text: 'Kann sich nie entscheiden und geht deshalb in beide Richtungen.', tip: 'Aus einem werden zwei. Der Wirbel erwischt beide.' },
  knurz: { text: 'König der Knollen. Seine Krone ist ein Blatt, sein Thron ist ein Loch.', tip: 'Knallnüsse holen ihn aus der Erde.' },
  klapp: { text: 'Wollte nur die Mühle reparieren. Das ist lange her, und die Mühle klemmt noch immer.', tip: 'Die Hakenranke öffnet den Deckel.' },
  widder: { text: 'Hat sich in einen Schneesturm verliebt. Es war einseitig.', tip: 'Glut taut sein Fell auf.' },
  dornling: { text: 'Der Kleinste von allen. Er wollte bloß, dass endlich mal jemand vorbeikommt.', tip: 'Alles, was du gelernt hast. Und dann zuhören.' },
  gans: { text: 'Hat sich aus allen Regenwolken ein Nest gebaut. Das Ei war eben kalt.', tip: 'Müde sitzt sie auf dem Nest. Dann hinübergleiten!' },
};
