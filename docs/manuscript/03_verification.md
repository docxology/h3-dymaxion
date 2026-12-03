# Verification and measurements {#sec:verification}

Run the software and measurement checks from the repository root with the Node.js release in `.node-version`.

```sh
npm --prefix client ci
npm run check
node docs/manuscript/evidence/measure.mjs --check
```

The software tests use an asymmetric H3 cell at `latLngToCell(37.77, -122.42, 8)` to expose swapped axes in the geographic adapter. They check the full boundary and compare the first vertex against `[37.768823, -122.416823]` in latitude and longitude degrees. They also test equivalent viewport longitude copies, point extents, and one bound for every resolution layer. The application test uses local Leaflet substitutes for its geographic branch and the actual SVG for its Dymaxion branch. It exercises keyboard resolution changes, switching views, and preservation of the previous geographic center and zoom. The production gate includes ESLint, TypeScript, and the Vite build. [@checks; @viewportchecks; @apptest]

The locked check passed all 31 Vitest tests across five files on Node.js 26.14.0. A separate production-build check used Chromium 156.0.8078.79 at viewport widths of 320, 390, and 1,280 CSS pixels, each at a height of 800 pixels. Playwright intercepted geographic tile requests and supplied a local fixture. The check exercised keyboard selection, touch and pointer inspection, switching views, and visibility of the selected cell’s center marker. The full Dymaxion resolution range produced 1,458 SVG cell path elements at each tested width. This count describes rendered elements, which can contain several clipped subpaths.

The measurement script loads the same projection, path, and sampling helpers the client uses. It ran on Node.js 26.14.0 with h3-js 4.5.0, d3-geo 3.1.2, and d3-geo-polygon 2.1.0. The receipt records those versions along with SHA-256 digests of the client lockfile and the measured utility sources. Checksums bind those inputs to the replay. The three measurements use an angular point grid, a census of resolution-zero SVG paths, and a fixed set of geographic windows. Each result can be reproduced from the checked receipt and project sources.

## Point round-trip residuals {#sec:round-trip-evaluation}

The point grid contains 2,376 locations. Latitude runs from −80° through 80° and longitude from −177.5° through 177.5°, each in 5° steps. Each helper projects every point and attempts to invert the result. Forward and inverse failures are counted separately. Mercator and Dymaxion use the same input grid, and the measurement compares the original geographic coordinates with their restored values before SVG serialization.

The residual is the spherical central angle between those positions. The script first wraps the longitude difference onto the shorter arc, then converts differences and latitudes to radians. If `h` is the sum of `sin²(Δφ/2)` and `cos(φ) × cos(φ′) × sin²(Δλ/2)`, the angle is `2 asin(√h)`, converted back to degrees. Clamping `h` to the interval from 0 to 1 protects the inverse trigonometric step from rounding. The central-angle form measures a common angular distance across latitudes. Component residuals are retained in the receipt as diagnostics.

| Projection helper | Forward failures | Inverse failures | Residuals above 0.0000001° | Maximum central angle |
| --- | ---: | ---: | ---: | ---: |
| D3 Mercator | 0 | 0 | 0 | 3.27 × 10⁻¹⁴° |
| D3 Airocean | 0 | 0 | 0 | 6.91 × 10⁻¹¹° |

: Round-trip results on the shared coordinate grid. Maxima are rounded from the checked measurement receipt. {#tbl:round-trip-results}

![Grid maxima and residuals at six named locations for both projection helpers. Forward and inverse failures are counted separately in the measurement receipt.](figures/round-trip-errors.png){#fig:round-trip-errors}

The Airocean grid maximum occurred at latitude −30° and longitude 102.5°. A separate check uses named points in San Francisco, Quito, Tokyo, Reykjavík, Cape Town, and Sydney. These residuals describe numerical self-consistency under the tested grid and dependencies. Area, shape, and distance distortion need a geographic reference external to the projection pair. The precision of serialized SVG paths needs a separate comparison using the emitted drawing coordinates.

## Split paths at the unfolded net {#sec:seam-evaluation}

The script renders each of the 122 H3 resolution-zero cells through the same Airocean geometry path as the application. It counts closed SVG subpaths from the emitted drawing commands and checks that their coordinates are finite. Of the base cells, 87 produce one piece, 31 produce two, three produce three, and one produces four. The seam fixture in [@fig:seam-paths] produces two pieces with four and seven emitted vertices. Its longest segment, including the closing segment of each piece, is 63.994 SVG drawing units before figure scaling. For comparison, the San Francisco resolution-three fixture produces one six-vertex piece. These results count fragments in the emitted geometry of the checked view.

## Sampling work by window and resolution {#sec:sampling-evaluation}

The three windows are the full globe, a window around San Francisco from 37.5° to 38° N and 122.8° to 122° W, and an antimeridian window from 10° S to 10° N running eastward from 170° E to 170° W. At each tested resolution the sampler schedules 121 probes per window, then deduplicates the cell identifiers. Each count in the table is for one resolution and one window. The full receipt records eleven resolutions and the bounds of each window.

| H3 resolution | Full globe sampled | San Francisco sampled | Antimeridian sampled | Global H3 cells |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 78 | 1 | 5 | 122 |
| 3 | 92 | 3 | 121 | 41,162 |
| 8 | 92 | 121 | 121 | 691,776,122 |
| 15 | 92 | 121 | 121 | 569,707,381,193,162 |

: Distinct sampled identifiers for four selected resolutions. The last column is the total H3 population at that resolution. [@h3grid] {#tbl:sampling-results}

![Each test window schedules 121 probes at each selected resolution. The curves show how many distinct H3 identifiers remain after deduplication at the tested resolutions.](figures/sampling-workloads.png){#fig:sampling-workloads}

Repeated positions in the same coarse cell explain the smaller counts in the San Francisco window. At higher resolutions, the local and antimeridian windows reach the probe bound. The denominator is `getNumCells(r)` from h3-js, which counts all H3 cells globally at that resolution, including pentagons. It serves as a reference cardinality. Area coverage and counts of cells intersecting a given window require separate geometry.
