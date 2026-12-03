import { cellToLatLng, getResolution } from 'h3-js';
import { useId, useState } from 'react';

interface CellInspectorProps {
  cells: readonly string[];
  selectedCell: string | null;
  onSelect: (cell: string | null) => void;
}

function formatCoordinate(degrees: number, positive: string, negative: string) {
  return `${Math.abs(degrees).toFixed(5)}° ${degrees < 0 ? negative : positive}`;
}

export function CellInspector({ cells, selectedCell, onSelect }: CellInspectorProps) {
  const resolutionId = useId();
  const cellId = useId();
  const [preferredResolution, setPreferredResolution] = useState<number | null>(null);
  const resolutions = [...new Set(cells.map(getResolution))];
  const resolution = selectedCell ? getResolution(selectedCell) :
    (preferredResolution !== null && resolutions.includes(preferredResolution)
      ? preferredResolution
      : resolutions[0]);
  const choices = cells.filter(id => getResolution(id) === resolution);
  const center = selectedCell ? cellToLatLng(selectedCell) : undefined;

  return (
    <section className="cell-inspector" aria-label="Sample inspector">
      <h2>Inspect a sample</h2>
      <p className="inspection-help">Select a cell on the map or choose its H3 index here.</p>
      <div className="inspector-fields">
        <div>
          <label htmlFor={resolutionId}>Sample resolution</label>
          <select
            id={resolutionId}
            value={resolution ?? ''}
            disabled={!resolutions.length}
            onChange={event => {
              setPreferredResolution(Number(event.currentTarget.value));
              onSelect(null);
            }}
          >
            {!resolutions.length && <option value="">No samples</option>}
            {resolutions.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={cellId}>Sample H3 index</label>
          <select
            id={cellId}
            value={selectedCell ?? ''}
            disabled={!choices.length}
            onChange={event => {
              setPreferredResolution(resolution ?? null);
              onSelect(event.currentTarget.value || null);
            }}
          >
            <option value="">Choose a sample</option>
            {choices.map(id => <option key={id} value={id}>{id}</option>)}
          </select>
        </div>
      </div>
      <div className="cell-details" aria-live="polite">
        {selectedCell && center && (
          <dl>
            <div><dt>Resolution</dt><dd>{resolution}</dd></div>
            <div><dt>Cell center</dt><dd>
              {formatCoordinate(center[0], 'N', 'S')}, {formatCoordinate(center[1], 'E', 'W')}
            </dd></div>
            <div><dt>H3 index</dt><dd><code>{selectedCell}</code></dd></div>
          </dl>
        )}
      </div>
    </section>
  );
}
