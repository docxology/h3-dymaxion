# H3 Dymaxion Map

[![DOI 10.5281/zenodo.24796567](https://zenodo.org/badge/DOI/10.5281/zenodo.24796567.svg)](https://doi.org/10.5281/zenodo.24796567)

Inspect individual H3 cells on a tiled Mercator map or on a full-globe Dymaxion net. The browser computes cell indexes and boundaries with H3, then draws them with Leaflet or d3. Each selected cell has a geographic center and an H3 index that identifies it across both views.

## Getting started

Use the Node.js version in [`.node-version`](.node-version) and its bundled npm. From the repository root:

```sh
npm --prefix client ci
npm run dev
```

Open the address printed by Vite, usually `http://localhost:5173`. The lockfile lives in `client/`.

## Use the map

The app opens on Mercator at latitude 0°, longitude 0°, with H3 resolutions 2–5. Pan and zoom on the tiled map, or hover over a cell to highlight its visible neighbors. Choose a resolution interval within 0–15. The controls show H3’s average hexagon area for both ends of the interval.

Click or tap a rendered cell, or use **Sample resolution** and **Sample H3 index** under **Inspect a sample**. The inspector reports the cell’s resolution, **Cell type**, geographic center, and area on the H3 sphere. Dymaxion also reports how many pieces the renderer draws for that cell. The title area counts sampled IDs, and the legend marks the active selection.

| Projection setting | View |
| --- | --- |
| Mercator | Interactive OpenStreetMap basemap with geographic H3 boundaries. |
| Dymaxion | Full-globe Airocean SVG with the H3 grid, net outline, and graticule. Switch back to Mercator to resume the tiled viewport. |
| Robinson | Mercator fallback. |

Each resolution draws cells identified from a fixed grid of at most 121 sample points. The tiled map samples the visible geographic bounds, while Dymaxion samples the globe. The sets can differ when you switch views. Gaps reflect sampling, and the count describes the rendered sample. Use the H3 hook for a containing-cell lookup at a specific coordinate.

The tiled view uses OpenStreetMap. The browser fetches map tiles at runtime. H3 cell calculations run locally, so a tile network error can leave the basemap blank while the H3 layer still renders. [Worked examples](docs/examples/README.md) · [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/)

## Development

Install the locked client dependencies and run the client gate:

```sh
npm --prefix client ci
npm run check
```

`npm run check` runs Vitest, ESLint, and the TypeScript and Vite build. CI also runs the manuscript source checks, the evidence and figure checks, and the Playwright browser suite. The full set is defined in [`.github/workflows/ci.yml`](.github/workflows/ci.yml); run it from the repository root with:

```sh
python3 docs/manuscript/render.py --check
python3 -B -m unittest discover -s docs/manuscript -p test_render.py
node docs/manuscript/evidence/measure.mjs --check
node docs/manuscript/evidence/coverage.mjs --check
node docs/manuscript/evidence/distortion.mjs --check
node docs/manuscript/figures/generate-figures.mjs --check
(cd client && npx --no-install playwright install --only-shell chromium)
npm --prefix client run test:browser
```

The measurement receipts in CI were recorded on Linux x64 with the Node.js version in [`.node-version`](.node-version); see the [measurement guide](docs/manuscript/evidence/README.md) for the refresh workflow. The static output is `client/dist/`. After a build, use `npm --prefix client run preview` to inspect it locally.

- [Client development guide](client/README.md)
- [Components, H3 helpers, and coordinate conventions](docs/api/README.md)
- [Documentation index](docs/README.md)

## Paper and citation

*Rendering H3 Cells on Mercator and Dymaxion Maps* explains coordinate order and projection seams. Its reproducible evidence tests round trips, measures local scale and anisotropy, and compares the fixed-grid sampler with an enumerated set of H3 cells whose centers lie inside each test window. [Manuscript source and rendering guide](docs/manuscript/README.md) · [Reproduce the evidence](docs/README.md#reproduce-the-papers-evidence)

> Friedman, D. A. (2026). *Rendering H3 Cells on Mercator and Dymaxion Maps*. Zenodo. [10.5281/zenodo.24796567](https://doi.org/10.5281/zenodo.24796567)

[Zenodo preprint](https://zenodo.org/records/24796567) · [GitHub release `manuscript-v1`](https://github.com/docxology/h3-dymaxion/releases/tag/manuscript-v1)

Use the preferred citation for the paper and the software entry for the application. [`CITATION.cff`](CITATION.cff)

## License

The source is available under the [MIT License](LICENSE). The basemap carries [OpenStreetMap contributor attribution](https://www.openstreetmap.org/copyright). [H3 documentation](https://h3geo.org/) · [Fuller’s Dymaxion Map](https://www.bfi.org/about-fuller/big-ideas/dymaxion-map/)

<!-- docxology-public-standard -->
## Public-repository standard

This repository follows the docxology public-repository standard
([`docs/repository-standard.md`](docs/repository-standard.md)).

- **Documentation:** [`docs/README.md`](docs/README.md) · [`docs/documentation-index.md`](docs/documentation-index.md) · [`docs/verification.md`](docs/verification.md)
- **Guides:** [`docs/guides/getting-started.md`](docs/guides/getting-started.md) · [`docs/guides/testing.md`](docs/guides/testing.md) · [`docs/guides/manuscript-rendering.md`](docs/guides/manuscript-rendering.md) · [`docs/guides/versioning-and-releases.md`](docs/guides/versioning-and-releases.md)
- **Manuscript:** [`docs/manuscript/README.md`](docs/manuscript/README.md)
- **API reference:** [`docs/api/README.md`](docs/api/README.md)
- **Tests:** `npm --prefix client ci && npm run check` (see [`tests/`](tests/) and CI under [`.github/workflows/`](.github/workflows/))
- **License:** see [`LICENSE`](LICENSE)
- **Citation:** see [`CITATION.cff`](CITATION.cff) and [`CHANGELOG.md`](CHANGELOG.md)

