import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MapContainer, Polygon, TileLayer, useMap, useMapEvent } from 'react-leaflet';
import type { Map as LeafletMap, Polygon as LeafletPolygon } from 'leaflet';
import { gridDisk } from 'h3-js';
import 'leaflet/dist/leaflet.css';
import { getLeafletCellBoundary, sampleResolutionLayers } from '../utils/h3Cells';
import type { MapState } from '../types';
import { CellInspector } from './CellInspector';

const DymaxionMap = lazy(() => import('./DymaxionMap'));

const viewTitles = {
  mercator: 'Mercator',
  dymaxion: 'Dymaxion world net',
  robinson: 'Robinson · Mercator fallback',
};

const countFormat = new Intl.NumberFormat();

interface MapProps {
  initialState: MapState;
  onStateChange?: (state: MapState) => void;
  controls?: ReactNode;
}

interface CellDisplayProps {
  selectedCell: string | null;
  onSelect: (id: string) => void;
  onSamples: (cells: string[]) => void;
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

function LeafletCells({
  initialState,
  onStateChange,
  selectedCell,
  onSelect,
  onSamples,
}: MapProps & CellDisplayProps) {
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

  useEffect(() => onSamples(polygons.map(({ id }) => id)), [onSamples, polygons]);

  function highlightNeighbors(cellId: string, highlighted: boolean) {
    for (const id of gridDisk(cellId, 1)) {
      if (id === selectedCell) continue;
      const color = highlighted ? (id === cellId ? '#ffbe4b' : '#59d7ad') : '#087291';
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
      pathOptions={{
        color: selectedCell === id ? '#b54800' : '#087291',
        dashArray: selectedCell === id ? '5 3' : undefined,
        fillOpacity,
        weight: selectedCell === id ? 3 : 1,
      }}
      eventHandlers={{
        click: () => onSelect(id),
        mouseover: () => highlightNeighbors(id, true),
        mouseout: () => highlightNeighbors(id, false),
      }}
    />
  ));
}

export function Map({ initialState, onStateChange, controls }: MapProps) {
  const { projection, minResolution, maxResolution } = initialState;
  const isDymaxion = projection === 'dymaxion';
  const [selection, setSelection] = useState<string | null>(null);
  const [samples, setSamples] = useState<{
    projection: MapState['projection'];
    minResolution: number;
    maxResolution: number;
    cells: string[];
    piecesByCell?: ReadonlyMap<string, number>;
  }>();
  const onSamples = useCallback((cells: string[], piecesByCell?: ReadonlyMap<string, number>) => {
    setSamples({ projection, minResolution, maxResolution, cells, piecesByCell });
  }, [projection, minResolution, maxResolution]);

  const currentSamples = samples?.projection === projection && samples.minResolution === minResolution &&
    samples.maxResolution === maxResolution ? samples : undefined;
  const cells = currentSamples?.cells;
  const selectedCell = selection && cells?.includes(selection) ? selection : null;
  const dymaxionPieces = selectedCell ? currentSamples?.piecesByCell?.get(selectedCell) : undefined;
  const count = cells ? countFormat.format(cells.length) : '…';

  return (
    <div className="map-layout">
      <main aria-label="H3 map" className="map-canvas">
        <header className="map-heading">
          <div>
            <h1>{viewTitles[projection]}</h1>
            <p>{isDymaxion ? 'Offline · Airocean projection' : 'Geographic viewport · OpenStreetMap tiles'}</p>
          </div>
          <p className="sample-count" role="status">
            <strong>{count}</strong> {cells?.length === 1 ? 'sampled cell' : 'sampled cells'}
          </p>
        </header>
        <div className={`map-surface${isDymaxion ? ' map-surface--dymaxion' : ''}`}>
          {isDymaxion ? (
            <Suspense fallback={<p role="status">Loading Dymaxion map…</p>}>
              <DymaxionMap
                minResolution={minResolution}
                maxResolution={maxResolution}
                selectedCell={selectedCell}
                onSelect={setSelection}
                onSamples={onSamples}
              />
            </Suspense>
          ) : (
            <MapContainer center={initialState.center} zoom={initialState.zoom} preferCanvas>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <LeafletCells
                initialState={initialState}
                onStateChange={onStateChange}
                selectedCell={selectedCell}
                onSelect={setSelection}
                onSamples={onSamples}
              />
            </MapContainer>
          )}
        </div>
        <footer className={`map-legend${isDymaxion ? '' : ' map-legend--geographic'}`} aria-label="Map legend">
          <ul>
            <li><i className="legend-mark legend-mark--cell" />Sampled H3 cell</li>
            {isDymaxion && <>
              <li><i className="legend-mark legend-mark--net" />Net edge</li>
              <li><i className="legend-mark legend-mark--grid" />10° graticule</li>
            </>}
            {selectedCell && (
              <li><i className="legend-mark legend-mark--selected" />Selected outline</li>
            )}
            {selectedCell && isDymaxion && (
              <li><i className="legend-mark legend-mark--center" />Selected center</li>
            )}
          </ul>
          <p>Cells come from a fixed grid of sample points at each resolution. Gaps are expected.</p>
        </footer>
      </main>
      <aside aria-label="Map controls and inspection" className="map-sidebar">
        {controls}
        <CellInspector
          cells={cells ?? []}
          selectedCell={selectedCell}
          dymaxionPieces={dymaxionPieces}
          onSelect={setSelection}
        />
      </aside>
    </div>
  );
}
