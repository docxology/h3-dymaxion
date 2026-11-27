# H3-Dymaxion API Documentation

## Core Components

### Map Component (`client/src/components/Map.tsx`)

The main map component that displays the H3 grid and handles projections. Renders `MapContainer`,
`TileLayer`, `H3Layer`, `DymaxionOverlay` and the bottom-left `ScaleOverlay` legend.

`H3Layer` reads H3 cell vertices as `[latitude, longitude]`, projects them
to `[x, y]`, then supplies Leaflet polygon positions as `[y, x]`. The default
Mercator path keeps the geographic latitude and longitude used by the base
map. The asymmetric-cell test covers boundary order. Full viewport accuracy
and Dymaxion inverse accuracy need separate verification.

```typescript
interface MapProps {
  initialState: MapState;
  onStateChange?: (state: MapState) => void;
}
```

#### Props
- `initialState`: Initial map configuration including center, zoom, projection, and H3 resolution range
- `onStateChange`: Optional callback invoked with the map state on `moveend`/`zoomend`

### MapControls Component (`client/src/components/MapControls.tsx`)

Controls for adjusting map settings. Not mounted by `App`; compose it yourself (see `docs/examples`).

```typescript
interface MapControlsProps extends MapControls {
  currentProjection: MapProjection;
  minResolution: number;
  maxResolution: number;
  onMinResolutionChange: (value: number) => void;
  onMaxResolutionChange: (value: number) => void;
}
```

#### Props
- `currentProjection`: Current map projection ('mercator', 'dymaxion', 'robinson')
- `minResolution` / `maxResolution`: Current H3 resolution range (0-15)
- `onProjectionChange`: Callback for projection changes (from `MapControls`)
- `onMinResolutionChange` / `onMaxResolutionChange`: Callbacks for resolution range changes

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
- `initialResolution`: Initial H3 grid resolution (0-15, clamped to that range)

#### Methods
- `getHexagon`: Get the H3 cell at coordinates
- `getHexagonsInBoundingBox`: Get H3 cells sampled on a 10x10 grid inside the bounding box (antimeridian crossings handled)
- `getNeighbors`: Get neighboring cells (`gridDisk` radius 1, center cell excluded)

## Utilities

### Projections (`client/src/utils/projections.ts`)

Map projection utilities.

```typescript
type MapProjection = 'mercator' | 'dymaxion' | 'robinson';

// d3 projection object for the given type ('robinson' currently returns the Mercator projection)
getProjection(type: MapProjection): GeoProjection

// Project coordinates to the chosen projection
projectCoordinates(coordinates: [number, number], projection: MapProjection): [number, number]

// Unproject coordinates from the chosen projection
unprojectCoordinates(coordinates: [number, number], projection: MapProjection): [number, number]
```

`projectCoordinates` returns the input `[lng, lat]` for Mercator and uses an icosahedral
face-based projection for Dymaxion.

## Types

### MapState

```typescript
interface MapState {
  center: [number, number];
  zoom: number;
  projection: MapProjection;
  minResolution: number;
  maxResolution: number;
}
```

### H3Cell

```typescript
interface H3Cell {
  id: string;
  center: [number, number];
  bounds: [number, number][];
}
```

`DEFAULT_MAP_STATE` (exported from `client/src/types/index.ts`) is Mercator at zoom 2 with
`minResolution: 2` and `maxResolution: 5`.
