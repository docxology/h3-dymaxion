# Reproduce the manuscript measurements

The measurement scripts run locally with the client’s installed dependencies. Each checked receipt records the Node.js runtime, platform, relevant library versions, and SHA-256 digests of its inputs.

Use the Node.js version in [`.node-version`](../../../.node-version) and run these commands from the repository root.

```sh
npm --prefix client ci
node docs/manuscript/evidence/measure.mjs --check
node docs/manuscript/evidence/coverage.mjs --check
node docs/manuscript/evidence/distortion.mjs --check
```

Run a script without an option to inspect a fresh JSON receipt on stdout. Use `--write` when updating the frozen evidence for a changed method or toolchain. Review the resulting figures and article claims together. The checked edition uses Linux x64.

## Refresh receipts after a client lockfile change

Every receipt hashes `client/package-lock.json`, so a dependency-update PR invalidates the checked receipts. The receipts also compare the runtime, platform, architecture, package versions, and input digests byte for byte. Regenerate them on Linux x64 with the Node.js version in `.node-version` (the checked receipts record Node.js 26.14.0; the `ubuntu-latest` GitHub Actions runner is Linux x64), then refresh the figures and verify the tree:

```sh
npm --prefix client ci
node docs/manuscript/evidence/measure.mjs --write
node docs/manuscript/evidence/coverage.mjs --write
node docs/manuscript/evidence/distortion.mjs --write
node docs/manuscript/figures/generate-figures.mjs
# Rasterize each changed SVG with librsvg 2.60.0 at 2x zoom, for example:
rsvg-convert --zoom 2 --output docs/manuscript/figures/map-routes.png \
  docs/manuscript/figures/map-routes.svg
node docs/manuscript/figures/generate-figures.mjs --write-raster-manifest
node docs/manuscript/evidence/measure.mjs --check
node docs/manuscript/evidence/coverage.mjs --check
node docs/manuscript/evidence/distortion.mjs --check
node docs/manuscript/figures/generate-figures.mjs --check
```

Run the evidence scripts in that order: `coverage.mjs` hashes `measurements.json`, and the figures read all three receipts. Commit the refreshed receipts, SVGs, PNGs, and raster manifest together so the dependency-only PR passes the receipt and figure checks.

| Measurement | Units and inputs | What to infer |
| --- | --- | --- |
| Forward and inverse projections | Central angle in degrees, computed from a deterministic longitude-latitude grid with wrapped longitude differences. [Projection helpers](../../../client/src/utils/projections.ts) | Numerical self-consistency at the sampled points. Distortion, survey accuracy, and pole behavior require separate tests. |
| AirOcean seam clipping | Number of closed SVG pieces per base-resolution H3 cell. The audited seam fixture also records segment lengths in projection-plane SVG units. [Path construction](../../../client/src/utils/dymaxionPaths.ts) | How many pieces the installed renderer returns for a geographic cell. A piece is part of the same cell, and SVG lengths are in the drawing plane. |
| Bounded sampling | Unique H3 cell IDs per selected resolution. The script repeats the sampler over global, local San Francisco, and antimeridian-spanning windows. [Sampler](../../../client/src/utils/h3Cells.ts) | The sample workload under each fixed window. Plot fractions use all H3 cells at that resolution worldwide as the denominator. |
| Center coverage | Cell counts from exhaustive H3 enumeration at resolutions 0–4. The reference uses the H3 library’s reported cell centers and closed window bounds. An equal-budget midpoint grid is included as a control alongside the production sampler. [Script](coverage.mjs) · [Receipt](coverage.json) | Precision divides matched centers by sampled IDs. Recall divides matched centers by reference IDs. A zero denominator gives `null`. A cell can contain a probe inside the window while its center falls outside. |
| Local projection distortion | Derivatives estimated from nearby east and north offsets on the sphere, sampled at two step sizes. The receipt records the stability checks and normalization. [Script](distortion.mjs) · [Receipt](distortion.json) | The singular-value ratio describes local shape stretch. Relative areal scale uses a stated normalizer for each projection. Both summarize the retained sample points. |

The spatial layers use [H3 cell geometry](https://h3geo.org/docs/core-library/overview/) and the pinned [D3 AirOcean projection](https://github.com/d3/d3-geo-polygon). A separate experiment with a polygon-intersection reference would be needed to measure geographic area coverage. The measurement scripts run offline. The app’s tiled geographic view uses OpenStreetMap and follows its [tile usage policy](https://operations.osmfoundation.org/policies/tiles/).
