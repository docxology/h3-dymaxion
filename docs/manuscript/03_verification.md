# What the tests establish {#sec:verification}

The geographic regression fixture uses `latLngToCell(37.77, -122.42, 8)`. Its first H3 vertex is approximately `[37.768823, -122.416823]` in latitude and longitude degrees. The test compares the complete sequence of adapted vertices with the default H3 boundary and checks those two numbers independently. Given their different magnitudes, a swap would put the latitude outside its valid range. The reviewed baseline already contains this fixture. The current `h3Cells.test.ts` also requires the same boundary in the Robinson fallback and checks that equivalent dateline-crossing views preserve the latitude of each vertex. [@checks]

The sampling tests compare the same antimeridian viewport in several longitude copies. The results include the southwest and northeast corner samples and a point at the dateline. A separate test feeds the sampler a viewport wider than one world and checks that every resolution stays within its 121-ID bound. The test observes the output of the sampler. A frame-time benchmark would specify the browser, viewport, and render budget.

The projection tests check forward and inverse coordinates at asymmetric points. The Dymaxion path test requires a finite SVG path for each H3 resolution-zero cell and uses `801bfffffffffff` as a seam case. It checks that the cell becomes two subpaths and that each edge is shorter than 65 SVG drawing units in the configured view. This qualifies the seam fixture and checks for a spurious edge across the unfolded net at that location.

The application test substitutes local Leaflet components for the geographic map. It drives the keyboard resolution controls, switches to the actual Dymaxion SVG, and checks that the previous geographic centre and zoom return when switching back through the Robinson fallback.

Run the locked checks from the repository root with the Node.js version in `.node-version`.

```sh
npm --prefix client ci
npm run check
```

The check passed on Node.js 26.14.0 with 31 Vitest tests in five files. It also completed ESLint, TypeScript checking, and the Vite production build. Visual alignment, frame time, and live basemap tiles require evidence under a stated browser and network configuration. [@checks; @viewportchecks]
