# Reproduce the manuscript measurements

The [measurement receipt](measurements.json) records the Node.js runtime, platform, library versions, and SHA-256 digests of the client lockfile and geometry helpers. The [measurement script](measure.mjs) runs locally with the client’s installed dependencies.

Use the Node.js version in [`.node-version`](../../../.node-version) and run these commands from the repository root.

```sh
npm --prefix client ci
node docs/manuscript/evidence/measure.mjs --check
```

Run the command without an option to inspect a fresh JSON receipt on stdout. Use `--write` when updating the frozen evidence for a changed method or toolchain. Review the resulting figures and article claims together. The checked edition uses Linux x64.

| Measurement | Units and inputs | What to infer |
| --- | --- | --- |
| Forward and inverse projections | Central angle in degrees, computed from a deterministic longitude-latitude grid with wrapped longitude differences. [Projection helpers](../../../client/src/utils/projections.ts) | Numerical self-consistency at the sampled points. Distortion, survey accuracy, and pole behavior require separate tests. |
| AirOcean seam clipping | Number of closed SVG pieces per base-resolution H3 cell. The audited seam fixture also records segment lengths in projection-plane SVG units. [Path construction](../../../client/src/utils/dymaxionPaths.ts) | How many pieces the installed renderer returns for a geographic cell. A piece is part of the same cell, and SVG lengths are in the drawing plane. |
| Bounded sampling | Unique H3 cell IDs per selected resolution. The script repeats the sampler over global, local San Francisco, and antimeridian-spanning windows. [Sampler](../../../client/src/utils/h3Cells.ts) | The sample workload under each fixed window. Plot fractions use all H3 cells at that resolution worldwide as the denominator. |

The spatial layers use [H3 cell geometry](https://h3geo.org/docs/core-library/overview/) and the pinned [D3 AirOcean projection](https://github.com/d3/d3-geo-polygon). The measurement script loads no map tiles or external datasets. The app’s tiled geographic view separately uses OpenStreetMap and follows its [tile usage policy](https://operations.osmfoundation.org/policies/tiles/).
