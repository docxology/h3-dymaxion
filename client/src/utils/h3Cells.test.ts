import { describe, expect, it } from 'vitest';
import { cellToBoundary, getResolution, latLngToCell } from 'h3-js';
import { getLeafletCellBoundary, sampleCellIds, sampleResolutionLayers } from './h3Cells';

describe('geographic Leaflet cell boundaries', () => {
  it('preserves H3 latitude and longitude in both geographic views', () => {
    const cellId = latLngToCell(37.77, -122.42, 8);
    const boundary = getLeafletCellBoundary(cellId, 'mercator');
    expect(boundary).toEqual(cellToBoundary(cellId));
    expect(boundary[0][0]).toBeCloseTo(37.768823, 5);
    expect(boundary[0][1]).toBeCloseTo(-122.416823, 5);
    expect(getLeafletCellBoundary(cellId, 'robinson')).toEqual(boundary);
  });

  it('moves a dateline-crossing polygon into the viewport’s world copy without a long chord', () => {
    const cellId = latLngToCell(0, 179.9, 2);
    const source = cellToBoundary(cellId);
    expect(source.some(([, longitude]) => longitude > 175)).toBe(true);
    expect(source.some(([, longitude]) => longitude < -175)).toBe(true);
    const east = getLeafletCellBoundary(cellId, 'mercator', 181);
    const west = getLeafletCellBoundary(cellId, 'mercator', -179);
    expect(east.map(([latitude]) => latitude)).toEqual(source.map(([latitude]) => latitude));
    for (let index = 0; index < east.length; index++) {
      expect(east[index][1]).toBeGreaterThan(175);
      expect(east[index][1]).toBeLessThan(185);
      expect(east[index][1] - west[index][1]).toBeCloseTo(360, 10);
    }
  });
});

describe('bounded H3 sampling', () => {
  it('samples exactly one cell for a point extent and rejects invalid extents', () => {
    expect(sampleCellIds([17, 17, 42, 42], 5)).toEqual([latLngToCell(17, 42, 5)]);
    expect(sampleCellIds([1, 2, 42, 42], 5)).toEqual([]);
    expect(sampleCellIds([90, 91, 42, 42], 5)).toEqual([]);
    expect(sampleCellIds([NaN, 17, 42, 42], 5)).toEqual([]);
  });

  it('samples short antimeridian extents and equivalent Leaflet world copies identically', () => {
    const samples = sampleCellIds([1, -1, -179, 179], 6);
    expect(samples).toEqual(sampleCellIds([1, -1, 181, 179], 6));
    expect(samples).toEqual(sampleCellIds([1, -1, 541, 539], 6));
    expect(samples).toContain(latLngToCell(0, 180, 6));
    expect(samples).toContain(latLngToCell(-1, 179, 6));
    expect(samples).toContain(latLngToCell(1, -179, 6));
    expect(samples).not.toContain(latLngToCell(0, 0, 6));
  });

  it('bounds every resolution layer even when the view spans more than a world', () => {
    const layers = sampleResolutionLayers([100, -100, 720, -720], 0, 15);
    expect(layers).toHaveLength(16);
    for (const { resolution, ids } of layers) {
      expect(ids.length).toBeGreaterThan(1);
      expect(ids.length).toBeLessThanOrEqual(121);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.every(id => getResolution(id) === resolution)).toBe(true);
    }
  });
});
