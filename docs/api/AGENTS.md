# Maintain the client API reference

Follow the [documentation guidance](../AGENTS.md). Use [the client API reference](README.md) for contracts a caller needs when composing components or using helpers.

- Check component props and defaults against the [client types](../../client/src/types/index.ts) and [application composition](../../client/src/App.tsx). Identify whether the app, component, or caller owns the state.
- Verify tuple order, bounds, and fallback behavior against the [projection helpers](../../client/src/utils/projections.ts), [H3 hook](../../client/src/hooks/useH3.ts), and [bounds sampler](../../client/src/utils/h3Cells.ts). Keep the distinction between sampled cells and exact point lookups.
- When a contract changes, review the [worked examples](../examples/README.md) alongside the affected source and tests. The [client guide](../../client/README.md) lists the local checks.
