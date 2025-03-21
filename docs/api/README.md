# H3-Dymaxion API Documentation

## Core Components

### Map Component

The main map component that displays the H3 grid and handles projections.

```typescript
interface MapProps {
  initialState: MapState;
  onStateChange?: (state: MapState) => void;
}
```

#### Props
- `initialState`: Initial map configuration including center, zoom, projection, and H3 resolution
- `onStateChange`: Optional callback for map state changes

### MapControls Component

Controls for adjusting map settings.

```typescript
interface MapControlsProps extends MapControlsType {
  currentProjection: MapProjection;
  currentResolution: number;
}
```

#### Props
- `currentProjection`: Current map projection ('mercator', 'dymaxion', 'robinson')
- `currentResolution`: Current H3 resolution (0-15)
- `onProjectionChange`: Callback for projection changes
- `onResolutionChange`: Callback for resolution changes

## Hooks

### useH3

Custom hook for H3 operations.

```typescript
const useH3 = (initialResolution: number = 2) => {
  // Returns:
  return {
    resolution: number;
    setResolution: (resolution: number) => void;
    getHexagon: (lat: number, lng: number) => H3Cell;
    getHexagonsInBoundingBox: (north: number, south: number, east: number, west: number) => H3Cell[];
    getNeighbors: (h3Index: string) => H3Cell[];
  }
}
```

#### Parameters
- `initialResolution`: Initial H3 grid resolution (0-15)

#### Methods
- `getHexagon`: Get H3 cell at coordinates
- `getHexagonsInBoundingBox`: Get H3 cells in bounding box
- `getNeighbors`: Get neighboring cells

## Utilities

### Projections

Map projection utilities.

```typescript
type MapProjection = 'mercator' | 'dymaxion' | 'robinson';

// Project coordinates to chosen projection
projectCoordinates(coordinates: [number, number], projection: MapProjection): [number, number]

// Unproject coordinates from chosen projection
unprojectCoordinates(coordinates: [number, number], projection: MapProjection): [number, number]
```

## Types

### MapState

```typescript
interface MapState {
  center: [number, number];
  zoom: number;
  projection: MapProjection;
  h3Resolution: number;
}
```

### H3Cell

```typescript
interface H3Cell {
  id: string;
  center: [number, number];
  bounds: [number, number][];
  data?: any;
}
``` 