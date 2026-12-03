# Methods and coordinate contracts {#sec:architecture}

Geodesic discrete global grids organize cells over the Earth at multiple resolutions. H3 provides the indexing operation for this application, assigning an identifier to the cell containing a geographic position at a chosen resolution. [@sahr; @h3grid] Drawing the cell leaves the identifier intact. The application can present different sampled sets in different views because the geographic view samples the current viewport and the Dymaxion view samples a grid spanning the globe. A move event supplies geographic bounds, center, and zoom on the tiled map. Controls supply a view choice and an inclusive range of integer H3 resolutions. Sampling yields cell identifiers, and the rendering route supplies the corresponding geometry. This separates the map state, the selected H3 cells, and their displayed shapes. [@h3grid; @h3js; @source; @sampling]

## Coordinate order and units {#sec:coordinate-units}

Write `g = (φ, λ)` for a geographic location, with latitude `φ` and longitude `λ` in degrees. For a fixed resolution `r`, `latLngToCell(φ, λ, r)` yields one H3 identifier. The default `cellToBoundary` emits each boundary vertex in the same latitude-first order. Its GeoJSON mode instead emits longitude first and repeats the initial position to close the ring. The point projection helper adapts a latitude-first input to D3’s longitude-first convention. The inverse adapts the result back to latitude first. D3’s forward output is an ordered pair on a plane with the projection’s configured scale and origin. [@h3js; @geojson; @d3geo; @implementation]

| Interface or payload | Order | Units and role |
| --- | --- | --- |
| H3 default boundary or Leaflet geographic input | Latitude, longitude | Angular degrees |
| H3 GeoJSON boundary or D3 geographic input | Longitude, latitude | Angular degrees |
| Leaflet Web Mercator CRS position | x, y | Projected metres before the layer’s pixel transform |
| D3 projected point or emitted SVG vertex | x, y | Drawing units for the configured scale and origin |
| H3 cell identifier | Encoded index | Identity at one H3 resolution |

: A numeric pair needs an order, units, and an operation that gives it meaning. {#tbl:coordinate-order}

![H3 supplies geographic boundary vertices. The geographic route passes latitude first to Leaflet. The planar route passes longitude first to D3 and draws the projected x and y output.](figures/coordinate-contract.png){#fig:coordinate-contract}

## Geographic Web Mercator and longitude copies {#sec:mercator-contract}

Mercator maps coordinates from the globe to a rectangular plane. The tiled route supplies geographic vertices to Leaflet, whose default map coordinate reference system is EPSG:3857. [@snyder1987] In Leaflet’s spherical Mercator implementation, the projection computes `x = R × λ` and `y = (R/2) × log((1 + sin φ)/(1 − sin φ))` with longitude and latitude in radians. The radius is 6,378,137 metres and the latitude is clamped to about 85.0511° north or south. Leaflet places those projected positions in the tile and layer coordinate system at the chosen zoom. The D3 Mercator helper uses its own scale and origin for point projections. The app’s Robinson option selects the same geographic route as Mercator. [@leaflet; @leafletcrs; @leafletmercator; @implementation]

Longitudes that differ by a full turn denote the same meridian. The geographic adapter makes that equivalence explicit for each cell. Let `w(a)` reduce an angular difference to the interval from −180° inclusive through 180° exclusive. Given viewport longitude `λ₀`, cell-center longitude `λc`, and vertex longitude `λv`, the adapter chooses a center copy `λc′ = λ₀ + w(λc − λ₀)` and uses `λv′ = λc′ + w(λv − λc)`. It preserves the vertex latitude. This keeps a boundary near 180° on a continuous longitude interval even if its canonical vertices straddle ±180°. [@sampling; @leaflet]

## Dymaxion winding and seam clipping {#sec:airocean-seams}

The Buckminster Fuller Institute credits Buckminster Fuller and Shoji Sadao with developing the current Dymaxion map. The client uses the Airocean implementation in `d3-geo-polygon` to stream each closed H3 ring. [@fuller-institute; @airocean] The H3 GeoJSON output supplies longitude-first pairs with counterclockwise traversal. D3’s spherical convention treats a clockwise outer ring as the smaller region on the sphere. The adapter preserves each pair and reverses the traversal so that D3 streams the intended cell. The Airocean library supplies the orientation and clipping for the unfolded icosahedral net. A boundary crossing a cut is emitted in separate planar subpaths, each still associated with the same H3 identifier. The globe outline and graticule share that projection and the view bounds come from the projected outline. [@h3js; @geojson; @d3sphere; @airocean; @paths]

![The Airocean projection cuts H3 cell 801bfffffffffff into two closed SVG pieces. They contain four and seven emitted vertices, including repeated positions where present, and represent one cell.](figures/seam-paths.png){#fig:seam-paths}

The point helpers admit finite coordinates and return an unavailable value when a forward or inverse result is unavailable. A pointwise inverse concerns the location returned from one projected point. Polygon clipping concerns how the entire ring crosses the faces of the net. A point round trip and a seam test therefore observe different parts of the pipeline. [@implementation; @paths]

## Bounded sampling at each resolution {#sec:bounded-sampling}

The sampler validates geographic bounds, clamps latitude to the poles, and interprets east and west as the angular interval encountered moving eastward. It reduces longitude to a canonical interval and samples a full turn when the raw bounds span at least 360°. It uses ten intervals per nondegenerate axis and includes both endpoints. A collapsed axis contributes one coordinate. The probe list `Q(B)` for bounds `B` therefore has at most 121 entries, which can include coincident locations at wrapped endpoints. [@sampling]

At resolution `r`, the selected set is `S_r(B) = {latLngToCell(q, r) for q in Q(B)}`. The implementation deduplicates identifiers within each resolution. Several positions can produce the same identifier, so `|S_r(B)| ≤ |Q(B)| ≤ 121`. Over an inclusive selection from resolution 0 through 15, the total count across layers is bounded by `16 × 121 = 1,936`. This bound applies to IDs sent to the renderer. The number of emitted path fragments depends on clipping, and other browser work depends on the view. [@sampling; @paths]

The view reports the active resolution range and the number of rendered samples. Selecting a visible sample exposes its H3 identifier, resolution, and geographic center. The Dymaxion view projects that center to the same SVG plane as the boundary and marks its position, including at resolutions where an outline is hard to distinguish. Counts add samples across the active resolution layers.
