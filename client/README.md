# H3 Dymaxion client

The browser app is built with Vite from [`src/main.tsx`](src/main.tsx). React renders the map and its controls, while `h3-js` computes indexes and cell boundaries.

Use the Node.js version pinned in [`.node-version`](../.node-version). From this directory, install the lockfile and run:

```sh
npm ci
npm run dev
```

The terminal prints the local address. The repository root delegates its `dev`, `test`, `lint`, and `build` scripts to this directory. From the root, install with `npm --prefix client ci` and run `npm run check` to execute the same three checks as CI.

| Command in `client/` | Result |
| --- | --- |
| `npm test` | Run the Vitest suite once in jsdom. |
| `npm run test:watch` | Re-run related tests during development. |
| `npm run lint` | Check the client with the flat ESLint config. |
| `npm run build` | Type-check with `tsc -b` and write the static bundle to `dist/`. |
| `npm run preview` | Serve the built bundle for local inspection. |

Use the [component and utility reference](../docs/api/README.md) to locate implementation boundaries and the [examples](../docs/examples/README.md) to try the app and reuse its components.
