# H3-Dymaxion Map

An interactive web application that combines Uber's H3 hexagonal grid system with various map projections, including the Dymaxion projection. This application allows users to visualize and analyze geographic data using hexagonal binning across different map projections.

## Features

- Interactive map with H3 hexagonal grid overlay
- Multiple map projections:
  - Mercator (default)
  - Robinson
  - Dymaxion (coming soon)
- Adjustable H3 resolution (0-15)
- Dark mode interface
- Responsive design

## Technologies Used

- React + TypeScript
- Vite
- Material-UI
- Leaflet
- H3-js (Uber's H3 library)
- D3-geo (for map projections)

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/h3-dymaxion.git
   cd h3-dymaxion
   ```

2. Install dependencies:
   ```bash
   cd client
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:5173`

## Usage

- Use the controls in the top-right corner to:
  - Switch between map projections
  - Adjust the H3 grid resolution
- Pan and zoom the map to explore different areas
- Hover over hexagons to see their properties

## Development

### Project Structure

```
client/
├── src/
│   ├── components/    # React components
│   ├── hooks/        # Custom React hooks
│   ├── types/        # TypeScript type definitions
│   ├── utils/        # Utility functions
│   ├── App.tsx       # Main application component
│   └── main.tsx      # Application entry point
└── package.json      # Project dependencies
```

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