import type { ReactNode } from 'react';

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
  currentProjection: MapProjection;
  minResolution: number;
  maxResolution: number;
  onProjectionChange: (projection: MapProjection) => void;
  onMinResolutionChange: (value: number) => void;
  onMaxResolutionChange: (value: number) => void;
}

export interface MapProps {
  initialState: MapState;
  onStateChange?: (state: MapState) => void;
  controls?: ReactNode;
} 