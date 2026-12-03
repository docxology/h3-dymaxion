# H3 Dymaxion Map

Explore H3 cells over a world map and compare their geographic coordinates with a Dymaxion projection. The browser computes cell indexes and boundaries using H3. React provides the interface, Leaflet draws the tiled map, and d3 supplies the projected view.

## Getting started

Use the Node.js version in [`.node-version`](.node-version) and its bundled npm. From the repository root:

```sh
npm --prefix client ci
npm run dev
```

Open the address printed by Vite, usually `http://localhost:5173`. The lockfile lives in `client/`.

## Use the map

The app opens on the Mercator view at latitude 0°, longitude 0°, with H3 resolutions 2–5. Pan or zoom to inspect the map. Hover over a cell to highlight its immediate neighbors where they are drawn. Use the resolution controls to choose any interval within 0–15. The controls show the H3 average hexagon area for each end of the interval.

| Projection setting | View |
| --- | --- |
| Mercator | Interactive OpenStreetMap basemap with geographic H3 boundaries. |
| Dymaxion | Full-globe Airocean SVG with the H3 grid, net outline, and graticule. Switch back to Mercator to resume the tiled viewport. |
| Robinson | Mercator fallback. |

The grid depicts sampled locations at each selected resolution. A visible gap can fall between the sampled points. Use the H3 hook for a cell lookup at a specific coordinate.

The tiled view uses OpenStreetMap. The browser fetches map tiles at runtime. H3 cell calculations run locally, so a tile network error can leave the basemap blank while the H3 layer still renders. [Worked examples](docs/examples/README.md) · [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/)

## Development

Run the same checks used in CI:

```sh
npm run check
```

The command runs Vitest, ESLint, and the TypeScript and Vite build. The static output is `client/dist/`. After a build, use `npm --prefix client run preview` to inspect it locally.

- [Client development guide](client/README.md)
- [Components, H3 helpers, and coordinate conventions](docs/api/README.md)
- [Technical manuscript and rendering](docs/manuscript/README.md)
- [Documentation index](docs/README.md)

## License

The source is available under the [MIT License](LICENSE). The basemap carries [OpenStreetMap contributor attribution](https://www.openstreetmap.org/copyright). [H3 documentation](https://h3geo.org/) · [Fuller’s Dymaxion Map](https://www.bfi.org/about-fuller/big-ideas/dymaxion-map/)
