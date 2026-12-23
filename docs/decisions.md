# Decisions

- The site is called Setzkasten: a wooden typecase where every game gets a compartment and trinkets fill the rest.
- Static Astro output. Nothing needs a server yet, and saves live in localStorage.
- Games are found with `import.meta.glob`, so parallel work never meets in a shared list.
- The shared kit has no engine or entity system. Games differ too much; it only covers what every phone game needs.
- Sprites are rendered with three.js in Chromium instead of Blender: same language as the games, nothing extra to install.
- Rendered art is committed, so Vercel builds without a browser.
- Normals are stored next to the colours, so lamps can light sprites live.
- All sound is synthesised, which keeps games small and free of licences.
- Text uses Jersey 15. Pixelify Sans is only for logos, its 5 looks like an S.
- Funkelwacht is a survival game for one thumb in portrait. It uses the pipeline fully: crowds, headings, light.
- Funkelwacht keeps rules apart from drawing, so a bot can play whole nights in the tests.
- A resumed night restarts the boss at full strength and clears the crowd. Saving both was not worth the size.
- Tests run locally only, no GitHub Actions.
- Kullerputt draws live 3D at about a third of the screen resolution instead of sprites, because balls roll, courses tilt and the camera pans. Holes are plain data (`sim/holes`), physics is a pure 240 Hz simulation without a library.
- Kullerputt stores one known way round every hole in `sim/solutions.json`. The solver prefers putts that still drop when slightly off. The tests replay it, the tip button and the title screen show it. After changing a hole or the physics run `node src/games/kullerputt/tools/solve.mjs [hole]`.
- Kullerputt's cover comes from the game's own renderer (`tools/cover.mjs`), so it is not part of `npm run sprites`.
- Kullerputt counts a stroke the moment it is played, and a closed tab puts the ball back where it lay.
