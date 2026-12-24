# Fresh verification replays

These checks ran on 2026-12-20. The original unit-test and browser transcripts
for the published manuscript remain unavailable.

## Client checks

Use the named revisions in separate checkouts. Install the checked-in client
lockfile with `npm --prefix client ci`, then run `npm run check` from the
repository root on Node.js 26.14.0. The fresh checks ran offline after
dependencies were prepared. Lint and the TypeScript and Vite production build
passed for both revisions.

| Source | Passing Vitest tests | Test files |
| --- | ---: | ---: |
| [Cited client baseline `4203c206`](https://github.com/docxology/h3-dymaxion/commit/4203c206859db73f39b5e5791012ef616a481ea4) | 31 | 5 |
| [Published edition source `90cf4ce`](https://github.com/docxology/h3-dymaxion/commit/90cf4cebbde493521f62861540dcb40287d786cf) | 33 | 5 |

## Archived browser build

The published source's production build was served over loopback. A Puppeteer
session used the Chrome DevTools Protocol with headless Chromium 156.0.8078.79
on macOS arm64 and `--in-process-gpu`. The harness restricted network access to
loopback, intercepted map tile requests with a local image, and aborted other
external requests. All viewports were 800 CSS pixels tall.

| Width (CSS pixels) | Sampled paths at resolutions 0–15 | Sampled paths at resolution 0 |
| ---: | ---: | ---: |
| 320 | 1,458 | 78 |
| 390 | 1,458 | 78 |
| 1,280 | 1,458 | 78 |

The wide-range check used keyboard events to set the resolution bounds and
switched to Dymaxion before counting its sampled SVG path elements. The
resolution-zero check separately exercised pointer and touch selection and
verified the visible selected-center marker at each width. The earlier
bounded check of the archived build received its HTML, JavaScript, and CSS
without reaching a visible geographic map.

Retained log SHA-256 values identify the fresh outputs. This summary does not
include copies of those logs.

| Check | Log SHA-256 |
| --- | --- |
| Cited client baseline | `5f365da07ce6b1e5da68c26e137e649dd8cf5ae60473753ca364e6b276d064aa` |
| Published source client | `0ece792e72a9198262601a20f91da61e571c5cc90f279e1251396fa81b45a2d1` |
| Wide-range browser check | `a540a74be41f0a45c7f2a131a333b0f77b45efdc5a0aa104dd456a456a2e54ec` |
| Resolution-zero browser check | `a73dd2e51271e4d660182c6b607ec9246ee6b0d8ec9bed9ef760943bdb161d97` |

The [checked measurement receipts](https://github.com/docxology/h3-dymaxion/blob/main/docs/manuscript/evidence/measurements.json)
on `main` supply the manuscript's geometry results, refreshed from the current
client lockfile; the archived source remains available for the earlier replay.
