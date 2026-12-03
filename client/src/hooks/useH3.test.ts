import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { getResolution } from 'h3-js';
import { useH3 } from './useH3';

describe('useH3', () => {
  it('initializes with the provided resolution', () => {
    const { result } = renderHook(() => useH3(3));
    expect(result.current.resolution).toBe(3);
  });

  it('initializes with default resolution when not provided', () => {
    const { result } = renderHook(() => useH3());
    expect(result.current.resolution).toBe(2);
  });

  it('allows changing resolution', () => {
    const { result } = renderHook(() => useH3(2));
    
    act(() => {
      result.current.setResolution(4);
    });

    expect(result.current.resolution).toBe(4);
  });

  it('clamps resolution to valid range', () => {
    const { result } = renderHook(() => useH3(2));
    
    act(() => {
      result.current.setResolution(-1);
    });
    expect(result.current.resolution).toBe(0);

    act(() => {
      result.current.setResolution(16);
    });
    expect(result.current.resolution).toBe(15);
  });

  it('uses a valid integer for non-integer and non-finite resolution input', () => {
    const { result } = renderHook(() => useH3(4.9));
    expect(result.current.resolution).toBe(4);
    expect(getResolution(result.current.getHexagon(0, 0).id)).toBe(4);

    act(() => result.current.setResolution(Number.NaN));
    expect(result.current.resolution).toBe(2);
  });

  describe('getHexagon', () => {
    it('generates valid H3 cells', () => {
      const { result } = renderHook(() => useH3(2));
      const cell = result.current.getHexagon(0, 0);

      expect(cell).toBeDefined();
      expect(cell.id).toBeDefined();
      expect(Array.isArray(cell.center)).toBe(true);
      expect(cell.center.length).toBe(2);
      expect(Array.isArray(cell.bounds)).toBe(true);
      expect(cell.bounds.length).toBeGreaterThan(0);
    });

    it('handles extreme coordinates', () => {
      const { result } = renderHook(() => useH3(2));
      const cell = result.current.getHexagon(89.9, 179.9);

      expect(cell).toBeDefined();
      expect(cell.id).toBeDefined();
      expect(Array.isArray(cell.center)).toBe(true);
      expect(cell.center.length).toBe(2);
      expect(Array.isArray(cell.bounds)).toBe(true);
      expect(cell.bounds.length).toBeGreaterThan(0);
    });

    it('generates different cells at different resolutions', () => {
      const { result } = renderHook(() => useH3(2));
      const cell1 = result.current.getHexagon(0, 0);

      act(() => {
        result.current.setResolution(4);
      });

      const cell2 = result.current.getHexagon(0, 0);
      expect(cell1.id).not.toBe(cell2.id);
    });
  });

  describe('getHexagonsInBoundingBox', () => {
    it('generates hexagons in bounding box', () => {
      const { result } = renderHook(() => useH3(2));
      const hexagons = result.current.getHexagonsInBoundingBox(1, -1, 1, -1);

      expect(Array.isArray(hexagons)).toBe(true);
      expect(hexagons.length).toBeGreaterThan(0);
      hexagons.forEach(hex => {
        expect(hex.id).toBeDefined();
        expect(Array.isArray(hex.center)).toBe(true);
        expect(Array.isArray(hex.bounds)).toBe(true);
      });
    });

    it('handles bounding boxes crossing the antimeridian', () => {
      const { result } = renderHook(() => useH3(2));
      const hexagons = result.current.getHexagonsInBoundingBox(1, -1, -179, 179);

      expect(Array.isArray(hexagons)).toBe(true);
      expect(hexagons.length).toBeGreaterThan(0);
    });

    it('returns more hexagons at higher resolutions', () => {
      const { result } = renderHook(() => useH3(2));
      const lowResHexagons = result.current.getHexagonsInBoundingBox(1, -1, 1, -1);

      act(() => {
        result.current.setResolution(4);
      });

      const highResHexagons = result.current.getHexagonsInBoundingBox(1, -1, 1, -1);
      expect(highResHexagons.length).toBeGreaterThan(lowResHexagons.length);
    });
  });

  describe('getNeighbors', () => {
    it('finds neighbors of a cell', () => {
      const { result } = renderHook(() => useH3(2));
      const cell = result.current.getHexagon(0, 0);
      const neighbors = result.current.getNeighbors(cell.id);

      expect(Array.isArray(neighbors)).toBe(true);
      expect(neighbors.length).toBeGreaterThan(0);
      neighbors.forEach(neighbor => {
        expect(neighbor.id).toBeDefined();
        expect(Array.isArray(neighbor.center)).toBe(true);
        expect(Array.isArray(neighbor.bounds)).toBe(true);
      });
    });

    it('returns exactly 6 neighbors for non-pentagon cells', () => {
      const { result } = renderHook(() => useH3(2));
      const cell = result.current.getHexagon(0, 0);
      const neighbors = result.current.getNeighbors(cell.id);

      // Most H3 cells are hexagons with 6 neighbors
      expect(neighbors.length).toBe(6);
    });

    it('returns unique neighbors', () => {
      const { result } = renderHook(() => useH3(2));
      const cell = result.current.getHexagon(0, 0);
      const neighbors = result.current.getNeighbors(cell.id);

      const uniqueIds = new Set(neighbors.map(n => n.id));
      expect(uniqueIds.size).toBe(neighbors.length);
    });

    it('maintains resolution when finding neighbors', () => {
      const { result } = renderHook(() => useH3(2));
      const cell = result.current.getHexagon(0, 0);
      const neighbors = result.current.getNeighbors(cell.id);

      neighbors.forEach(neighbor => {
        expect(neighbor.id.length).toBe(cell.id.length);
      });
    });
  });
}); 