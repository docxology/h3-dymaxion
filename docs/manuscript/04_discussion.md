# Discussion {#sec:discussion}

Clicking either piece of a split cell in H3 Dymaxion brings up the same index. The inspector reports the center and spherical area of the whole cell. The piece count describes the cut in the drawing, and the local stretch in [@fig:local-distortion] helps explain why the cell can occupy different amounts of space on the two maps.

The sampling comparison suggests a practical way to investigate a gap. For a particular location, use its latitude, longitude and resolution to obtain the containing cell with `latLngToCell` [@h3js]. Compare that index with the sampled set at the same resolution. An absent index explains why the client drew no boundary for that cell. If the index is present, the next step is to trace its boundary through the longitude adjustment or the Airocean clipping step.
