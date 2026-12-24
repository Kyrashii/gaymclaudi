/** The camera all rooms and figures share. Everything in the cases is placed in room units. */
export const RAUM = { w: 480, h: 288, scale: 25, pitch: 20, centerY: 4.5 } as const;
const c = Math.cos((RAUM.pitch * Math.PI) / 180), s = Math.sin((RAUM.pitch * Math.PI) / 180);
/** Room units to pixels in the picture. x runs right, y up, z towards the viewer. */
export const aufBild = (x: number, y: number, z: number) => ({ x: RAUM.w / 2 + x * RAUM.scale, y: RAUM.h / 2 - RAUM.scale * ((y - RAUM.centerY) * c - z * s) });
