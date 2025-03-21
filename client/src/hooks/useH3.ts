import { useState, useCallback } from 'react';
import * as h3 from 'h3-js';
import { H3Cell } from '../types';

export const useH3 = (initialResolution: number = 2) => {
  const [resolution, setResolution] = useState(
    Math.max(0, Math.min(15, initialResolution))
  );

  const setH3Resolution = useCallback((newResolution: number) => {
    setResolution(Math.max(0, Math.min(15, newResolution)));
  }, []);

  const getHexagon = useCallback((lat: number, lng: number): H3Cell => {
    const h3Index = h3.latLngToCell(lat, lng, resolution);
    const bounds = h3.cellToBoundary(h3Index);
    const [centerLat, centerLng] = h3.cellToLatLng(h3Index);

    return {
      id: h3Index,
      center: [centerLat, centerLng],
      bounds: bounds,
    };
  }, [resolution]);

  const getHexagonsInBoundingBox = useCallback((
    north: number,
    south: number,
    east: number,
    west: number
  ): H3Cell[] => {
    const hexagons: H3Cell[] = [];
    const step = Math.max((north - south) / 10, (east - west) / 10);

    // Handle antimeridian crossing
    const normalizedEast = east < west ? east + 360 : east;
    
    for (let lat = south; lat <= north; lat += step) {
      for (let lng = west; lng <= normalizedEast; lng += step) {
        const normalizedLng = lng > 180 ? lng - 360 : lng;
        const hexagon = getHexagon(lat, normalizedLng);
        if (!hexagons.some(h => h.id === hexagon.id)) {
          hexagons.push(hexagon);
        }
      }
    }

    return hexagons;
  }, [getHexagon]);

  const getNeighbors = useCallback((h3Index: string): H3Cell[] => {
    const neighborIndexes = h3.gridDisk(h3Index, 1);
    // Remove the center cell from neighbors
    const neighbors = neighborIndexes.filter(index => index !== h3Index);
    return neighbors.map(index => {
      const bounds = h3.cellToBoundary(index);
      const [centerLat, centerLng] = h3.cellToLatLng(index);
      return {
        id: index,
        center: [centerLat, centerLng],
        bounds: bounds,
      };
    });
  }, []);

  return {
    resolution,
    setResolution: setH3Resolution,
    getHexagon,
    getHexagonsInBoundingBox,
    getNeighbors,
  };
}; 