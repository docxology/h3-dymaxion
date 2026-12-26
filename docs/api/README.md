# H3 Dymaxion client API

The components and helpers live in the Vite client. Import them from files under `client/src/` when adapting the app.

## Coordinate conventions

| Value | Order and meaning |
| --- | --- |
| `MapState.center`, `H3Cell.center`, and each `H3Cell.bounds` vertex | `[latitude, longitude]` in geographic degrees. |
| Argument to a d3 projection returned by `getProjection` | `[longitude, latitude]` in geographic degrees. |
| Output of `projectCoordinates` | Planar `[x, y]` in the configured d3 projection’s coordinate units. |
| Geographic Leaflet polygon position | `[latitude, longitude]` in geographic degrees. |

[State and cell types](../../client/src/types/index.ts) · [Projection implementation](../../client/src/utils/projections.ts)

## Core components

### `Map`

Pass a `MapState` as `initialState`. It selects the initial geographic center and zoom, a projection, and the lower and upper H3 resolutions to draw. `DEFAULT_MAP_STATE` starts at `[0, 0]`, Leaflet zoom 2, and H3 resolutions 2–5 with Mercator. The range determines the sampled H3 layers. Zoom describes the geographic view independently of H3 resolution. Pass optional `controls` as a React node to place custom controls above the sample inspector in the sidebar.

Projection and resolution changes update the view and sampling after mount. The center and zoom initialize the Leaflet map when it mounts. On Leaflet's `moveend`, `onStateChange` receives the current `initialState` fields with the center and zoom replaced by the geographic viewport values. `App` stores those two fields and uses them when Leaflet mounts again after a trip to Dymaxion. `App` owns the map settings and `Map` owns the selected cell. The tiled Mercator and Robinson views request OpenStreetMap tiles. Dymaxion renders a full-globe SVG with a net outline, a 10° graticule, and locally generated H3 cells. Its d3 stream clips cells at the projection seams. [Map component](../../client/src/components/Map.tsx) · [Application composition](../../client/src/App.tsx) · [Dymaxion paths](../../client/src/utils/dymaxionPaths.ts)

### `MapControls`

The app mounts the projection selector and the two resolution controls. The parent owns state. When composing the control separately, pass the selected projection, lower and upper H3 resolutions, and their change handlers. Use integer resolution values in the supported range, with the minimum no greater than the maximum. The displayed area is the average hexagon area from H3 in square kilometres or square metres. [Map controls](../../client/src/components/MapControls.tsx) · [Application composition](../../client/src/App.tsx)

### `CellInspector`

The map passes unique sampled H3 indexes to the inspector. Dymaxion includes only cells with a drawable SVG path. **Sample resolution** lists the resolutions present in those indexes, and **Sample H3 index** lists the indexes at the active resolution. Changing `Sample resolution` clears the current selection. The minimum and maximum resolution controls change the range of layers sampled by the map. The map shows details while the selected index remains in the sample set. **Cell type**, **Cell center**, and **H3 spherical area** describe that one cell. **Dymaxion pieces** counts the subpaths in its SVG path. Each cell keeps one H3 index across all subpaths. The inspector offers at most 16 resolutions and 121 cell indexes per resolution, apart from the placeholder option. [Inspector](../../client/src/components/CellInspector.tsx) · [Sampling implementation](../../client/src/utils/h3Cells.ts) · [H3 cell area](https://h3geo.org/docs/api/misc/#cellarea)

## Hooks

### `useH3`

| Member | Behavior |
| --- | --- |
| `resolution` | The hook’s current H3 resolution. `useH3(initialResolution = 2)` sets the initial value at mount. |
| `setResolution(value)` | Changes the resolution for subsequent renders. For both initialization and updates, `NaN` becomes 2. Other values are rounded down and then clamped to 0–15. |
| `getHexagon(lat, lng)` | Returns the H3 index containing the coordinate, the cell center, and boundary vertices. H3 also has pentagonal cells. |
| `getHexagonsInBoundingBox(north, south, east, west)` | Returns unique cells containing sampled coordinates. The bounds can cross the antimeridian. The result covers up to 11 positions per axis, including its endpoints, at the current resolution. |
| `getNeighbors(id)` | Pass a canonical H3 ID such as `getHexagon(...).id`. Returns the radius-one H3 neighbors at that ID’s resolution, excluding the supplied cell. |

`getHexagon` and `getNeighbors` delegate point and index handling to `h3-js` and propagate its errors. Pass finite geographic coordinates for point lookup and a valid canonical H3 cell ID for neighbor lookup.

Bounds are finite degrees in north, south, east, west order. Nonfinite bounds, north below south, or a latitude interval outside the poles yield an empty list. The sampler intersects latitude with −90° to 90°, wraps longitude to `[−180°, 180°)`, and traverses the longitude interval eastward from west. West 170° and east −170° cross the antimeridian. A raw east-to-west difference of at least 360° in magnitude requests a full turn, as with west −180° and east 180°. A collapsed axis contributes one probe position. The sampler visits rows from south to north and records each layer's distinct cell IDs in first-seen order. The bounds helper returns at most 121 cells for one resolution. The map can sample up to 1,936 cells across all 16 layers. A valid point-sized extent yields one sample. Each returned cell holds at least one probe. Cells that intersect the bounds can be missed between probes. [Sampling measurements](../manuscript/evidence/README.md)

When reusing the hook, call the setter when the resolution changes. The initial resolution is used at mount. [Hook source](../../client/src/hooks/useH3.ts) · [Hook tests](../../client/src/hooks/useH3.test.ts) · [Sampling tests](../../client/src/utils/h3Cells.test.ts)

## Utilities

### Projections

`getProjection(type)` returns a shared mutable d3 projection. Treat the returned instance as read-only so callers and path rendering keep the same configuration. `projectCoordinates([latitude, longitude], type)` accepts finite degrees and latitude within ±90°. It passes finite longitude to d3 without applying the bounds sampler's wrapping rule. It returns planar coordinates or `null` when the input fails those checks or d3 supplies no finite result. `unprojectCoordinates([x, y], type)` returns a finite inverse in latitude-first order. It returns `null` for nonfinite input coordinates or when d3 supplies no finite inverse.

`mercator` applies the Mercator projection. `dymaxion` selects the Airocean projection. `robinson` uses the Mercator fallback.

`getLeafletCellBoundary(cellId, projection, referenceLongitude?)` supplies an array of `[latitude, longitude]` degree pairs for Mercator and Robinson. Passing any other projection throws `RangeError`. With no reference longitude it returns the native H3 boundary vertices without an added closing vertex. A reference longitude in degrees chooses the nearby world copy and preserves vertex latitude. `getDymaxionCellPath(cellId)` takes H3’s closed counterclockwise GeoJSON ring of `[longitude, latitude]` pairs and reverses it to clockwise winding for d3. It returns one SVG path string or `null` if there is no drawable path. One string can contain several seam-clipped subpaths for the same index. The inspector counts the emitted SVG `M` commands. Both helpers propagate errors thrown by H3 for invalid indexes. [Projection helpers](../../client/src/utils/projections.ts) · [Dymaxion paths](../../client/src/utils/dymaxionPaths.ts) · [Projection tests](../../client/src/utils/projections.test.ts)

## Generated index

[API index](index.md) lists exported client modules, components, helpers and hooks generated from `client/src/` by `scripts/build_api_docs.py`.
