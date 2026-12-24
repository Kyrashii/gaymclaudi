import type { DishId } from '../sim/data';

/** Height of each dish model, so toppings land on top. Belongs to sprites/food.sprite.ts. */
export const TOP: Record<DishId, number> = {
  haus: 0.5,
  kaffee: 0.62, kakao: 0.66, tee: 0.5, limo: 0.86, lampion: 0.86, punsch: 0.7, mondmilch: 0.86, schnecke: 0.42, keks: 0.24, apfel: 0.42, muschel: 0.36, lebkuchen: 0.82, schnuppe: 0.6, waffel: 0.32, pfann: 0.5, fisch: 0.36, crepe: 0.36, schmarrn: 0.4, mondkuchen: 0.44, pudding: 0.56, shake: 0.88, eis: 0.86, mochi: 0.4, schneeeis: 0.84, galaxie: 0.6, nektar: 0.72, kirsch: 0.56, blumenwaffel: 0.32, regenbogen: 0.92 };

