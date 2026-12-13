# H3 Dymaxion client

The browser app is built with Vite from [`src/main.tsx`](src/main.tsx). React renders the map and its controls, while `h3-js` computes indexes and cell boundaries.

Use the Node.js version pinned in [`.node-version`](../.node-version). From this directory, install the lockfile and run:

```sh
npm ci
npm run dev
```

The terminal prints the local address. The repository root delegates its `dev`, `test`, `lint`, and `build` scripts to this directory. From the root, install with `npm --prefix client ci` and run `npm run check` to execute the unit tests, lint, and build used by CI.

| Command in `client/` | Result |
| --- | --- |
| `npm test` | Run the Vitest suite once in jsdom. |
| `npm run test:watch` | Re-run related tests during development. |
| `npm run lint` | Check the client with the flat ESLint config. |
| `npm run build` | Type-check with `tsc -b` and write the static bundle to `dist/`. |
| `npm run preview` | Serve the built bundle for local inspection. |
| `npm run test:browser` | Build and test the production preview with headless Chromium. |

## Browser smoke test

From `client/`, with the locked dependencies installed, run:

```sh
npx --no-install playwright install --only-shell chromium
npm run test:browser
```

On a Linux host missing Chromium system libraries, add `--with-deps` to the install command. The browser job serves Vite on `127.0.0.1:4173` and uses a local PNG fixture for the basemap. At 320 and 1,280 CSS pixels it checks keyboard cell selection, the projected center marker, the controls layout, and recovery of the geographic viewport after switching projections.

Use the [component and utility reference](../docs/api/README.md) to locate implementation boundaries and the [examples](../docs/examples/README.md) to try the app and reuse its components.
