import { useState, useCallback } from 'react';
import { gridDisk, latLngToCell } from 'h3-js';
import { clampResolution, describeCell, sampleCellIds } from '../utils/h3Cells';

export function useH3(initialResolution = 2) {
  const [resolution, setResolution] = useState(() => clampResolution(initialResolution));

  const setH3Resolution = useCallback((newResolution: number) => {
    setResolution(clampResolution(newResolution));
  }, []);

  const getHexagon = useCallback((lat: number, lng: number) =>
    describeCell(latLngToCell(lat, lng, resolution)), [resolution]);

  const getHexagonsInBoundingBox = useCallback((
    north: number,
    south: number,
    east: number,
    west: number,
  ) => sampleCellIds([north, south, east, west], resolution).map(describeCell), [resolution]);

  const getNeighbors = useCallback((h3Index: string) =>
    gridDisk(h3Index, 1).filter(index => index !== h3Index).map(describeCell), []);

  return {
    resolution,
    setResolution: setH3Resolution,
    getHexagon,
    getHexagonsInBoundingBox,
    getNeighbors,
  };
}
