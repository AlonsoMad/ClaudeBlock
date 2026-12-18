# ClaudeBlock

A thoughtful block breaker with a casino roguelike run loop. Vanilla JS, zero runtime
dependencies, no build step: `index.html` loads `src/*.js` as plain script tags.

## Develop

Open `index.html` in a browser, or serve the folder statically
(e.g. `npx serve .`). Node 22+ is only needed for the tooling below.

## Test

```
npm test
```

- `scripts/check-syntax.mjs` — parses every `src/*.js` file.
- `scripts/smoke.mjs` — loads all scripts in the exact order `index.html` declares
  them, inside a Node `vm` context with minimal browser stubs. All top-level code runs,
  including the in-code `console.assert` self-checks (level generator validation,
  roulette odds, hook/filter registration, unlock checks). Any load-time error or failed
  assertion exits non-zero. The game loop itself does not run.

## CI / CD

- **CI** (`.github/workflows/ci.yml`): runs `npm test` on every push and pull request.
- **CD** (`.github/workflows/deploy.yml`): when CI succeeds on `main`, deploys the static
  site (`index.html` + `src/`) to GitHub Pages.

One-time setup for deployments: **Settings → Pages → Build and deployment → Source →
GitHub Actions**. The site publishes at `https://<owner>.github.io/<repo>/` after the
first successful CD run on `main`.
