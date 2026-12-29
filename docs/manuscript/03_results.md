# Results {#sec:results}

Both projection helpers recovered a geographic position for every point in the test grid (see [@tbl:round-trip-results]). The Airocean projection also split the North Atlantic cell into two closed pieces, as shown in [@fig:seam-paths]. A successful point inversion can coexist with a break in a drawn boundary.

In the antimeridian window, the two sampling grids each returned 121 distinct cells at H3 resolution 4. The window extends from 10° S to 10° N and eastward from 170° E to 170° W. Of the 3,497 cell centers inside those bounds, the endpoint grid found 101 and the midpoint grid found 121 (see [@sec:center-membership]). The sample count stayed fixed while the membership changed.
