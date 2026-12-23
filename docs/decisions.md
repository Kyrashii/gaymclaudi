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
- Kuchenschlacht is a tower defense where thieves have to carry the cake back out, so a lost slice can still be saved.
- Kuchenschlacht slows time to a fifth while a menu is open instead of pausing: no hurry on a phone, and no free planning either.
- Its maps are 9 by 13 tiles and lie down on wide screens, so tiles stay thumb-sized in both directions.
- Stars buy recipes and can be handed back at any time, so no choice in the recipe book is ever wrong.
