# h3-dymaxion — agent guidance

[Project documentation and manuscript index](docs/README.md)

An interactive web app that overlays Uber's H3 hexagonal grid on several map projections, including
Fuller's Dymaxion (icosahedral) projection. React + TypeScript built with Vite, rendered with
Leaflet, computed with `h3-js` and `d3-geo`. [`README.md`](README.md) is accurate about the feature
set, including its limitations; this file covers the structure and the trap.

## The root `package.json` is a delegator

There is no application at the root. Every root script forwards to the client with
`npm --prefix client run …`:

```
npm run dev    →  cd client && vite
npm run build  →  cd client && vite build
npm run test   →  cd client && vitest
npm run lint   →  cd client && eslint
```

So the real manifest, lockfile, ESLint config and TypeScript configs are all in
[`client/`](client/), and installing at the root does **not** install the app's dependencies. Run
`npm --prefix client ci` from the root using the Node.js version in
[`.node-version`](.node-version). Put application dependencies in the client manifest.

## Layout

- `client/src/` — the application. `client/` also holds `index.html`, `vite.config.ts`,
  `vitest.config.ts`, `eslint.config.js`, `tsconfig.json` / `tsconfig.app.json` / `tsconfig.node.json`
  and the lockfile.
- `client/README.md` — the client's own notes; `docs/api/` and `docs/examples/` at the root —
  reference material.
- `LICENSE` is present.

## Gates

- `npm test` (Vitest with Testing Library) and `npm run lint` (ESLint), each through the root script
  or run inside `client/`. `npm run build` additionally type-checks, which Vitest does not
  necessarily do — run the build before calling a TypeScript change done.
- No CI: `.github/` holds `dependabot.yml` only.

## Absences and hazards

- **The Robinson projection is approximate and falls back to Mercator** — the README says so and the
  code does it in `getProjection('robinson')`. That is a documented approximation, not a bug to
  "fix" by inventing a projection; if you replace it, say so in the README in the same change.
- H3 resolutions span 0–15, and the app default is a 2–5 range. The full range is large; a control
  that widens it can make the browser unresponsive without any test failing.
- Map tiles and any geodata are fetched at runtime. A blank map in a sandboxed or offline
  environment is a network condition, not a rendering defect.

## Working here

- Add UI under `client/src/`, a test beside it, and keep the projection list in the README in step
  with the code — the README's list is what a reader trusts.
- Prefer the existing projection interface (`getProjection`) over branching on projection names
  outside it, so a new projection cannot silently diverge from its fallbacks.
- Report whether you ran `npm run build` as well as `npm test`; the two cover different failures.

Basis: written 2026-11-02 against commit `d936a01`, from the file listing, the root and client
`README.md` files and the root `package.json`. No script was run.
