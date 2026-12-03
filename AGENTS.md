# Working on H3 Dymaxion

Start with the [project README](README.md) and [documentation index](docs/README.md). The browser app lives in [`client/`](client/README.md). The root package delegates its application commands to the client.

## Install and verify

Use the Node.js version in [`.node-version`](.node-version), then run from the repository root:

```sh
npm --prefix client ci
npm run check
```

`npm run check` runs the unit tests, ESLint, and the TypeScript and Vite production build. CI uses the same Node.js pin and command. Use `npm test`, `npm run lint`, or `npm run build` to repeat an individual gate. CI also checks the manuscript sources and runs the renderer unit tests. The PDF and standalone HTML use a separately pinned Template workflow. [Manuscript and rendering guide](docs/manuscript/README.md)

## Source boundaries

- Add UI under [`client/src/`](client/src/) and keep tests alongside the code. Client dependencies and lockfile updates belong in `client/`.
- Keep geographic `[latitude, longitude]` values, d3 `[longitude, latitude]` input, and projected `[x, y]` values distinct. Document changes to projections and fallbacks in the same patch as the implementation. [Client API](docs/api/README.md)
- Use the existing H3 rendering limits when changing a resolution control. Keep the UI limits, defaults, and examples aligned with the implementation. [Worked examples](docs/examples/README.md)
- OpenStreetMap tiles require network access. For local or automated checks, verify the H3 geometry independently of tile availability and use explicit fixtures where tests exercise the basemap.
