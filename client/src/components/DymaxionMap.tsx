import { useEffect, useMemo } from 'react';
import { cellToLatLng } from 'h3-js';
import { sampleResolutionLayers } from '../utils/h3Cells';
import {
  dymaxionGraticule,
  dymaxionOutline,
  dymaxionViewBox,
  getDymaxionCellPath,
} from '../utils/dymaxionPaths';
import { projectCoordinates } from '../utils/projections';

interface DymaxionMapProps {
  minResolution: number;
  maxResolution: number;
  selectedCell: string | null;
  onSelect: (id: string) => void;
  onSamples: (cells: string[]) => void;
}

export default function DymaxionMap({
  minResolution,
  maxResolution,
  selectedCell,
  onSelect,
  onSamples,
}: DymaxionMapProps) {
  const cells = useMemo(() => sampleResolutionLayers([90, -90, 180, -180], minResolution, maxResolution)
    .flatMap(({ ids }) => ids)
    .map(id => ({ id, path: getDymaxionCellPath(id) }))
    .filter(cell => cell.path !== null), [minResolution, maxResolution]);
  useEffect(() => onSamples(cells.map(({ id }) => id)), [onSamples, cells]);
  const selectedPath = cells.find(({ id }) => id === selectedCell)?.path;
  const selectedCenter = selectedPath && selectedCell
    ? projectCoordinates(cellToLatLng(selectedCell), 'dymaxion')
    : null;

  return (
    <svg
      aria-labelledby="dymaxion-title"
      role="img"
      viewBox={dymaxionViewBox}
      className="dymaxion-map"
    >
      <title id="dymaxion-title">Dymaxion world map with sampled H3 cells</title>
      <path className="dymaxion-outline" d={dymaxionOutline ?? undefined} />
      <path className="dymaxion-graticule" d={dymaxionGraticule ?? undefined} />
      <g className="dymaxion-cells">
        {cells.map(({ id, path }) => (
          <path
            key={id}
            d={path ?? undefined}
            vectorEffect="non-scaling-stroke"
            onClick={() => onSelect(id)}
          />
        ))}
      </g>
      {selectedPath && (
        <path className="dymaxion-selection" d={selectedPath} vectorEffect="non-scaling-stroke" />
      )}
      {selectedCenter && (
        <circle
          aria-hidden="true"
          className="dymaxion-selection-center"
          cx={selectedCenter[0]}
          cy={selectedCenter[1]}
          r={6}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}
