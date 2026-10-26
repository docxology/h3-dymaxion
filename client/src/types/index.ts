export type MapProjection = 'mercator' | 'robinson' | 'dymaxion';

export interface MapState {
  center: [number, number];
  zoom: number;
  projection: MapProjection;
  minResolution: number;
  maxResolution: number;
}

export const DEFAULT_MAP_STATE: MapState = {
  center: [0, 0],
  zoom: 2,
  projection: 'mercator',
  minResolution: 2,
  maxResolution: 5
};

export interface H3Cell {
  id: string;
  center: [number, number];
  bounds: [number, number][];
}

export interface MapControlsProps {
  currentState: MapState;
  onStateChange: (newState: Partial<MapState>) => void;
}

export interface MapProps {
  initialState: MapState;
  onStateChange: (newState: Partial<MapState>) => void;
}

export interface H3LayerProps {
  cells: H3Cell[];
  projection: MapProjection;
  minResolution: number;
  maxResolution: number;
}

export interface MapControls {
  onProjectionChange: (projection: MapProjection) => void;
} 