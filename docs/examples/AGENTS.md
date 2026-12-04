# Maintain the worked examples

Follow the [documentation guidance](../AGENTS.md). Use [the worked examples](README.md) for procedures a reader can follow in the app and snippets they can adapt in the Vite client.

- Check walkthrough steps and control labels against the [app](../../client/src/App.tsx), [map controls](../../client/src/components/MapControls.tsx), and [cell inspector](../../client/src/components/CellInspector.tsx).
- Place changed snippets at the location described in the example when checking their imports and types. Use the [client build instructions](../../client/README.md) to verify them in the Vite client.
- For H3 and projection examples, check tuple order, supported resolutions, and sampling limits against the [client API reference](../api/README.md). Describe the geographic tile view and the world net separately when a step depends on one of them.
