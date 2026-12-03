import { describe, expect, it } from 'vitest';
import { getRes0Cells } from 'h3-js';
import { dymaxionGraticule, dymaxionOutline, dymaxionViewBox, getDymaxionCellPath } from './dymaxionPaths';

describe('AirOcean SVG paths', () => {
  it('generates a finite full-world net, graticule and path for each resolution-zero cell', () => {
    expect(dymaxionOutline).toMatch(/^M/);
    expect(dymaxionGraticule).toMatch(/^M/);
    expect(dymaxionViewBox.split(' ').map(Number).every(Number.isFinite)).toBe(true);
    for (const cell of getRes0Cells()) {
      const path = getDymaxionCellPath(cell);
      expect(path).toMatch(/^M.+Z$/);
      expect(path).not.toMatch(/NaN|Infinity/);
    }
  });

  it('splits a real seam-crossing cell into short disjoint subpaths', () => {
    const path = getDymaxionCellPath('801bfffffffffff');
    if (!path) throw new Error('The seam-crossing cell must render');
    const rings = path.split('M').slice(1);
    expect(rings).toHaveLength(2);
    for (const ring of rings) {
      const points = ring.slice(0, -1).split('L').map(pair => pair.split(',').map(Number));
      points.forEach(([x, y], index) => {
        const [nextX, nextY] = points[(index + 1) % points.length];
        expect(Math.hypot(nextX - x, nextY - y)).toBeLessThan(65);
      });
    }
  });
});
