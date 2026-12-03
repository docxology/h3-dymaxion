import { useState } from 'react';
import { Map } from './components/Map';
import { MapControls } from './components/MapControls';
import { DEFAULT_MAP_STATE, type MapState } from './types';

function App() {
  const [mapState, setMapState] = useState<MapState>(DEFAULT_MAP_STATE);

  function updateState(newState: Partial<MapState>) {
    setMapState(state => ({ ...state, ...newState }));
  }

  return (
    <div className="map-layout">
      <div className="map-canvas">
        <Map
          initialState={mapState}
          onStateChange={({ center, zoom }) => updateState({ center, zoom })}
        />
      </div>
      <MapControls
        currentProjection={mapState.projection}
        minResolution={mapState.minResolution}
        maxResolution={mapState.maxResolution}
        onProjectionChange={projection => updateState({ projection })}
        onMinResolutionChange={minResolution => updateState({ minResolution })}
        onMaxResolutionChange={maxResolution => updateState({ maxResolution })}
      />
    </div>
  );
}

export default App;
