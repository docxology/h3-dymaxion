# h3-dymaxion follow-up

Report reproducible problems in [GitHub Issues](https://github.com/docxology/h3-dymaxion/issues).
Include the projection, resolution range, viewport, and whether the map tiles loaded.
Use the [test and build guide](docs/README.md) to verify changes.

## Projection and runtime work

- The Leaflet overlay keeps H3 vertices in latitude/longitude order and uses the nearest world copy at the antimeridian.
- The forward and inverse helpers use the same installed d3 projection. The Dymaxion view draws clipped cells as SVG, and Robinson is labeled as a Mercator fallback.
- The projection selector and resolution controls are mounted. Each resolution uses a bounded grid of sample points.
- The client manifest directly declares the imports used by the linter. The checked-in CI runs the same client test, lint, and build commands as `npm run check`.

The [projection reference](docs/api/README.md) explains the current rendering and sampling limits.
