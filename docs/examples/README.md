# H3-Dymaxion Examples

## Basic Usage

### Setting up the Map

```tsx
import { useState } from 'react';
import { Map } from './components/Map';
import { DEFAULT_MAP_STATE, MapState } from './types';

function App() {
  const [mapState, setMapState] = useState<MapState>(DEFAULT_MAP_STATE);

  const handleMapStateChange = (newState: Partial<MapState>) => {
    setMapState(prevState => ({ ...prevState, ...newState }));
  };

  return (
    <Map initialState={mapState} onStateChange={handleMapStateChange} />
  );
}
```

### Composing MapControls

`MapControls` is not mounted by `App`; render it next to `Map` (or inside the map wrapper) if you
want the projection select and resolution range sliders:

```tsx
import { useState } from 'react';
import { Map } from './components/Map';
import { MapControls } from './components/MapControls';
import { DEFAULT_MAP_STATE, MapState } from './types';

function App() {
  const [mapState, setMapState] = useState<MapState>(DEFAULT_MAP_STATE);

  return (
    <>
      <Map initialState={mapState} onStateChange={setMapState} />
      <MapControls
        currentProjection={mapState.projection}
        minResolution={mapState.minResolution}
        maxResolution={mapState.maxResolution}
        onProjectionChange={(p) => setMapState(state => ({ ...state, projection: p }))}
        onMinResolutionChange={(r) => setMapState(state => ({ ...state, minResolution: r }))}
        onMaxResolutionChange={(r) => setMapState(state => ({ ...state, maxResolution: r }))}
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
import { getProjection, projectCoordinates, unprojectCoordinates } from './utils/projections';

// Project coordinates to Dymaxion projection
const dymaxionCoords = projectCoordinates([37.7749, -122.4194], 'dymaxion');

// Project coordinates to Mercator projection
const mercatorCoords = projectCoordinates([37.7749, -122.4194], 'mercator');

// Unproject coordinates from Dymaxion projection
const originalCoords = unprojectCoordinates(dymaxionCoords, 'dymaxion');

// d3 projection object (rotate/scale/translate), e.g. for a custom canvas layer
const projection = getProjection('dymaxion');
```

## Advanced Usage

### Custom H3 Cell Styling

```tsx
import { Polygon } from 'react-leaflet';
import { projectCoordinates } from '../utils/projections';
import { H3Cell, MapProjection } from '../types';

function CustomH3Layer({ cells, projection }: { cells: H3Cell[]; projection: MapProjection }) {
  return cells.map((cell) => (
    <Polygon
      key={cell.id}
      positions={cell.bounds.map(([lat, lng]) => projectCoordinates([lat, lng], projection))}
      pathOptions={{ color: '#3388ff', weight: 1, fillOpacity: 0.2 }}
    />
  ));
}
```

### Dynamic Resolution Changes

```tsx
import { useState } from 'react';
import { useH3 } from './hooks/useH3';

function DynamicResolution() {
  const [resolution, setResolution] = useState(2);
  const { getHexagonsInBoundingBox } = useH3(resolution);

  // Increase resolution on zoom
  const handleZoomEnd = (zoom: number) => {
    const newResolution = Math.min(Math.floor(zoom / 2), 15);
    setResolution(newResolution);
    getHexagonsInBoundingBox(1, -1, 1, -1);
  };

  return (
    // Your component JSX
  );
}
```
