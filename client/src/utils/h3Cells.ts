import { cellToBoundary, cellToLatLng, latLngToCell } from 'h3-js';
import type { H3Cell, MapProjection } from '../types';

const SAMPLE_INTERVALS = 10;

type Bounds = [north: number, south: number, east: number, west: number];

export function clampResolution(resolution: number): number {
  return Number.isNaN(resolution) ? 2 : Math.max(0, Math.min(15, Math.floor(resolution)));
}

export function describeCell(id: string): H3Cell {
  return { id, center: cellToLatLng(id), bounds: cellToBoundary(id) };
}

function wrapLongitude(longitude: number): number {
  return ((longitude + 180) % 360 + 360) % 360 - 180;
}

export function sampleCellIds([north, south, east, west]: Bounds, resolution: number): string[] {
  if (![north, south, east, west].every(Number.isFinite) || north < south) return [];
  north = Math.min(90, north);
  south = Math.max(-90, south);
  if (north < south) return [];

  const westEdge = wrapLongitude(west);
  const eastEdge = wrapLongitude(east);
  const width = Math.abs(east - west) >= 360 ? 360 : (eastEdge - westEdge + 360) % 360;
  const rows = north === south ? 0 : SAMPLE_INTERVALS;
  const columns = width === 0 ? 0 : SAMPLE_INTERVALS;
  const ids = new Set<string>();
  for (let row = 0; row <= rows; row++) {
    const lat = south + (north - south) * row / SAMPLE_INTERVALS;
    for (let column = 0; column <= columns; column++) {
      const lng = wrapLongitude(westEdge + width * column / SAMPLE_INTERVALS);
      ids.add(latLngToCell(lat, lng, resolution));
    }
  }
  return [...ids];
}

export function sampleResolutionLayers(bounds: Bounds, minimum: number, maximum: number) {
  const layers: { resolution: number; ids: string[] }[] = [];
  for (let resolution = clampResolution(minimum); resolution <= clampResolution(maximum); resolution++) {
    layers.push({ resolution, ids: sampleCellIds(bounds, resolution) });
  }
  return layers;
}

export function getLeafletCellBoundary(
  cellId: string,
  projection: Exclude<MapProjection, 'dymaxion'>,
  referenceLongitude?: number,
): [number, number][] {
  if (projection !== 'mercator' && projection !== 'robinson') {
    throw new RangeError('Leaflet cell boundaries require a geographic map');
  }
  const boundary = cellToBoundary(cellId);
  if (referenceLongitude === undefined) return boundary;

  const [, cellLongitude] = cellToLatLng(cellId);
  const worldLongitude = referenceLongitude + wrapLongitude(cellLongitude - referenceLongitude);
  return boundary.map(([lat, lng]) => [lat, worldLongitude + wrapLongitude(lng - cellLongitude)]);
}
