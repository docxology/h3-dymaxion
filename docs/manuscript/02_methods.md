# Methods {#sec:methods}

To isolate the effect of a cut, we pass a known H3 index to the same path builder that draws the Dymaxion layer. We count the closed subpaths in its SVG output, keeping the original index attached to every piece. [@paths]

For each projection helper, we measure how closely the inverse recovers a test point’s geographic position. We then project pairs of nearby points on opposite sides of that site along the east–west and north–south directions. Comparing their separation in the drawing plane with their angular separation on the sphere lets us measure local stretch independently of the round-trip error.

To isolate the effect of probe placement, we hold the window, H3 resolution and number of lookups fixed. The client samples both endpoints of each axis. A control places the probes at the centers of equal subdivisions in latitude and longitude. We deduplicate the H3 indices from each grid separately and compare both sets with the same reference, the cells whose reported centers fall inside the closed window. [@sampling; @h3js]
