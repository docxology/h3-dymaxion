# H3-Dymaxion Examples

## Basic Usage

### Setting up the Map

```tsx
import React, { useState } from 'react';
import { Map } from './components/Map';
import { MapControls } from './components/MapControls';
import { MapState } from './types';

const initialState: MapState = {
  center: [0, 0],
  zoom: 2,
  projection: 'mercator',
  h3Resolution: 2,
};

function App() {
  const [mapState, setMapState] = useState(initialState);

  return (
    <>
      <Map initialState={mapState} onStateChange={setMapState} />
      <MapControls
        currentProjection={mapState.projection}
        currentResolution={mapState.h3Resolution}
        onProjectionChange={(p) => setMapState({ ...mapState, projection: p })}
        onResolutionChange={(r) => setMapState({ ...mapState, h3Resolution: r })}
        onCenterChange={(c) => setMapState({ ...mapState, center: c })}
        onZoomChange={(z) => setMapState({ ...mapState, zoom: z })}
      />
    </>
  );
}
```

### Using the H3 Hook

```tsx
import { useH3 } from './hooks/useH3';

function MyComponent() {
  const { getHexagon, getHexagonsInBoundingBox, getNeighbors } = useH3(2);

  // Get a single hexagon at coordinates
  const hex = getHexagon(37.7749, -122.4194);

  // Get hexagons in a bounding box
  const hexagons = getHexagonsInBoundingBox(
    38.0, // north
    37.5, // south
    -122.0, // east
    -122.5  // west
  );

  // Get neighbors of a hexagon
  const neighbors = getNeighbors(hex.id);

  return (
    // Render your component
  );
}
```

### Working with Projections

```tsx
import { projectCoordinates, unprojectCoordinates } from './utils/projections';

// Project coordinates to Dymaxion projection
const dymaxionCoords = projectCoordinates([37.7749, -122.4194], 'dymaxion');

// Project coordinates to Mercator projection
const mercatorCoords = projectCoordinates([37.7749, -122.4194], 'mercator');

// Unproject coordinates from Dymaxion projection
const originalCoords = unprojectCoordinates(dymaxionCoords, 'dymaxion');
```

## Advanced Usage

### Custom H3 Cell Styling

```tsx
import { Polygon } from 'react-leaflet';

function CustomH3Layer({ cells }) {
  return cells.map((cell) => (
    <Polygon
      key={cell.id}
      positions={cell.bounds}
      pathOptions={{
        color: getColorForCell(cell), // Custom function to determine color
        weight: 1,
        fillOpacity: 0.5,
        fillColor: getFillColorForCell(cell), // Custom function
      }}
      eventHandlers={{
        click: () => handleCellClick(cell), // Custom click handler
        mouseover: () => handleCellHover(cell), // Custom hover handler
      }}
    />
  ));
}
```

### Dynamic Resolution Changes

```tsx
function DynamicResolution() {
  const [resolution, setResolution] = useState(2);
  const { getHexagonsInBoundingBox } = useH3(resolution);

  // Increase resolution on zoom
  const handleZoomEnd = (zoom: number) => {
    const newResolution = Math.min(Math.floor(zoom / 2), 15);
    setResolution(newResolution);
  };

  return (
    // Your component JSX
  );
}
``` 