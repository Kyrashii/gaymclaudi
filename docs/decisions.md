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
- Café Zimtschnecke saves the whole day as plain data every few seconds, so a killed tab resumes mid-order.
- Café Zimtschnecke allows two dishes per station, so every dish button stays big enough for a thumb.
- Café Zimtschnecke is balanced by a bot that plays 75 days; its casual run decides goals and prices.
