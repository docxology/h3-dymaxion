# H3 Dymaxion documentation

Start with the [project README](../README.md) to run the browser app.

| Task | Guide |
| --- | --- |
| Inspect a sampled cell, compare the views, or adapt a client component | [Worked examples](examples/README.md) |
| Check coordinate conventions, sample bounds, or component behavior | [Client API reference](api/README.md) |
| Install dependencies, test, lint, or build the client | [Client development guide](../client/README.md) |
| Download the published PDF, standalone HTML, and evidence | [Manuscript release](https://github.com/docxology/h3-dymaxion/releases/tag/manuscript-v1) |
| Check the manuscript sources or build an edition from your checkout | [Manuscript and rendering guide](manuscript/README.md) |
| Reproduce the experiments and interpret their denominators | [Measurement guide](manuscript/evidence/README.md) |
| Check the tracked SVGs and PNG rasters or rebuild the manuscript figures | [Figure workflow](manuscript/README.md#update-the-figures) |
| Cite the paper or the software | [Citation metadata](../CITATION.cff) |

## Reproduce the paper’s evidence

The checked evidence records Linux x64 runs. Use that platform and the Node.js version in [`.node-version`](../.node-version) for byte-for-byte comparisons. Run from the repository root.

```sh
npm --prefix client ci
node docs/manuscript/evidence/measure.mjs --check
node docs/manuscript/evidence/coverage.mjs --check
node docs/manuscript/evidence/distortion.mjs --check
```

The three receipts cover [coordinates and seam clipping](manuscript/evidence/measurements.json), [sampled center coverage](manuscript/evidence/coverage.json), and [local distortion](manuscript/evidence/distortion.json). Center coverage counts H3 identifiers against a geographic reference window. Distortion compares small displacements on the sphere with displacements in the drawing plane. Consult the measurement guide for units, boundary rules, and the scope of each result. On another platform, run the scripts without `--check` to inspect their JSON on standard output. A client lockfile change invalidates the checked receipts; follow the [refresh workflow](manuscript/evidence/README.md#refresh-receipts-after-a-client-lockfile-change) to regenerate them and the figures. [Measurement guide](manuscript/evidence/README.md)

## Repository standard and navigation

- [documentation-index.md](documentation-index.md) — complete index of repository and standard documents
- [repository-standard.md](repository-standard.md) — docxology public-repository standard followed here
- [verification.md](verification.md) — reproducible verification commands and scope
- [guides/getting-started.md](guides/getting-started.md) · [guides/testing.md](guides/testing.md) · [guides/manuscript-rendering.md](guides/manuscript-rendering.md) · [guides/versioning-and-releases.md](guides/versioning-and-releases.md)
- [manuscript/README.md](manuscript/README.md) — manuscript sources and build/validation notes
- [api/README.md](api/README.md) — API reference index
