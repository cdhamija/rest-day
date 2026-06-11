# Rest Day 💜

A tiny, kind, single-page app for logging rest days without guilt.
One click guides you through a deep breath, then logs your rest day —
no accounts, no streaks, no judgment. Everything stays in your browser's
localStorage.

**Live:** https://cdhamija.github.io/rest-day/

## Run it

No build needed to use it — `css/tailwind.css` is committed pre-built:

```sh
node serve.js          # serves at http://localhost:4321
```

…or just open `index.html` in a browser. To deploy, upload the folder
(minus `node_modules/` and `src/`) to any static host.

## Develop

The styles are compiled Tailwind. After changing classes in `index.html`
or `js/app.js`, rebuild:

```sh
npm install            # once
npm run build:css      # compile css/tailwind.css (minified)
npm run watch:css      # …or rebuild on every change
```

`css/style.css` holds all hand-written motion styles (the breath
sequence, rings, hearts) and is served as-is.

## Structure

```
index.html          markup + design tokens (via tailwind.config.js)
css/tailwind.css    compiled utilities (generated — don't edit)
css/style.css       animations & micro-interactions
js/app.js           storage, empathetic logic, breath choreography
serve.js            dependency-free static server for local use
src/input.css       Tailwind entry point for the build
```

## Behavior notes

- One rest day per calendar day; repeat clicks are acknowledged kindly,
  not duplicated.
- The Grace Report's message adapts to the current rest stretch
  (1–2 days vs. 3+ consecutive days vs. a fresh start).
- `prefers-reduced-motion` disables all animation, including the
  breath sequence (logging becomes instant).
- History lives under the localStorage key `rest-day:skips`.
