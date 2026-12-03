# Worked examples

[Run the app](../../README.md#getting-started) before following the map walkthrough. The code samples belong in `client/src/` and use the existing client dependencies.

## Compare the same area on two surfaces

1. In Mercator, pan and zoom to a place you know. The preview redraws its H3 samples for the visible geographic bounds. Hover over a rendered cell to see its visible H3 neighbors.
2. Narrow the minimum and maximum H3 resolutions to a small range, then compare a coarser and finer range. A higher H3 resolution means smaller cells. Map zoom controls the view, while H3 resolution controls the grid.
3. Choose Dymaxion to see the full-globe Airocean net. The SVG shows its outline and graticule and can split a cell at a projection seam. The net has no tile layer or pan and zoom controls. Its samples describe the globe.
4. Switch back to Mercator to return to the geographic viewport. The Robinson setting uses the Mercator fallback.

A missing cell in the preview can fall between sample points. For a specific coordinate, use `getHexagon` to ask H3 for the containing cell. [H3 helper contract](../api/README.md#useh3) · [Projection conventions](../api/README.md#coordinate-conventions)

## Choose a starting location

In a client component, pass a geographic center and initial Leaflet zoom. This map opens at San Francisco with a small range of nearby H3 resolutions.

```tsx
import { Map } from './components/Map';
import { DEFAULT_MAP_STATE } from './types';
import type { MapState } from './types';

const sanFrancisco: MapState = {
  ...DEFAULT_MAP_STATE,
  center: [37.7749, -122.4194],
  zoom: 10,
  minResolution: 6,
  maxResolution: 8,
};

export default function NeighborhoodMap() {
  return <Map initialState={sanFrancisco} />;
}
```

See the main [`App.tsx`](../../client/src/App.tsx) for how the app mounts the controls and stores their settings.

## Look up a cell and its neighbors

This component shows how an H3 resolution change affects an exact point lookup. `setResolution` changes the hook state. The next render uses that resolution for the point and neighbor queries.

```tsx
import { useH3 } from './hooks/useH3';

export default function CellDetails() {
  const { resolution, setResolution, getHexagon, getNeighbors } = useH3(6);
  const cell = getHexagon(37.7749, -122.4194);
  const neighbors = getNeighbors(cell.id);

  return (
    <section>
      <p>Resolution {resolution}</p>
      <p>Cell <code>{cell.id}</code> with {neighbors.length} neighbors</p>
      <button disabled={resolution === 15} onClick={() => setResolution(resolution + 1)}>
        Finer cells
      </button>
    </section>
  );
}
```

## Project coordinates for a custom drawing

Use `projectCoordinates` for drawing in a planar coordinate system. A geographic point comes back from `unprojectCoordinates` when the projection supports that position.

```ts
import { projectCoordinates, unprojectCoordinates } from './utils/projections';

export function projectSanFrancisco() {
  const projected = projectCoordinates([37.7749, -122.4194], 'dymaxion');
  return {
    projected,
    geographic: projected === null ? null : unprojectCoordinates(projected, 'dymaxion'),
  };
}
```

For a custom polygon on the tiled Leaflet view, use `getLeafletCellBoundary` to obtain geographic vertices. For a Dymaxion polygon, use the renderer’s d3 clipping and path pipeline so a cell crossing a seam follows the unfolded net. [Projection helpers](../../client/src/utils/projections.ts)
