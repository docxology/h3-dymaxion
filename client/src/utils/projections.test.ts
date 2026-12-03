import { describe, expect, it } from 'vitest';
import { getProjection, projectCoordinates, unprojectCoordinates } from './projections';

describe('projected coordinates', () => {
  it('uses d3’s Mercator screen coordinates and exposes the same fallback for Robinson', () => {
    expect(getProjection('robinson')).toBe(getProjection('mercator'));
    expect(projectCoordinates([0, 0], 'mercator')).toEqual([480, 250]);
    const geographic: [number, number] = [17, 42];
    const mercator = projectCoordinates(geographic, 'mercator');
    expect(mercator).toEqual(getProjection('mercator')([42, 17]));
    expect(projectCoordinates(geographic, 'robinson')).toEqual(mercator);
    if (!mercator) throw new Error('The geographic point must project');
    expect(unprojectCoordinates(mercator, 'robinson')).toEqual(unprojectCoordinates(mercator, 'mercator'));
  });

  it.each([
    [37.7749, -122.4194], [35.7, 139.7], [0, 0], [89.9, 180], [-89.9, -179.999],
  ])('round-trips [latitude %f, longitude %f] through AirOcean', (lat, lng) => {
    const projected = projectCoordinates([lat, lng], 'dymaxion');
    expect(projected).toEqual(getProjection('dymaxion')([lng, lat]));
    if (!projected) throw new Error('The geographic point must project');
    const restored = unprojectCoordinates(projected, 'dymaxion');
    expect(restored?.[0]).toBeCloseTo(lat, 7);
    expect(restored?.[1]).toBeCloseTo(lng, 7);
  });

  it('round-trips asymmetric coordinates through Mercator', () => {
    const projected = projectCoordinates([17, 42], 'mercator');
    if (!projected) throw new Error('The geographic point must project');
    const restored = unprojectCoordinates(projected, 'mercator');
    expect(restored?.[0]).toBeCloseTo(17, 10);
    expect(restored?.[1]).toBeCloseTo(42, 10);
  });

  it('returns null for invalid coordinates and positions outside the AirOcean net', () => {
    expect(projectCoordinates([91, 42], 'dymaxion')).toBeNull();
    expect(projectCoordinates([0, Infinity], 'mercator')).toBeNull();
    expect(unprojectCoordinates([-100, -100], 'dymaxion')).toBeNull();
    expect(unprojectCoordinates([NaN, 250], 'mercator')).toBeNull();
  });
});
