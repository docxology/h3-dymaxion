import { describe, it, expect } from 'vitest';
import { getProjection, projectCoordinates, unprojectCoordinates } from './projections';

describe('Projections', () => {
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
      // @ts-ignore - Testing invalid input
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

    it('handles null projection result by returning original coordinates', () => {
      const coords: [number, number] = [0, 0];
      const mockProjection = getProjection('mercator');
      mockProjection.scale = () => null as any;
      const projected = projectCoordinates(coords, 'mercator');
      expect(projected).toEqual(coords);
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

    it('returns original coordinates when projection has no invert function', () => {
      const coords: [number, number] = [0, 0];
      const mockProjection = getProjection('mercator');
      mockProjection.invert = undefined;
      const unprojected = unprojectCoordinates(coords, 'mercator');
      expect(unprojected).toEqual(coords);
    });

    it('handles null unprojection result by returning original coordinates', () => {
      const coords: [number, number] = [0, 0];
      const mockProjection = getProjection('mercator');
      mockProjection.invert = () => null as any;
      const unprojected = unprojectCoordinates(coords, 'mercator');
      expect(unprojected).toEqual(coords);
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