import { getHexagonAreaAvg, UNITS } from 'h3-js';
import { useId } from 'react';
import type { MapControls as MapControlsCallbacks, MapProjection } from '../types';

interface MapControlsProps extends MapControlsCallbacks {
  currentProjection: MapProjection;
  minResolution: number;
  maxResolution: number;
  onMinResolutionChange: (value: number) => void;
  onMaxResolutionChange: (value: number) => void;
}

const areaFormat = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 3 });

function describeAverageArea(resolution: number): string {
  const area = getHexagonAreaAvg(resolution, UNITS.km2);
  return area >= 1 ? `${areaFormat.format(area)} km²` : `${areaFormat.format(area * 1e6)} m²`;
}

export function MapControls({
  currentProjection,
  minResolution,
  maxResolution,
  onProjectionChange,
  onMinResolutionChange,
  onMaxResolutionChange,
}: MapControlsProps) {
  const id = useId();
  const projectionId = `${id}-projection`;
  const minResolutionId = `${id}-min-resolution`;
  const maxResolutionId = `${id}-max-resolution`;
  const minAreaId = `${id}-min-area`;
  const maxAreaId = `${id}-max-area`;

  return (
    <section aria-label="Map controls" className="map-controls">
      <h2>Map settings</h2>
      <label htmlFor={projectionId}>Map projection</label>
      <select
        id={projectionId}
        value={currentProjection}
        onChange={event => onProjectionChange(event.currentTarget.value as MapProjection)}
      >
        <option value="mercator">Mercator</option>
        <option value="dymaxion">Dymaxion (Fuller)</option>
        <option value="robinson">Robinson (Mercator fallback)</option>
      </select>

      <div className="resolution-control">
        <label htmlFor={minResolutionId}>Minimum H3 resolution</label>
        <span aria-hidden="true">{minResolution}</span>
        <input
          id={minResolutionId}
          type="range"
          min={0}
          max={maxResolution}
          value={minResolution}
          aria-describedby={minAreaId}
          onChange={event => onMinResolutionChange(event.currentTarget.valueAsNumber)}
        />
        <p id={minAreaId}>Average hexagon area {describeAverageArea(minResolution)}</p>
      </div>

      <div className="resolution-control">
        <label htmlFor={maxResolutionId}>Maximum H3 resolution</label>
        <span aria-hidden="true">{maxResolution}</span>
        <input
          id={maxResolutionId}
          type="range"
          min={minResolution}
          max={15}
          value={maxResolution}
          aria-describedby={maxAreaId}
          onChange={event => onMaxResolutionChange(event.currentTarget.valueAsNumber)}
        />
        <p id={maxAreaId}>Average hexagon area {describeAverageArea(maxResolution)}</p>
      </div>
    </section>
  );
}
