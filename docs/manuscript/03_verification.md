# Verification and limitations {#sec:verification}

An asymmetric test location makes swapped axes visible. Exercise both a path that can appear plausible after a coincidental swap and a path that uses latitude in the projection calculation. Validate the browser-independent fixture with the package test gate, then run lint and the TypeScript production build. [@checks]

Live map tiles are network-dependent. A local projection test verifies numeric coordinate and adapter behavior, and the production build verifies compilation. Browser fit, the full high-resolution viewport workload, and Dymaxion inverse accuracy require separate measurements.
