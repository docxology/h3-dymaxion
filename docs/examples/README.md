# Worked examples

[Run the app](../../README.md#getting-started) before following the map walkthrough. The code samples belong in `client/src/` and use the existing client dependencies.

## Compare the tiled map and world net

1. In Mercator, pan and zoom to a place you know. The preview redraws its H3 samples for the visible geographic bounds. Hover over a rendered cell to see its visible H3 neighbors.
2. Click or tap a drawn cell, then read its **H3 index**, **Resolution**, **Cell type**, **Cell center**, and **H3 spherical area** under **Inspect a sample**. Alternatively, use the keyboard in the **Sample resolution** and **Sample H3 index** menus. The selected outline is labeled in the map legend.
3. Try a coarser or finer range. Map zoom changes the view, and H3 resolution sets the size of cells. If a new sample set omits the chosen index, the active selection disappears.
4. Choose Dymaxion to see the full-globe Airocean net. Its legend identifies the net edge, 10° graticule, and sampled cells. The view samples the whole globe and uses a fixed SVG overview. Inspect **Dymaxion pieces** to see whether the displayed cell crosses a projection seam. The **Selected center** marker helps locate fine-resolution cells at world scale.
5. Switch back to Mercator to return to the previous geographic viewport. Robinson uses the same Mercator renderer. Compare cell identities only when an index is in both drawn sample sets.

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

After `setResolution` updates the hook state, the next render looks up the point at the new resolution. Pass the `cell.id` returned by `getHexagon` to `getNeighbors` to get its radius-one neighbors at the cell’s encoded resolution, excluding the cell itself.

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

## Trace one H3 index through a seam

The paper’s seam fixture `801bfffffffffff` is a resolution-0 H3 cell. Ask both surfaces for that cell’s geometry while keeping its index as the join key. Leaflet receives geographic vertices. The Dymaxion SVG path can contain multiple subpaths.

```ts
import { cellArea, isPentagon, UNITS } from 'h3-js';
import { getDymaxionCellPath } from './utils/dymaxionPaths';
import { getLeafletCellBoundary } from './utils/projections';

export function describeSeamCell() {
  const id = '801bfffffffffff';
  return {
    id,
    cellType: isPentagon(id) ? 'Pentagon' : 'Hexagon',
    sphericalAreaKm2: cellArea(id, UNITS.km2),
    geographicBoundary: getLeafletCellBoundary(id, 'mercator'),
    dymaxionPath: getDymaxionCellPath(id),
  };
}
```

The [measurement script](../manuscript/evidence/measure.mjs) produces a [receipt](../manuscript/evidence/measurements.json) that records closed SVG seam fragments and their vertex counts separately from the bounds sampler’s unique-cell counts. [Reproduce the paper’s evidence](../README.md#reproduce-the-papers-evidence)
