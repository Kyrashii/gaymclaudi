import { TAU } from '@kit/math';
import { H, W, type BossId } from './data';
import type { Bullet, PropWave, Script } from './world';

interface Phase { name: string; hp: number; time: number; script: Script; /** Things that float in, over and over; `at` is the pause between two. */ props?: PropWave }
interface BossDef { name: string; title: string; r: number; hello: string; bye: string; phases: Phase[] }
const { PI, sin, cos } = Math;

/** Bullets of one colour, for patterns that change direction in flight. */
const of = (list: Bullet[], c: number) => list.filter((b) => b.c === c && !b.dead);

export const BOSSES: Record<BossId, BossDef> = {
  mama: {
    name: 'Mama Wollmaus', title: 'Größte Fluse im Gürtel', r: 30, hello: 'Wer saugt hier so laut? Die Kleinen schlafen!', bye: 'Oh. Man kann ja wieder Sterne sehen. Hübsch.',
    phases: [
      { name: 'Wollknäuel', hp: 1500, time: 40, *script(w, f) {
        for (let k = 0; ; k++) {
          w.cast(f); for (let i = 0; i < 4; i++) { const m = w.many(12); w.ring(f, m, 58 + i * 3, (i * PI) / m + k * 0.2, { c: i % 2 ? 2 : 0 }); yield 0.55; }
          w.go(f, W / 2 + (k % 2 ? 46 : -46), 72 + (k % 3) * 10, 1.4); yield 0.7;
          for (let i = 0; i < 3; i++) { w.fan(f, w.many(3), 0.5, 92); yield 0.4; } yield 0.5;
        }
      } },
      { name: 'Stricknadeln', hp: 1700, time: 45, props: { at: 9, kind: 'fluse', xs: [50, 162] }, *script(w, f) {
        for (let k = 0; ; k++) {
          w.cast(f);
          // Two needles sweep towards each other and leave the middle open.
          const n = w.many(16);
          for (let i = 0; i < n; i++) { const u = i / n; for (const s of [-1, 1]) w.bullet(f.x + s * 22, f.y + 6, PI / 2 + s * (1.35 - u * 1.12), 118, { kind: 'nadel', c: 1 }); yield 0.07; }
          yield 0.45; w.go(f, 40 + w.rng.next() * (W - 80), 66 + w.rng.next() * 24, 1.1);
          for (let i = 0; i < 2; i++) { w.bullet(f.x, f.y, w.aim(f.x, f.y), 62, { kind: 'gross', c: 2, split: 1.25, n: w.many(10) }); yield 0.75; } yield 0.4;
        }
      } },
      { name: 'Schlaflied der Flusen', hp: 1900, time: 50, *script(w, f) {
        w.go(f, W / 2, 92, 1.2); yield 1;
        for (let a = 0, k = 0; ; k++) {
          a += 0.21; w.ring(f, w.many(3), 56, a, { c: 0 }); if (k % 2) w.ring(f, w.many(3), 56, -a * 0.8, { c: 2 }); yield 0.17;
          if (k % 34 === 33) { w.cast(f); w.fan(f, w.many(5), 0.8, 90, undefined, { kind: 'gross', c: 3 }); w.go(f, W / 2 + sin(k) * 40, 92, 1.6); yield 1; }
        }
      } },
    ],
  },
  wal: {
    name: 'Kleckerwal', title: 'Trinkt Milch, trifft nie', r: 34, hello: 'Hupsi! Wieder was verschüttet. War das wichtig?', bye: 'So sauber! Da traut man sich ja kaum zu kleckern.',
    phases: [
      { name: 'Milchfontäne', hp: 2300, time: 42, *script(w, f) {
        for (let k = 0; ; k++) {
          w.cast(f);
          // Drops rise first, then rain down over the whole width.
          for (let i = 0; i < 22; i++) { const a = -PI / 2 + w.rng.range(-0.95, 0.95); w.bullet(f.x, f.y - 16, a, w.rng.range(70, 125), { c: 1, turn: 0 }); yield 0.08 / (1 + w.rank * 0.3); if (i % 4 === 3) { for (const b of of(w.bullets, 1)) if (b.age > 0.55 && sin(b.a) < 0) { b.a = PI / 2 + (cos(b.a) > 0 ? -1 : 1) * 0.16; b.sp = 62 * (1 + w.rank * 0.17); } } }
          for (const b of of(w.bullets, 1)) if (sin(b.a) < 0) { b.a = PI / 2; b.sp = 66; }
          w.go(f, W / 2 + (k % 2 ? 44 : -44), 80, 1.5); w.fan(f, w.many(5), 1, 84, undefined, { kind: 'ring', c: 4 }); yield 1; w.fan(f, w.many(4), 0.8, 84, undefined, { kind: 'ring', c: 4 }); yield 1;
        }
      } },
      { name: 'Kekskarussell', hp: 2500, time: 45, props: { at: 10, kind: 'pfuetze', xs: [56, 156] }, *script(w, f) {
        w.go(f, W / 2, 86, 1);
        for (let k = 0; ; k++) {
          const s = k % 2 ? 1 : -1; w.cast(f);
          for (let i = 0; i < 15; i++) { w.ring(f, w.many(4), 72, i * 0.17 * s, { c: 3, turn: -0.45 * s, turnFor: 2.4 }); yield 0.15; }
          for (let i = 0; i < 2; i++) { w.bullet(f.x, f.y, w.aim(f.x, f.y), 74, { kind: 'gross', c: 2, split: 1, n: w.many(12) }); yield 0.8; }
        }
      } },
      { name: 'Große Welle', hp: 2900, time: 50, *script(w, f) {
        for (let k = 0; ; k++) {
          // Rows with a gap that wanders; the ship surfs along.
          const n = w.many(11), s = k % 2 ? 1 : -1; w.go(f, W / 2 + s * 30, 70, 1.8);
          for (let r = 0; r < 7; r++) { const g = W / 2 + s * sin(r * 0.62) * 66; for (let i = 0; i <= n; i++) { const x = (i / n) * W; if (Math.abs(x - g) > 25 - w.rank * 3) w.bullet(x, -6, PI / 2, 78, { c: 1 }); } yield 0.62; }
          w.cast(f); for (let i = 0; i < 3; i++) { w.fan(f, w.many(4), 0.7, 98, undefined, { kind: 'nadel', c: 0 }); yield 0.5; } yield 0.4;
        }
      } },
    ],
  },
  krabbe: {
    name: 'Dosenkrabbe Scheppert', title: 'Sammelt alles, gibt nichts her', r: 32, hello: 'Finger weg! Das ist kein Schrott, das ist eine Sammlung!', bye: 'Poliert ist es ja sogar noch mehr wert!',
    phases: [
      { name: 'Scherenschlag', hp: 2400, time: 48, *script(w, f) {
        for (let k = 0; ; k++) {
          w.go(f, W / 2 + (k % 2 ? 40 : -40), 74, 1); w.cast(f); yield 0.6;
          for (let r = 0; r < 4; r++) { for (const s of [-1, 1]) w.fan({ x: f.x + s * 34, y: f.y + 14 }, w.many(5), 1.1, 82 + r * 6, PI / 2 + s * 0.35 * (r % 2 ? 1 : -1), { c: 3 }); yield 0.36; }
          for (let i = 0; i < w.many(7); i++) { w.bullet(f.x, f.y + 8, w.aim(f.x, f.y), 130, { kind: 'nadel', c: 1 }); yield 0.08; } yield 0.7;
        }
      } },
      { name: 'Schraubenregen', hp: 2650, time: 51, *script(w, f) {
        for (let k = 0; ; k++) {
          w.cast(f); const s = k % 2 ? 1 : -1; w.go(f, W / 2 - s * 56, 72, 0.9); yield 0.9; w.go(f, W / 2 + s * 56, 72, 2.4);
          for (let i = 0; i < 14; i++) { w.bullet(f.x, f.y + 10, PI / 2 + 0.25 * sin(i), 74, { c: 0 }); if (i % 3 === 0) w.ring(f, w.many(7), 52, i * 0.4, { kind: 'ring', c: 4 }); yield 0.17; }
          yield 0.7;
        }
      } },
      { name: 'Alles muss raus', hp: 3100, time: 58, props: { at: 9, kind: 'schrott', xs: [60, 152] }, *script(w, f) {
        w.go(f, W / 2, 88, 1); yield 0.8;
        for (let k = 0; ; k++) {
          w.cast(f);
          // Everything stops in mid-air, then flies at the ship one after the other.
          const m = w.many(16); w.ring(f, m, 130, k * 0.3, { acc: -110, lo: 0, c: 5 }); yield 0.35; w.ring(f, m, 100, k * 0.3 + PI / m, { acc: -90, lo: 0, c: 5 }); yield 1.2;
          let i = 0; for (const b of of(w.bullets, 5)) { if (b.sp > 12) continue; b.acc = 130; b.hi = 108 * (1 + w.rank * 0.15); b.a = w.aim(b.x, b.y) + (i % 2 ? 0.12 : -0.12); b.c = 3; if (++i % 3 === 0) yield 0.06; }
          yield 0.5; w.ring(f, w.many(18), 60, k, { c: 0 }); yield 0.9;
        }
      } },
    ],
  },
  tinto: {
    name: 'Tintoretta', title: 'Große Künstlerin, acht Pinsel', r: 32, hello: 'Halt! Nicht wischen! Das ist mein Hauptwerk!', bye: 'Leere Leinwand … das ist MUTIG. Bravo!',
    phases: [
      { name: 'Schwungvolle Skizze', hp: 2600, time: 50, *script(w, f) {
        for (let k = 0; ; k++) {
          const s = k % 2 ? 1 : -1; w.go(f, W / 2 + s * 44, 76, 1.5); w.cast(f);
          for (let i = 0; i < 26; i++) { const a = PI / 2 + s * (1.2 - i * 0.092); w.bullet(f.x, f.y, a, 95 - i, { c: 1, turn: s * 0.35, turnFor: 2 }); if (i % 2) w.bullet(f.x, f.y, a - s * 0.18, 70, { c: 5, turn: s * 0.35, turnFor: 2 }); yield 0.055; }
          yield 0.4; w.fan(f, w.many(5), 0.9, 88, undefined, { c: 0 }); yield 0.9;
        }
      } },
      { name: 'Punktbild', hp: 2850, time: 52, props: { at: 9, kind: 'tropfen', xs: [70, 142] }, *script(w, f) {
        w.go(f, W / 2, 80, 1);
        for (let k = 0; ; k++) {
          w.cast(f);
          for (let i = 0; i < 5; i++) { w.bullet(f.x, f.y, PI / 2 + (i - 2) * 0.52 + (k % 2 ? 0.26 : 0), 92, { kind: 'gross', c: 5, split: 0.95 + (i % 2) * 0.35, n: w.many(8) }); yield 0.16; }
          yield 1; w.ring(f, w.many(14), 66, k * 0.4, { c: 2, turn: 0.5, turnFor: 1.8 }); yield 0.35; w.ring(f, w.many(14), 66, k * 0.4, { c: 2, turn: -0.5, turnFor: 1.8 }); yield 1;
        }
      } },
      { name: 'Das Meisterwerk', hp: 3450, time: 61, *script(w, f) {
        w.go(f, W / 2, 104, 1.2); yield 1;
        // A slowly turning flower with five petals.
        for (let i = 0; ; i++) {
          const a = i * 0.137, r = 46 + 26 * Math.abs(sin(a * 2.5));
          for (let j = 0; j < 3; j++) w.bullet(f.x, f.y, a + (j / 3) * TAU, r + 14, { c: j === 0 ? 0 : j === 1 ? 5 : 2 });
          yield 0.085 / (1 + w.rank * 0.3);
          if (i % 70 === 69) { w.cast(f); w.fan(f, w.many(3), 0.4, 110, undefined, { kind: 'nadel', c: 1 }); yield 0.7; }
        }
      } },
    ],
  },
  yeti: {
    name: 'Kalk-Yeti Brummfried', title: 'Seit Jahren nicht entkalkt', r: 34, hello: 'Brrrumm! Wer hat die Heizung angemacht?', bye: 'Hui, da drunter bin ich ja flauschig!',
    phases: [
      { name: 'Schneeballschlacht', hp: 2750, time: 50, *script(w, f) {
        for (let k = 0; ; k++) {
          w.go(f, 46 + w.rng.next() * (W - 92), 76, 1);
          for (let i = 0; i < 4; i++) { w.cast(f); w.fan({ x: f.x + (i % 2 ? 26 : -26), y: f.y }, w.many(3), 0.75, 84, undefined, { kind: 'gross', c: 4 }); yield 0.24; w.fan(f, w.many(6), 1.4, 64, undefined, { c: 1 }); yield 0.36; } yield 0.7;
        }
      } },
      { name: 'Tropfsteinhöhle', hp: 3050, time: 54, *script(w, f) {
        w.go(f, W / 2, 70, 1);
        for (let k = 0; ; k++) {
          // Icicles hang on the ceiling, blink and fall in a wave.
          w.cast(f); const n = 11 + Math.round(w.rank * 3), dir = k % 2;
          for (let i = 0; i < n; i++) { const j = dir ? n - 1 - i : i; w.bullet(((j + 0.5) / n) * W, 12, PI / 2, 1, { kind: 'nadel', c: 1, acc: 0 }); yield 0.05; }
          yield 0.5;
          const list = of(w.bullets, 1).filter((b) => b.sp < 3);
          for (let i = 0; i < list.length; i++) { list[i].acc = 190; list[i].hi = 190; if (i % 2) yield 0.12; }
          for (let i = 0; i < 2; i++) { w.ring(f, w.many(13), 56, k + i * 0.24, { c: 4 }); yield 0.5; } yield 0.2;
        }
      } },
      { name: 'Schneesturm', hp: 3650, time: 62, props: { at: 13, kind: 'eis', xs: [15, 197] }, *script(w, f) {
        w.go(f, W / 2, 84, 1); yield 0.8;
        for (let k = 0; ; k++) {
          const s = k % 2 ? 1 : -1; w.cast(f);
          for (let i = 0; i < 20; i++) { w.bullet(s < 0 ? -8 : W + 8, w.rng.range(-20, H * 0.62), s < 0 ? 0.42 : PI - 0.42, 74, { c: i % 3 ? 1 : 4 }); if (i % 5 === 0) w.ring(f, w.many(8), 60, i, { kind: 'ring', c: 2 }); yield 0.13 / (1 + w.rank * 0.25); }
          w.go(f, W / 2 - s * 40, 84, 1.2); yield 0.7; for (let i = 0; i < 3; i++) { w.fan(f, w.many(4), 0.6, 104, undefined, { kind: 'nadel', c: 0 }); yield 0.32; } yield 0.5;
        }
      } },
    ],
  },
  schmuddel: {
    name: 'Schmuddel', title: 'Schwarzes Loch mit Badeangst', r: 32, hello: 'Baden? ICH? Nein! Ich verschlucke einfach alles Wasser!', bye: 'Es kitzelt! Moment … ich war die ganze Zeit ein Stern?',
    phases: [
      { name: 'Verschluckte Socken', hp: 2950, time: 50, *script(w, f) {
        for (let k = 0; ; k++) {
          w.cast(f); const s = k % 2 ? 1 : -1;
          for (let i = 0; i < 18; i++) { w.ring(f, w.many(4), 74, i * 0.2 * s, { c: 5 }); if (i % 3 === 0) w.bullet(f.x, f.y, w.aim(f.x, f.y), 92, { c: 0 }); yield 0.14; }
          w.go(f, W / 2 + s * 42, 74 + (k % 3) * 12, 1.2); yield 1;
        }
      } },
      { name: 'Sog', hp: 3200, time: 52, *script(w, f) {
        w.go(f, W / 2, 96, 1); yield 0.6;
        for (let k = 0; ; k++) {
          // Dirt streams in from the rim, turns around and leaves as a ring.
          w.cast(f);
          for (let i = 0; i < 24; i++) { const a = w.rng.range(PI * 0.9, PI * 2.1), x = f.x + cos(a) * 150, y = f.y + sin(a) * 120; w.bullet(x, Math.max(-20, y), Math.atan2(f.y - y, f.x - x), 90, { c: 2 }); for (const b of of(w.bullets, 2)) if (Math.hypot(b.x - f.x, b.y - f.y) < 16) b.dead = true; yield 0.06; }
          for (const b of of(w.bullets, 2)) if (Math.hypot(b.x - f.x, b.y - f.y) < 40) b.dead = true;
          for (let i = 0; i < 3; i++) { const m = w.many(17); w.ring(f, m, 70, (i * PI) / m + k * 0.13, { c: i % 2 ? 5 : 0 }); yield 0.42; } yield 0.5;
        }
      } },
      { name: 'Ereignishorizont', hp: 3550, time: 56, props: { at: 15, kind: 'sog', xs: [50, 162] }, *script(w, f) {
        w.go(f, W / 2, 90, 1); yield 0.6;
        for (let k = 0; ; k++) {
          w.cast(f); const m = w.many(12);
          for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { w.ring(f, m, 88 - i * 8, i * 0.13 * s, { c: s < 0 ? 5 : 1, turn: 0.62 * s, turnFor: 2.6 }); yield 0.13; }
          yield 0.9; w.bullet(f.x, f.y, w.aim(f.x, f.y), 80, { kind: 'gross', c: 3, split: 1.1, n: w.many(14) }); yield 1; w.go(f, W / 2 + (k % 2 ? 34 : -34), 90, 0.9);
        }
      } },
      { name: 'Der kleine Stern', hp: 4000, time: 66, *script(w, f) {
        w.go(f, W / 2, 112, 1.4); yield 1.2;
        for (let i = 0; ; i++) {
          // Five rays that breathe, with a slow counter-spiral between them.
          const a = -PI / 2 + sin(i * 0.035) * 1.1;
          w.ring(f, 5, 92, a, { c: 3 }); if (i % 3 === 0) w.ring(f, 5, 92, a + 0.12, { c: 3 }); if (i % 5 === 0) w.ring(f, w.many(3), 50, -i * 0.09, { kind: 'ring', c: 5 });
          yield 0.13;
          if (i % 60 === 59) { w.cast(f); w.fan(f, w.many(5), 1, 80, undefined, { kind: 'gross', c: 0 }); yield 1.1; }
        }
      } },
    ],
  },
};
export const BOSS_IDS = Object.keys(BOSSES) as BossId[];
