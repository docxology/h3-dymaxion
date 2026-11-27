# Architecture {#sec:architecture}

The root package scripts delegate to the Vite client. The client combines the H3 index with Leaflet layers and a TypeScript projection interface. The H3 boundary function returns latitude followed by longitude in its default mode. The projection consumes that geographic ordering and returns planar coordinates. The map layer adapts the projection's output order for Leaflet. GeoJSON boundary mode reverses the geographic positions and closes the polygon, so callers must account for the changed convention before projecting those inputs. [@source]

Controls select the projection and H3 resolution. A higher resolution can produce more cells and work in the rendering path. The projection implementation supplies supported transformations and fallback behavior. Keep map controls, projection dispatch, and the map layer's tuple conversion consistent when modifying a projection. [@implementation]
