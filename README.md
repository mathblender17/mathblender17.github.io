# Memory Card

Everything I've built, as save files on a 2002 console memory card. Each project is a spinning low-poly icon. The towers behind them are real: one per repo, tall as its commits.

## Run

```bash
npm install
npm run build
python -m http.server 5178
```

## Change something

- Add a save: a slot and a `<section class="save">` in `index.html`, an icon in `src/icons.js`. `npm run check` tells you what you missed.
- Refresh the towers: `npm run towers`, then `npm run build`.
- Everything is static. `app.js` is the built bundle and is committed, so GitHub Pages needs no build step.
