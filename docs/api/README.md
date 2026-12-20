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

The optional `onStateChange` callback reports the new geographic center and zoom on Leaflet's `moveend` event. The app stores that view so it can restore it after a round trip to Dymaxion. The tiled Mercator and Robinson views request OpenStreetMap tiles. The Dymaxion view renders a full-globe SVG with a net outline, a graticule, and H3 cells. Its d3 stream handles clipping at the projection seams. H3 indexes and polygon boundaries are generated locally in both views. [Map component](../../client/src/components/Map.tsx) · [Dymaxion paths](../../client/src/utils/dymaxionPaths.ts)

### `MapControls`

The app mounts the projection selector and the two resolution controls. The parent owns state. When composing the control separately, pass the selected projection, lower and upper H3 resolutions, and their change handlers. Use integer resolution values in the supported range, with the minimum no greater than the maximum. The displayed area is the average hexagon area from H3 in square kilometres or square metres. [Map controls](../../client/src/components/MapControls.tsx) · [Application composition](../../client/src/App.tsx)

### `CellInspector`

The map passes the rendered H3 indexes to the inspector. A reader selects an active resolution, then chooses one of that layer’s indexes. The current selection appears while its index is in the sample set. H3 supplies the geographic center, cell type, and spherical area. In Dymaxion, the inspector also shows the number of pieces in the exact rendered SVG path. A cell keeps one H3 index across all its pieces. The inspector offers at most 16 resolution options and at most 121 index options at one resolution. [Inspector](../../client/src/components/CellInspector.tsx) · [Sampling implementation](../../client/src/utils/h3Cells.ts) · [H3 cell area](https://h3geo.org/docs/api/misc/#cellarea)

## Hooks

### `useH3`

| Member | Behavior |
| --- | --- |
| `resolution` | The hook’s current H3 resolution. `useH3(initialResolution = 2)` sets the initial value at mount. |
| `setResolution(value)` | Changes the resolution for subsequent renders. For both initialization and updates, `NaN` becomes 2. Other values are rounded down and then clamped to 0–15. |
| `getHexagon(lat, lng)` | Returns the H3 index containing the coordinate, the cell center, and boundary vertices. H3 also has pentagonal cells. |
| `getHexagonsInBoundingBox(north, south, east, west)` | Returns unique cells containing sampled coordinates. The bounds can cross the antimeridian. The result covers up to 11 positions per axis, including its endpoints, at the current resolution. |
| `getNeighbors(id)` | Pass a canonical H3 ID such as `getHexagon(...).id`. Returns the radius-one H3 neighbors at that ID’s resolution, excluding the supplied cell. |

The map samples each selected resolution separately, with at most 121 distinct cells per resolution and 1,936 across all 16 resolutions. A point-sized extent yields one sample. The bounds sampler intersects the latitude interval with −90° to 90°, wraps longitude for H3, and deduplicates indexes within each layer. When east is smaller than west, the longitude interval crosses the antimeridian. Each returned cell holds at least one sample point. Other cells intersecting the extent can fall between samples. The resolution sliders show average hexagon area, and the inspector shows the area of the selected cell. [Sampling measurements](../manuscript/evidence/README.md)

When reusing the hook, call the setter when the resolution changes. The initial resolution is used at mount. [Hook source](../../client/src/hooks/useH3.ts) · [Hook tests](../../client/src/hooks/useH3.test.ts) · [Sampling tests](../../client/src/utils/h3Cells.test.ts)

## Utilities

### Projections

`getProjection(type)` selects the configured d3 projection. `projectCoordinates([latitude, longitude], type)` adapts the application’s tuple order to d3 and returns planar coordinates. `unprojectCoordinates([x, y], type)` converts a supported projected position to geographic tuple order. The helpers return `null` for invalid input or when a position has no supported result. Use representative coordinates when checking inverse error, especially near projection cuts.

`mercator` applies the Mercator projection. `dymaxion` selects the Airocean projection. `robinson` uses the Mercator fallback.

`getLeafletCellBoundary(cellId, projection, referenceLongitude?)` supplies geographic vertices for Mercator and Robinson. The optional reference longitude places the polygon near the current world copy as the view crosses the antimeridian. Use `getDymaxionCellPath(cellId)` to construct SVG paths. The d3 stream takes geographic polygon rings and can return several path fragments for a cell cut by a seam. All fragments keep the same H3 index. [Projection helpers](../../client/src/utils/projections.ts) · [Dymaxion paths](../../client/src/utils/dymaxionPaths.ts) · [Projection tests](../../client/src/utils/projections.test.ts)
