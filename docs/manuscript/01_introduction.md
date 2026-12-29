# Introduction {#sec:introduction}

How many cells appear in the right panel of [@fig:map-routes]? The two patches belong to the same North Atlantic cell. Its geographic boundary crosses a cut in the unfolded Dymaxion map. A reader counting outlines would count that cell twice. The H3 index gives us a way to follow it through the cut. [@h3js]

A gap in the grid raises a different question. Before the client draws a boundary, it chooses cells by sampling geographic positions. Panning the tiled Mercator map changes the region it samples. Switching to Dymaxion gives the sampler the entire globe. [@source; @sampling] To explain a change in the display, we need to distinguish which cells the map selected from how the projection drew each one.
