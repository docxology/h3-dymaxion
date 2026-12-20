# Editing H3 Dymaxion documentation

- Start with the [repository guidance](../AGENTS.md). Use the [documentation index](README.md) for reader navigation.
- Use the [API reference guidance](api/AGENTS.md) for interface contracts and the [worked examples guidance](examples/AGENTS.md) for walkthroughs and snippets.
- Check UI behavior against [`App.tsx`](../client/src/App.tsx) and the map components. Explain both the controls a reader can use and the options available when composing components.
- Check H3 behavior against [`useH3.ts`](../client/src/hooks/useH3.ts) and coordinate order against [`projections.ts`](../client/src/utils/projections.ts). Distinguish geographic degrees, projected planar units, and Leaflet coordinate pairs.
- Keep examples within the client’s existing build and test setup. State where commands run. The [client guide](../client/README.md) describes the supported local gates.
- Keep manuscript sources and rendering instructions under [`manuscript/`](manuscript/README.md). Keep generated editions in the output locations documented there.
- Follow the manuscript-specific guidance for evidence updates, edition checks, and the published release. [Manuscript contributor guide](manuscript/AGENTS.md)
- The pinned Template validates the manuscript edition against registered evidence and figures. Recursive external claim verification is an opt-in feature and is disabled for this project. Use the measurement guide for the offline scripts and their checked JSON receipts, and the figure workflow for the generator, registry, and tracked SVG and PNG assets. [Measurement guide](manuscript/evidence/README.md) · [Figure workflow](manuscript/README.md#update-the-figures)
