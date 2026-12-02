# Ledgerline — Financial Decision Dashboard

Cost of capital (WACC), capital budgeting and working capital models with live results, charts, saved history and project comparison. Static HTML/CSS/JavaScript: no build step, no CDN, works offline. All data stays in your browser (localStorage).

Built from the FinSight project: the calculation engine (`js/finance.js`), chart library, form schema and validation rules are carried over unchanged; the interface was redesigned.

## Features
See [docs/FEATURES.md](docs/FEATURES.md). Formulas are in [docs/FORMULAS.md](docs/FORMULAS.md).

## Tech stack
Plain HTML, CSS and JavaScript (ES5-style IIFEs), inline SVG charts, bundled Figtree font, Node 14+ only for tests.

## Structure
```
index.html          app shell and pages
css/styles.css      base components (from FinSight)
css/theme.css       Ledgerline palette, sidebar, tabs, new pages, print rules
js/finance.js       calculation engine (pure functions, also loaded by tests)
js/charts.js        SVG charts
js/app.js           forms, validation, rendering, history, comparison, settings
fonts/ assets/      font files and favicon
tests/              finance.test.js
docs/               FORMULAS.md, FEATURES.md, DEPLOYMENT.md
.github/workflows/  deploy.yml (GitHub Pages)
```

## Run locally
Open `index.html` in a browser, or run `npm start` and visit http://localhost:8080.

## Tests
`npm test` (runs `node tests/finance.test.js`, 59 checks).

## Deploy
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Known limitations
- Tests cover the calculation engine only; UI behaviour was checked with a headless-browser smoke test that is not included in the repo.
- Input validation rules are the original FinSight rules; no extra upper bound on very large money values beyond finite-number checks.
- Storage keys keep the original `finsight-*` names so existing browser data carries over.
- Educational tool, not financial advice.
