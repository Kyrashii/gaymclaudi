import type { SpeciesId } from './species';

/** What every family says when it comes to visit, and what it leaves behind once it feels at home. */
export const GUESTS: Partial<Record<SpeciesId, { hello: string; gift: string; about: string }>> = {
  tulpino: { hello: 'dreht sich dreimal im Kreis und verliert dabei ein Blütenblatt.', gift: 'Gepresstes Blütenblatt', about: 'Es hat die Form eines Herzens. Fast.' },
  gluehmster: { hello: 'hat die Backen voll. Womit, verrät es nicht.', gift: 'Warmer Kieselstein', about: 'Wird nie kalt. Praktisch im Schuh.' },
  pfuetzli: { hello: 'hinterlässt auf dem Weg zu dir elf kleine Pfützen.', gift: 'Pfütze im Glas', about: 'Beschriftet mit: „Meine Beste“.' },
  pusteling: { hello: 'niest. Jetzt ist überall Flaum.', gift: 'Ein Wunsch zum Pusten', about: 'Noch unbenutzt.' },
  zwirp: { hello: 'landet auf deinem Kopf und bleibt erst mal da.', gift: 'Allererste Flugfeder', about: 'Sie ist sehr klein. Es ist sehr stolz.' },
  kuller: { hello: 'rollt herbei, rollt vorbei und kommt noch mal zurück.', gift: 'Kleiner Bruder', about: 'Ein Stein. Oder schläft er nur?' },
  flauderling: { hello: 'hängt sich kopfüber an deinen Finger.', gift: 'Foto vom Himmel', about: 'Es ist verkehrt herum. Oder du.' },
  raupion: { hello: 'krabbelt über deinen Schuh. Das dauert.', gift: 'Angeknabbertes Blatt', about: 'Der Rand sieht aus wie die Berge am Horizont.' },
  zirpel: { hello: 'spielt dir seine drei Töne vor. Alle drei sitzen!', gift: 'Notenblatt', about: 'Drei Töne. Darunter steht: „Von mir“.' },
  quaekchen: { hello: 'bläst sich auf, so groß es kann. Du tust beeindruckt.', gift: 'Schillernde Blase', about: 'Sie platzt einfach nicht.' },
  munkel: { hello: 'beugt sich vor und flüstert: „Mrrp.“', gift: 'Zettel mit Geheimnis', about: 'Darauf steht: „Mrrp.“' },
  kohlibri: { hello: 'steckt den Schnabel in deinen Kakao.', gift: 'Winziger Kakaobecher', about: 'Leer. Natürlich.' },
  schnecksel: { hello: 'war eigentlich gestern verabredet.', gift: 'Glitzersplitter', about: 'Ein kleines Stück Haus. „Wächst nach“, sagt es.' },
  schirmel: { hello: 'schwebt über dich, damit du nicht nass wirst. Es regnet gar nicht.', gift: 'Ein Tropfen Regen', about: 'Vom schönsten Regen des Jahres.' },
  mooslamm: { hello: 'steht neben dir und wächst ein bisschen.', gift: 'Mooskissen', about: 'Muss einmal in der Woche gegossen werden.' },
  lawinchen: { hello: 'schenkt dir einen Schneeball. Kein Wurf, ein Geschenk.', gift: 'Schneeball, unschmelzbar', about: 'Es nennt ihn Karotte.' },
  soeckchen: { hello: 'schaut nach, ob du zufällig die zweite Socke trägst.', gift: 'Loser Faden', about: 'Falls ihr euch mal verliert: einfach nachlaufen.' },
  bimmelzick: { hello: 'war schon zu hören, bevor es zu sehen war.', gift: 'Klöppelchen', about: 'Macht ganz leise: bim.' },
  maulwuerfel: { hello: 'kommt genau in der Mitte der Wiese aus dem Boden.', gift: 'Perfekter Würfel', about: 'Aus Erde. Alle Seiten zeigen die Sechs.' },
  kneifchen: { hello: 'winkt mit der großen Schere, dann mit der kleinen.', gift: 'Sandturm für die Tasche', about: 'Bitte nicht in den Wind stellen.' },
  bastelwurm: { hello: 'raschelt vor Aufregung.', gift: 'Papierstern', about: 'Gefaltet aus einem Plan für etwas viel Größeres.' },
};
export const FAMILIES = Object.keys(GUESTS) as SpeciesId[];
