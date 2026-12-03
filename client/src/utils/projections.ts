import { geoMercator } from 'd3-geo';
import { geoAirocean } from 'd3-geo-polygon';
import type { MapProjection } from '../types';

export { getLeafletCellBoundary } from './h3Cells';

const mercatorProjection = geoMercator()
  .scale(100)
  .translate([480, 250])
  .precision(0.1);

// Keep AirOcean's orientation and preclip so rings are split at the cuts in the net.
const dymaxionProjection = geoAirocean().precision(0.2);

export function getProjection(type: MapProjection) {
  return type === 'dymaxion' ? dymaxionProjection : mercatorProjection;
}

export function projectCoordinates(
  [lat, lng]: [number, number],
  projection: MapProjection,
): [number, number] | null {
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng)) return null;
  const coordinates = getProjection(projection)([lng, lat]);
  return coordinates?.every(Number.isFinite) ? coordinates : null;
}

export function unprojectCoordinates(
  coordinates: [number, number],
  projection: MapProjection,
): [number, number] | null {
  if (!coordinates.every(Number.isFinite)) return null;
  const point = getProjection(projection).invert?.(coordinates);
  return point?.every(Number.isFinite) ? [point[1], point[0]] : null;
}
