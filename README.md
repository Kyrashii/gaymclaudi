# Setzkasten

A box of browser games for the phone. Astro site, one folder per game, everything static.

```sh
npm install
npm run dev                  # http://localhost:4321
npm test                     # rules and kit, a few seconds
npm run build && npm run e2e # phone checks on the built site
npm run check                # types, tests, build and e2e in one go
npm run sprites -- <game>    # 3D models to pixel art (needs Chromium: npx playwright install chromium)
```

Tests run locally only; there is no CI on purpose. Hosting: import the repository in Vercel, `vercel.json` has the settings. Rendered art is committed, so the build needs no browser.

## How to add a game

Create `src/games/<slug>/`. Nothing outside that folder needs a change: the home page, the route `/spiele/<slug>`, the tests and the sprite pipeline find it on their own. Please keep it that way, several games are built at the same time.

| File | |
| --- | --- |
| `meta.ts` | Default-exports a `GameMeta` (title, tagline, colours, `view.short`). `shelf` picks the shelf on the home page (without it the game stands under "Frisch ausgepackt"), `genre` is the short word in its preview. UI texts are German. |
| `index.ts` | Default-exports `CreateGame`: gets a `GameContext`, returns `{ update, render, pause, destroy }`. |
| `art/cover.png` | Required. Square frames in a row, 128 px each, `cover.frames` in `meta.ts`. The home page shows it whole, with the name below. |
| `sprites/*.sprite.ts` | Optional 3D models for the pipeline. |
| `*.test.ts` | Optional, found by Vitest. Test rules that can really break, for example with a bot that plays. |
| `e2e.mjs` | Optional phone checks for this game, see `funkelwacht/e2e.mjs`. |

```ts
import { FloatingStick, type CreateGame } from '@kit';

const create: CreateGame = (ctx) => {
  const save = ctx.save('progress', { best: 0 });
  const stick = new FloatingStick(ctx.input, ctx.view);
  const g = ctx.canvas.getContext('2d')!;
  let x = 50;
  ctx.pausable(true); // shows the pause button; switch it off in your own menus
  return {
    update(dt) { x += stick.read().x * 60 * dt; }, // always 1/60 s
    render() { g.clearRect(0, 0, ctx.view.width, ctx.view.height); g.fillRect(x, 50, 8, 8); },
    pause() { save.write(); }, // also called when the tab is hidden
  };
};
export default create;
```

What the shell does for you: loading curtain, pause sheet with sound settings, pause on tab change and on the back gesture, wake lock, safe areas, whole-pixel scaling, no page scroll or zoom.

- **Coordinates** are game pixels. `view.short` is the least number of them on the short side (216 suits 30 px figures). `view: { pixel: false }` gives a full-resolution canvas instead.
- **Menus and HUD** go into `ctx.ui` as HTML; use a class prefix of your own. The build keeps CSS files in `src/games/<slug>/` to that game (`tools/scope-css.mjs`), so nothing in them can style the page outside `.stage`. `.key` is the shared button. The top right 54 px belong to the pause button. Put the main buttons where a thumb reaches, at least 48 px high.
- **Audio**: `ctx.audio.sfx({...})` and `ctx.audio.play(song)` synthesise everything, no files. See `funkelwacht/sound.ts`. `ctx.audio.open()` hands out the audio context and its buses for games with an engine of their own.
- **Renderer** (optional): `Renderer` draws atlas sprites with live lights that use the normals from the pipeline. `setImage` adds pictures of your own, such as painted terrain. Canvas 2D or three.js are fine too.
- **Debugging**: open the page with `?debug` and use `__game` in the console.
- **Saves**: only add fields to the defaults, old saves get them automatically. Anything else needs `version` and `migrate`.

`funkelwacht` is the reference for quality: rules without drawing in `sim/`, drawing in `view/`, menus in `ui/`. Quality bar: playable with one thumb from 320 px width up, content for hours rather than minutes, progress that lasts, a run that survives a killed tab, sound for every action, and art of its own.

## 3D models to pixel art

A sheet is a small three.js model plus a `pose` function. The pipeline renders it at four times the size from every heading, lets the pixels vote on a material, shades with a hue-shifted ramp, draws the outline and packs `art/atlas.png`, `atlas.n.png` (normals and glow) and `atlas.json`.

```ts
import { S, sheet } from '@sprites';

export default sheet({
  name: 'slime', scale: 14, dirs: [0, 45, 90, 135, 180], // the runtime mirrors the rest
  clips: { move: { frames: 6, fps: 9 } },
  build(k) {
    const skin = k.mat('#6fbf59'), eye = k.mat('#2b1d33', { flat: true, weight: 4 }); // weight keeps tiny details
    const body = k.sdf(S.melt(0.2, S.egg(0, 0.4, 0, 0.5, 0.4, 0.5), S.ball(0, 0.8, 0, 0.2)), skin, [[-0.8, -0.2, -0.8], [0.8, 1.2, 0.8]]);
    const root = k.group([0, 0, 0], body, k.ball(0.1, eye, [0.2, 0.5, 0.45]), k.ball(0.1, eye, [-0.2, 0.5, 0.45]));
    return { root, pose: ({ a }) => root.scale.set(1, 1 + Math.sin(a) * 0.15, 1) };
  },
});
```

`+z` looks at the camera, `y = 0` is the ground. `standalone: true` writes a plain strip (covers, portraits, icons). `--only a,b` redraws just those sheets into `.tmp/preview-<game>.png`; look at that picture often. Finish with a full run.

Fonts: Jersey 15 and Pixelify Sans, both SIL Open Font License.
