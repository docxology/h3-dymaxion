# Where coordinate order changes {#sec:architecture}

The map begins with an H3 cell index. By default, `cellToBoundary` returns each vertex as latitude followed by longitude in degrees. GeoJSON output uses longitude first and includes the closing vertex. These modes describe the same boundary with different conventions, so callers must select the one their next interface expects. [@h3js; @geojson]

| Interface | Order | Meaning |
| --- | --- | --- |
| H3 default cell boundary | Latitude, longitude | Geographic degrees |
| GeoJSON position | Longitude, latitude | Geographic degrees |
| D3 spherical projection input | Longitude, latitude | Geographic degrees |
| D3 projection output | x, y | Coordinates on the projection plane |
| Leaflet geographic polygon | Latitude, longitude | Geographic degrees before Leaflet projects them |

: Coordinate conventions at the library interfaces. [@h3js; @geojson; @d3geo; @leaflet] {#tbl:coordinate-order}

![H3 supplies geographic cell boundaries. The geographic map uses latitude and longitude directly. A separate projected view gives D3 longitude first and keeps its output in the drawing plane.](figures/coordinate-contract.png){#fig:coordinate-contract}

A geographic polygon and its basemap must describe the same places. On the Mercator map, Leaflet projects the geographic positions for the basemap. The H3 boundary adapter supplies latitude followed by longitude. A cell that crosses the antimeridian can use equivalent longitudes in the world copy nearest the viewport, which keeps the polygon continuous about the selected longitude. Robinson uses the Mercator fallback. [@source; @implementation; @leaflet]

The Dymaxion view draws an SVG globe outline, graticule, and sampled cells. Its path builder takes a closed H3 GeoJSON ring and reverses its traversal to follow D3’s winding convention for a small spherical polygon. The Airocean projection then clips the ring where it crosses cuts in the unfolded net and produces planar SVG path segments. Ring traversal, axis order, and output units each matter at a different step. [@h3js; @d3geo; @airocean]

The map controls select the view and the inclusive resolution range. Their scale labels show H3’s average hexagon area at the selected resolutions. The geographic view samples the current viewport. Dymaxion samples a grid spanning the globe. In both cases, the sampler lays out up to 11 points on each axis, including both endpoints. It repeats this grid at each requested resolution, maps each point to an H3 cell ID, and removes duplicate IDs within the resolution. This yields at most 121 distinct sampled IDs per resolution and 1,936 for all 16 resolutions. The bound concerns sampled IDs. Frame times and exact viewport coverage require separate measurements. [@h3js; @viewport]
