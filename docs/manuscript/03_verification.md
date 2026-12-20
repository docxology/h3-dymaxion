# Evaluating placement, sampling, and distortion {#sec:verification}

Run the software checks from the repository root with the Node.js release in `.node-version`.

```sh
npm --prefix client ci
npm run check
```

To compare the measurement receipts byte for byte, use a separate checkout of the [archived measurement source](https://github.com/docxology/h3-dymaxion/tree/0ce33aa2e3289725a40a4b8e53d065285280e90c) on Linux x64. Use its pinned Node runtime and install its client lockfile with `npm --prefix client ci` before running the checks. For a fresh readback in another environment, run each script without `--check` and compare its JSON output with the archived receipt.

```sh
node docs/manuscript/evidence/measure.mjs --check
node docs/manuscript/evidence/coverage.mjs --check
node docs/manuscript/evidence/distortion.mjs --check
```

The software tests use an asymmetric H3 cell at `latLngToCell(37.77, -122.42, 8)` to expose swapped axes in the geographic adapter. They check the full boundary and compare the first vertex against `[37.768823, -122.416823]` in latitude and longitude degrees. They also test equivalent viewport longitude copies, point extents, and one bound for every resolution layer. The application test uses local Leaflet substitutes for its geographic branch and the actual SVG for its Dymaxion branch. It exercises keyboard resolution changes, switching views, and preservation of the previous geographic center and zoom. The production gate includes ESLint, TypeScript, and the Vite build. [@checks; @viewportchecks; @apptest]

Fresh offline checks on Node.js 26.14.0 passed 31 Vitest tests across five files at the [cited client baseline](https://github.com/docxology/h3-dymaxion/commit/4203c206859db73f39b5e5791012ef616a481ea4) and 33 across five files at the [published edition's source](https://github.com/docxology/h3-dymaxion/commit/90cf4cebbde493521f62861540dcb40287d786cf). Both checks also passed lint and the production build. The original unit-test transcript remains unavailable.

Fresh browser checks of the published source build used Chromium 156.0.8078.79 on macOS arm64 with Puppeteer and the Chrome DevTools Protocol. The checks used loopback serving, local tile responses, and in-process GPU mode. At viewport widths of 320, 390, and 1,280 CSS pixels, each 800 pixels tall, keyboard range changes and switching to Dymaxion produced 1,458 sampled cell path elements at resolutions 0–15. A separate run at the same viewports with resolution fixed at 0 produced 78 paths and verified pointer selection, touch selection, and a visible selected-center marker. These observations supplement an earlier bounded run in which the map did not become visible. The original browser transcript remains unavailable. [Replay procedures and log digests](https://github.com/docxology/h3-dymaxion/blob/48988375315c46accfe40bf167e2c16c11f5fcc9/docs/manuscript/evidence/verification-replays.md)

The measurement script loads the same projection, path, and sampling helpers the client uses. The archived Linux x64 run used Node.js 26.14.0, h3-js 4.5.0, d3-geo 3.1.2, and d3-geo-polygon 2.1.0. The [coordinate and path receipt](https://github.com/docxology/h3-dymaxion/blob/0ce33aa2e3289725a40a4b8e53d065285280e90c/docs/manuscript/evidence/measurements.json) supplies the point-grid, seam, and sampling workload results. The [center membership receipt](https://github.com/docxology/h3-dymaxion/blob/0ce33aa2e3289725a40a4b8e53d065285280e90c/docs/manuscript/evidence/coverage.json) records the exhaustive comparison. The [distortion receipt](https://github.com/docxology/h3-dymaxion/blob/0ce33aa2e3289725a40a4b8e53d065285280e90c/docs/manuscript/evidence/distortion.json) records the local estimates. The receipts include SHA-256 digests that tie their results to the relevant inputs.

A separate Darwin arm64 readback of the [later checked client](https://github.com/docxology/h3-dymaxion/commit/57add81aef0a2e143d912584259b5b4b27dc2505) matched the archived center membership and distortion results once platform and lockfile metadata were separated from the comparison. The point-grid maxima, seam results, and sample counts also matched. Some named-point residuals differed below the acceptance threshold. The values shown below are from the archived Linux receipts. The source citations identify the [reviewed code baseline](https://github.com/docxology/h3-dymaxion/tree/4203c206859db73f39b5e5791012ef616a481ea4). The archived measurement source and the published edition have their own revision identifiers.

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

## Which cell centers does the sampler find? {#sec:center-membership}

To evaluate completeness against a defined query, we checked H3 resolution 0 through 4 in the three windows above. Let `C_r(B)` be the identifiers whose H3 centers lie inside the closed geographic bounds of window `B`. The reference enumerates all resolution-zero cells and their descendants at resolution `r`, checks that the identifiers are unique, and compares the total with `getNumCells(r)`. The enumerations contain 122, 842, 5,882, 41,162, and 288,122 cells respectively. The script tests the centers returned by `cellToLatLng`. It accepts either side of the longitude cut for the antimeridian window and all longitudes for the full globe. It records a SHA-256 digest of sorted reference identifiers for every window and resolution. [@h3js; @h3grid]

Let `S_r(B)` denote the unique production samples. A match is an identifier in both sets. Missed centers belong to `C_r(B)` alone, and outside-center samples belong to `S_r(B)` alone. Center precision divides matches by `|S_r(B)|`. Center recall divides matches by `|C_r(B)|`. The receipt uses `null` when a denominator is zero. A cell can contain a viewport probe while its center lies outside. Polygon intersection and area coverage use different reference sets.

| Window | Res. | Center reference | Sampled | Matched | Missed | Outside |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Full globe | 0 | 122 | 78 | 78 | 44 | 0 |
| Full globe | 4 | 288,122 | 92 | 92 | 288,030 | 0 |
| San Francisco | 0 | 0 | 1 | 0 | 0 | 1 |
| San Francisco | 4 | 1 | 7 | 1 | 0 | 6 |
| Antimeridian | 0 | 2 | 5 | 2 | 0 | 3 |
| Antimeridian | 4 | 3,497 | 121 | 101 | 3,396 | 20 |

: Center membership at two resolutions. The receipt contains the complete comparison from resolution 0 through 4. {#tbl:center-counts}

![Production samples and an exhaustive H3 center reference for three windows from resolution 0 through 4. The figure separates matches, missed centers, and sampled cells whose centers fall outside the window.](figures/center-membership.png){#fig:center-membership}

San Francisco has an empty center reference through resolution 3, so center recall is undefined at those levels. At resolution 4, its single reference center is matched among seven sampled cells. At the antimeridian and resolution 4, 101 of the 121 samples have centers inside the window, and the reference contains 3,497 centers. That gives center precision of 83.5% and center recall of 2.89% under this rule.

A control keeps the count at 121 and places the probes at the midpoints of an 11-by-11 partition. In the antimeridian window at resolution 4, all 121 distinct midpoint samples have centers inside the window, and center recall rises to 3.46%. The difference isolates probe placement in this experiment. The application continues to use its endpoint-inclusive grid.

## Local stretch and area on the sphere {#sec:local-distortion}

A point can round-trip accurately while its neighbors stretch at different rates. To measure that stretch, the distortion check applies the client’s point helpers at the same 2,376 sites as the round-trip test. It treats a location as a unit vector `u` on the sphere and uses orthonormal unit tangents pointing east and north. Along either tangent `t`, the two probes at distance `h` are `cos(h)u + sin(h)t` and `cos(h)u − sin(h)t`. The algorithm projects those points and divides their positional difference by `2h`. Using radians for `h` gives one column of the local Jacobian in drawing units per radian of arc. The two columns measure the local east and north responses without applying the same longitude increment at every latitude.

The check computes both a coarse stencil with `h = 0.05°` and a fine stencil with `h = 0.025°`. It excludes unavailable or nonfinite results and degenerate matrices. It rejects a point when the relative Frobenius difference between the two centered matrices exceeds 0.001, using the norm of the fine matrix as the denominator. A second screen compares forward and backward one-sided matrices at the fine step, again divided by the norm of the fine centered matrix. It rejects a relative difference above 0.01. These filters screen sensitivity to the tested step sizes, including unstable stencils near cuts or changes in face. The admitted points use their fine centered estimate.

If `σmax` and `σmin` are the singular values of the fine Jacobian, anisotropy is `σmax / σmin`. It is one for equal stretch in every local direction. Area scale is `|det J|`, or the product of the singular values. The receipt divides the area scale by the independently admitted value at 0° N, 0° E for the same projection. This removes its configured uniform drawing scale and gives a dimensionless factor relative to one equatorial point. Large or small factors describe local projected area relative to that anchor. [@snyder1987; @snyder1992]

Spherical Mercator supplies an analytic check. The eastward geographic distance per radian of longitude is proportional to `cos(φ)`. Mercator’s x coordinate is proportional to longitude, so the derivative along the unit east tangent has magnitude proportional to `sec(φ)`. Differentiating the Mercator y coordinate gives the same scale in the north direction. Thus its expected anisotropy is one and its equator-normalized area is `sec²(φ)`. The check uses a tolerance of `0.00001` for absolute anisotropy error and for relative area-factor error, dividing the latter difference by `sec²(φ)`. It separately compares the measured equatorial determinant with the square of the installed Mercator scale, `100²`. [@snyder1987; @leafletmercator]

All 2,376 Mercator sites pass. The largest absolute anisotropy error is `4.11e-6`, and the largest relative area-factor error is `1.17e-11`. The equatorial determinant differs from the theoretical scale by a relative `3.17e-8`. At 80° latitude the measured relative area factor is 33.1634. The analytic agreement checks the tangent normalization and numerical procedure on the conformal route.

For Airocean, 2,365 of the 2,376 sites pass. Nine fail the paired-step screen and two fail the one-sided screen. The receipt records those eleven coordinates and their rejection reasons. Across admitted sites, the anisotropy median is 1.133 and the range is 1.003 to 1.255. The relative area factor has a median of 0.951 and a range of 0.905 to 1.023. Its reference is Airocean’s own equatorial determinant, so the factors describe spatial change within that projection. These statistics weight each admitted site equally.

![Local anisotropy and area scale estimated from the two spherical tangent directions. The area factor uses each projection's equatorial reference. The comparison reports the admitted and excluded stencil counts.](figures/local-distortion.png){#fig:local-distortion}
