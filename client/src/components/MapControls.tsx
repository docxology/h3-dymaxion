import { getHexagonAreaAvg, UNITS } from 'h3-js';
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
  return (
    <section aria-label="Map controls" className="map-controls">
      <h2>Map settings</h2>
      <label htmlFor="map-projection">Map projection</label>
      <select
        id="map-projection"
        value={currentProjection}
        onChange={event => onProjectionChange(event.currentTarget.value as MapProjection)}
      >
        <option value="mercator">Mercator</option>
        <option value="dymaxion">Dymaxion (Fuller)</option>
        <option value="robinson">Robinson (Mercator fallback)</option>
      </select>

      <div className="resolution-control">
        <label htmlFor="min-resolution">Minimum H3 resolution</label>
        <span aria-hidden="true">{minResolution}</span>
        <input
          id="min-resolution"
          type="range"
          min={0}
          max={maxResolution}
          value={minResolution}
          aria-describedby="min-area"
          onChange={event => onMinResolutionChange(event.currentTarget.valueAsNumber)}
        />
        <p id="min-area">Average hexagon area {describeAverageArea(minResolution)}</p>
      </div>

      <div className="resolution-control">
        <label htmlFor="max-resolution">Maximum H3 resolution</label>
        <span aria-hidden="true">{maxResolution}</span>
        <input
          id="max-resolution"
          type="range"
          min={minResolution}
          max={15}
          value={maxResolution}
          aria-describedby="max-area"
          onChange={event => onMaxResolutionChange(event.currentTarget.valueAsNumber)}
        />
        <p id="max-area">Average hexagon area {describeAverageArea(maxResolution)}</p>
      </div>
    </section>
  );
}
