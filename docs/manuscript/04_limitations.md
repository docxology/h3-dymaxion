# Interpretation and limitations {#sec:limitations}

The 5° grid omits the poles and leaves points between samples untested. Round-trip agreement concerns the forward and inverse functions. Distortion needs a geographic reference and a comparison such as cell area at a stated drawing scale. Snyder’s equal-area polyhedral projection is a separate construction. Establishing area preservation for the Airocean implementation would require its own derivation or measurement. [@snyder1992] Changes to orientation, clipping, or path precision call for repeating the resolution-zero census and testing seam fixtures at other resolutions.

Let `T_r(B)` denote the resolution-`r` cells with a positive-area intersection with viewport `B`. An independent reference would test the cell boundaries against `B` with wrapping. For nonempty `T_r(B)`, report `|S_r(B) ∩ T_r(B)| / |T_r(B)|` and count sampled cells outside the reference under the same boundary rule. The checked receipt supplies sampled counts and global index totals for workload comparisons.

For timing, fix the browser, device, viewport, and interactions. Use inert tiles to time geometry construction, drawing, and updates in each view. Measure live OpenStreetMap tiles separately under stated cache and network conditions. The Dymaxion view uses local resources. [@leaflet]
