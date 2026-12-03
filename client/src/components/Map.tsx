import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { MapContainer, Polygon, TileLayer, useMap, useMapEvent } from 'react-leaflet';
import type { Map as LeafletMap, Polygon as LeafletPolygon } from 'leaflet';
import { gridDisk } from 'h3-js';
import 'leaflet/dist/leaflet.css';
import { getLeafletCellBoundary, sampleResolutionLayers } from '../utils/h3Cells';
import type { MapState } from '../types';

const DymaxionMap = lazy(() => import('./DymaxionMap'));

interface MapProps {
  initialState: MapState;
  onStateChange?: (state: MapState) => void;
}

function readViewport(map: LeafletMap) {
  const bounds = map.getBounds();
  const center = map.getCenter();
  return {
    bounds: [bounds.getNorth(), bounds.getSouth(), bounds.getEast(), bounds.getWest()] as
      [number, number, number, number],
    center: [center.lat, center.lng] as [number, number],
    zoom: map.getZoom(),
  };
}

function LeafletCells({ initialState, onStateChange }: MapProps) {
  const map = useMap();
  const [viewport, setViewport] = useState(() => readViewport(map));
  const visibleCells = useRef(new globalThis.Map<string, LeafletPolygon>());
  useMapEvent('moveend', () => {
    const next = readViewport(map);
    setViewport(next);
    onStateChange?.({ ...initialState, center: next.center, zoom: next.zoom });
  });

  const { minResolution, maxResolution } = initialState;
  const polygons = useMemo(() => sampleResolutionLayers(viewport.bounds, minResolution, maxResolution)
    .flatMap(({ ids, resolution }) => ids.map(id => ({
      id,
      positions: getLeafletCellBoundary(id, 'mercator', viewport.center[1]),
      fillOpacity: 0.12 + 0.2 * (resolution - minResolution) / Math.max(1, maxResolution - minResolution),
    }))), [viewport, minResolution, maxResolution]);

  function highlightNeighbors(cellId: string, highlighted: boolean) {
    for (const id of gridDisk(cellId, 1)) {
      const color = highlighted ? (id === cellId ? '#ffbe4b' : '#59d7ad') : '#3ba1f3';
      visibleCells.current.get(id)?.setStyle({ color, weight: highlighted ? 2 : 1 });
    }
  }

  return polygons.map(({ id, positions, fillOpacity }) => (
    <Polygon
      key={id}
      ref={layer => {
        if (layer) visibleCells.current.set(id, layer);
        else visibleCells.current.delete(id);
      }}
      positions={positions}
      pathOptions={{ color: '#3ba1f3', fillOpacity, weight: 1 }}
      eventHandlers={{
        mouseover: () => highlightNeighbors(id, true),
        mouseout: () => highlightNeighbors(id, false),
      }}
    />
  ));
}

export function Map({ initialState, onStateChange }: MapProps) {
  return (
    <main aria-label="H3 map" style={{ position: 'absolute', inset: 0 }}>
      {initialState.projection === 'dymaxion' ? (
        <Suspense fallback={<p role="status">Loading Dymaxion map…</p>}>
          <DymaxionMap
            minResolution={initialState.minResolution}
            maxResolution={initialState.maxResolution}
          />
        </Suspense>
      ) : (
        <MapContainer center={initialState.center} zoom={initialState.zoom} preferCanvas>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LeafletCells initialState={initialState} onStateChange={onStateChange} />
        </MapContainer>
      )}
    </main>
  );
}
