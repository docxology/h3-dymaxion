import { describe, it, expect } from 'vitest';
import { cellToBoundary, latLngToCell } from 'h3-js';
import {
  getLeafletCellBoundary,
  getProjection,
  projectCoordinates,
  unprojectCoordinates,
} from './projections';

describe('Projections', () => {
  describe('getLeafletCellBoundary', () => {
    const cellId = latLngToCell(37.77, -122.42, 8);

    it('keeps latitude and longitude in Leaflet order through the Mercator path', () => {
      const boundary = getLeafletCellBoundary(cellId, 'mercator');
      expect(boundary).toEqual(cellToBoundary(cellId));
      expect(boundary[0][0]).toBeCloseTo(37.768823, 5);
      expect(boundary[0][1]).toBeCloseTo(-122.416823, 5);
    });

    it('projects the same geographic vertex before writing the Leaflet tuple', () => {
      const boundary = getLeafletCellBoundary(cellId, 'robinson');
      expect(boundary).toHaveLength(6);
      expect(boundary[0][0]).toBeCloseTo(82.825266, 5);
      expect(boundary[0][1]).toBeCloseTo(-143.340257, 5);
    });
  });

  describe('getProjection', () => {
    it('returns a Mercator projection for mercator type', () => {
      const projection = getProjection('mercator');
      expect(projection).toBeDefined();
      expect(typeof projection.scale).toBe('function');
      expect(typeof projection.translate).toBe('function');
    });

    it('returns a Dymaxion projection for dymaxion type', () => {
      const projection = getProjection('dymaxion');
      expect(projection).toBeDefined();
      expect(typeof projection.scale).toBe('function');
      expect(typeof projection.translate).toBe('function');
    });

    it('returns Mercator projection for invalid type', () => {
      // @ts-expect-error - Exercise the fallback for callers outside TypeScript
      const projection = getProjection('invalid');
      expect(projection).toBeDefined();
      expect(projection).toEqual(getProjection('mercator'));
    });
  });

  describe('projectCoordinates', () => {
    it('projects coordinates correctly in Mercator', () => {
      const coords: [number, number] = [0, 0];
      const projected = projectCoordinates(coords, 'mercator');
      expect(Array.isArray(projected)).toBe(true);
      expect(projected.length).toBe(2);
      expect(typeof projected[0]).toBe('number');
      expect(typeof projected[1]).toBe('number');
    });

    it('projects coordinates correctly in Dymaxion', () => {
      const coords: [number, number] = [0, 0];
      const projected = projectCoordinates(coords, 'dymaxion');
      expect(Array.isArray(projected)).toBe(true);
      expect(projected.length).toBe(2);
      expect(typeof projected[0]).toBe('number');
      expect(typeof projected[1]).toBe('number');
    });

    it('handles extreme coordinates in Mercator', () => {
      const coords: [number, number] = [89.9, 180];
      const projected = projectCoordinates(coords, 'mercator');
      expect(Array.isArray(projected)).toBe(true);
      expect(projected.length).toBe(2);
      expect(Number.isFinite(projected[0])).toBe(true);
      expect(Number.isFinite(projected[1])).toBe(true);
    });

    it('handles extreme coordinates in Dymaxion', () => {
      const coords: [number, number] = [89.9, 180];
      const projected = projectCoordinates(coords, 'dymaxion');
      expect(Array.isArray(projected)).toBe(true);
      expect(projected.length).toBe(2);
      expect(Number.isFinite(projected[0])).toBe(true);
      expect(Number.isFinite(projected[1])).toBe(true);
    });

    it('converts latitude and longitude to Mercator coordinate order', () => {
      expect(projectCoordinates([17, 42], 'mercator')).toEqual([42, 17]);
    });
  });

  describe('unprojectCoordinates', () => {
    it('unprojects Mercator coordinates correctly', () => {
      const original: [number, number] = [0, 0];
      const projected = projectCoordinates(original, 'mercator');
      const unprojected = unprojectCoordinates(projected, 'mercator');
      
      expect(Math.abs(unprojected[0] - original[0])).toBeLessThan(0.0001);
      expect(Math.abs(unprojected[1] - original[1])).toBeLessThan(0.0001);
    });

    it('handles Dymaxion coordinates', () => {
      const coords: [number, number] = [0, 0];
      const unprojected = unprojectCoordinates(coords, 'dymaxion');
      expect(Array.isArray(unprojected)).toBe(true);
      expect(unprojected.length).toBe(2);
      expect(typeof unprojected[0]).toBe('number');
      expect(typeof unprojected[1]).toBe('number');
    });

    it('converts Mercator coordinates back to latitude and longitude', () => {
      expect(unprojectCoordinates([42, 17], 'mercator')).toEqual([17, 42]);
    });

    it('maintains coordinate precision through projection and unprojection', () => {
      const testCoords: [number, number][] = [
        [0, 0],
        [45, 90],
        [-45, -90],
        [89.9, 179.9],
        [-89.9, -179.9]
      ];

      testCoords.forEach(coords => {
        const projected = projectCoordinates(coords, 'mercator');
        const unprojected = unprojectCoordinates(projected, 'mercator');
        
        expect(Math.abs(unprojected[0] - coords[0])).toBeLessThan(0.0001);
        expect(Math.abs(unprojected[1] - coords[1])).toBeLessThan(0.0001);
      });
    });
  });
});
