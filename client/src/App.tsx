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
    <Map
      initialState={mapState}
      onStateChange={({ center, zoom }) => updateState({ center, zoom })}
      controls={
        <MapControls
          currentProjection={mapState.projection}
          minResolution={mapState.minResolution}
          maxResolution={mapState.maxResolution}
          onProjectionChange={projection => updateState({ projection })}
          onMinResolutionChange={minResolution => updateState({ minResolution })}
          onMaxResolutionChange={maxResolution => updateState({ maxResolution })}
        />
      }
    />
  );
}

export default App;
