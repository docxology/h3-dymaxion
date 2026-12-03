# Abstract {#sec:abstract}

A map can draw the same H3 cell on a tiled Mercator map or an unfolded Dymaxion net. The two routes share the geographic boundary and use different coordinate orders, units, and rules at seams. We specify those interfaces and test point round trips and rendered seams. We also compare a bounded grid sampler with exhaustive cell-center membership through H3 resolution 4, and estimate local map distortion with spherical tangent probes calibrated against analytic Mercator. The results separate reversible coordinate conversion from map distortion, and the number of cells drawn from the completeness of a viewport query. These distinctions help explain what an interactive map can show under a fixed sampling budget.

![Geographic input vertices for Leaflet and the projected Airocean SVG output for the same H3 cell. The panels use separate scales and omit basemap imagery.](figures/map-routes.png){#fig:map-routes}
