# H3-Dymaxion Map

[Project documentation](docs/README.md)

An interactive web application that combines Uber's H3 hexagonal grid system with various map projections, including the Dymaxion projection. This application allows users to visualize and analyze geographic data using hexagonal binning across different map projections.

## Features

- Interactive map with H3 hexagonal grid overlay
- Map projections:
  - Mercator (default)
  - Dymaxion - icosahedral (Airocean) projection with Fuller's face overlay
  - Robinson - approximate; `getProjection('robinson')` falls back to Mercator
- Configurable H3 resolution range (0-15; the app starts with 2-5)
- Scale legend showing hex edge length and scale description
- Dark mode interface
- Responsive design

## Technologies Used

- React + TypeScript
- Vite
- Material-UI
- Leaflet (react-leaflet)
- H3-js (Uber's H3 library)
- D3-geo (for map projections)
- Vitest + Testing Library (tests)

## Getting Started

### Prerequisites

- Node.js 26.13.0, as pinned in [`.node-version`](.node-version)
- npm, bundled with that Node.js release

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/docxology/h3-dymaxion.git
   cd h3-dymaxion
   ```

2. Install dependencies:
   ```bash
   npm --prefix client ci
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:5173`

## Usage

- Pan and zoom the map; H3 cells are loaded for the current viewport (`getHexagonsInBoundingBox`)
- Hover a hexagon to highlight it together with its immediate neighbors
- The bottom-left legend shows the hex edge length and scale description for the configured resolution range
- Selecting the Dymaxion projection overlays Fuller's icosahedral faces

Note: `MapControls` (projection select plus min/max resolution sliders) is implemented in
`client/src/components/MapControls.tsx` but is not mounted by `App`, which runs with
`DEFAULT_MAP_STATE` (Mercator, resolutions 2-5). See `docs/examples` for composing it yourself.

## Development

All commands run inside `client/`. The scripts in the repository root `package.json` delegate to
them, so `npm test`, `npm run lint` and `npm run build` also work from the repository root.

```bash
cd client
npm run dev      # start the Vite dev server
npm test         # run the Vitest suite once
npm run lint     # run ESLint
npm run build    # type-check (tsc -b) and build for production
npm run preview  # serve the production build locally
```

### Project Structure

```
client/
├── src/
│   ├── components/    # React components (Map, MapControls)
│   ├── hooks/         # Custom React hooks (useH3) and their tests
│   ├── test/          # Vitest setup (jest-dom matchers)
│   ├── types/         # TypeScript type definitions
│   ├── utils/         # Utility functions (map projections) and their tests
│   ├── App.tsx        # Main application component
│   └── main.tsx       # Application entry point
└── package.json       # Project dependencies
```

See `docs/api` for the component/hook API reference and `docs/examples` for usage examples.

### Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- [Uber's H3 Library](https://h3geo.org/)
- [Buckminster Fuller's Dymaxion Map](https://www.bfi.org/about-fuller/big-ideas/dymaxion-map/)
- [OpenStreetMap Contributors](https://www.openstreetmap.org/)
