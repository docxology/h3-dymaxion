# H3 Dymaxion documentation

Start with the [project README](../README.md) to run the browser app.

| Task | Guide |
| --- | --- |
| Inspect a sampled cell, compare the views, or adapt a client component | [Worked examples](examples/README.md) |
| Check coordinate conventions, sample bounds, or component behavior | [Client API reference](api/README.md) |
| Install dependencies, test, lint, or build the client | [Client development guide](../client/README.md) |
| Read the technical paper or build its PDF and web editions | [Manuscript and rendering guide](manuscript/README.md) |
| Cite the paper or the software | [Citation metadata](../CITATION.cff) |

## Reproduce the paper’s evidence

The checked receipt records a Linux x64 run. Use that platform and the Node.js version in [`.node-version`](../.node-version) for a byte-for-byte comparison. Run from the repository root.

```sh
npm --prefix client ci
node docs/manuscript/evidence/measure.mjs --check
```

The receipt identifies the Node.js runtime, dependency versions, and source hashes for the coordinate, clipping, and sampling checks. It records round-trip errors for named points and a fixed coordinate grid, resulting path-fragment counts for the base H3 cells, and sampled index counts in fixed geographic windows. The reported fractions compare index counts. Estimating area coverage or generalizing numerical errors beyond the fixtures calls for a separate experiment. On another platform, run the script without `--check` to inspect its JSON on standard output. [Evidence runner](manuscript/evidence/measure.mjs) · [Checked receipt](manuscript/evidence/measurements.json)
