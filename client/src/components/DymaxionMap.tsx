import { useMemo } from 'react';
import { sampleResolutionLayers } from '../utils/h3Cells';
import {
  dymaxionGraticule,
  dymaxionOutline,
  dymaxionViewBox,
  getDymaxionCellPath,
} from '../utils/dymaxionPaths';

interface DymaxionMapProps {
  minResolution: number;
  maxResolution: number;
}

export default function DymaxionMap({ minResolution, maxResolution }: DymaxionMapProps) {
  const cells = useMemo(() => sampleResolutionLayers([90, -90, 180, -180], minResolution, maxResolution)
    .flatMap(({ ids }) => ids.map(id => ({ id, path: getDymaxionCellPath(id) }))),
  [minResolution, maxResolution]);

  return (
    <svg
      aria-labelledby="dymaxion-title"
      role="img"
      viewBox={dymaxionViewBox}
      className="dymaxion-map"
    >
      <title id="dymaxion-title">Dymaxion world map with sampled H3 cells</title>
      <path d={dymaxionOutline ?? undefined} fill="#152738" stroke="#6b91a8" />
      <path d={dymaxionGraticule ?? undefined} fill="none" stroke="#4b5b68" strokeWidth={0.6} />
      <g className="dymaxion-cells">
        {cells.map(({ id, path }) => path && (
          <path key={id} d={path} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </svg>
  );
}
