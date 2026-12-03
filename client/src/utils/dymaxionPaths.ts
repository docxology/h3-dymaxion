import { geoGraticule10, geoPath } from 'd3-geo';
import { cellToBoundary } from 'h3-js';
import { getProjection } from './projections';

const path = geoPath(getProjection('dymaxion'));
const outline = { type: 'Sphere' } as const;

export const dymaxionOutline = path(outline);
export const dymaxionGraticule = path(geoGraticule10());
const [[left, top], [right, bottom]] = path.bounds(outline);
export const dymaxionViewBox = [left - 12, top - 12, right - left + 24, bottom - top + 24].join(' ');

export function getDymaxionCellPath(cellId: string): string | null {
  // h3-js returns a closed, counterclockwise GeoJSON ring. D3 interprets
  // clockwise spherical rings as small polygons, so reverse before clipping.
  return path({ type: 'Polygon', coordinates: [cellToBoundary(cellId, true).reverse()] });
}
