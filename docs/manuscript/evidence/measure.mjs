#!/usr/bin/env node
// Run from the repository root with the pinned Node.js and client dependencies.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';

const root = new URL('../../../', import.meta.url);
const client = new URL('client/', root);
const utils = new URL('src/utils/', client);
const require = createRequire(new URL('package.json', client));
const { getNumCells, getRes0Cells, latLngToCell } = require('h3-js');

// Vite normally resolves the utility modules' extensionless imports.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.startsWith(utils.href) && /^\.\/[a-zA-Z0-9]+$/.test(specifier)) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
});
const { describeCell, sampleCellIds } = await import(new URL('h3Cells.ts', utils));
const { dymaxionViewBox, getDymaxionCellPath } = await import(new URL('dymaxionPaths.ts', utils));
const { projectCoordinates, unprojectCoordinates } = await import(new URL('projections.ts', utils));
hooks.deregister();

const ANGULAR_THRESHOLD_DEGREES = 1e-7;
const DEGREE = Math.PI / 180;
const fixtures = [
  { id: 'san-francisco', point: [37.7749, -122.4194] },
  { id: 'quito', point: [-0.1807, -78.4678] },
  { id: 'tokyo', point: [35.6762, 139.6503] },
  { id: 'reykjavik', point: [64.1466, -21.9426] },
  { id: 'cape-town', point: [-33.9249, 18.4241] },
  { id: 'sydney', point: [-33.8688, 151.2093] },
];
const grid = { latitudes: [-80, 80, 5], longitudes: [-177.5, 177.5, 5] };
const samples = [];
for (let lat = grid.latitudes[0]; lat <= grid.latitudes[1]; lat += grid.latitudes[2]) {
  for (let lng = grid.longitudes[0]; lng <= grid.longitudes[1]; lng += grid.longitudes[2]) {
    samples.push([lat, lng]);
  }
}

function precision(value) {
  return Number(value.toPrecision(8));
}

function residual(point, restored) {
  const [lat, lng] = point;
  const [restoredLat, restoredLng] = restored;
  // Compare the shorter circular longitude arc. A small-angle haversine
  // avoids the rounding to zero of a near-unit cosine dot product.
  const dLat = restoredLat - lat;
  const rawDLng = restoredLng - lng;
  const dLng = Math.abs(rawDLng) <= 180 ? rawDLng : rawDLng - Math.sign(rawDLng) * 360;
  const haversine = Math.sin(dLat * DEGREE / 2) ** 2
    + Math.cos(lat * DEGREE) * Math.cos(restoredLat * DEGREE) * Math.sin(dLng * DEGREE / 2) ** 2;
  return {
    latitude_degrees: Math.abs(dLat),
    wrapped_longitude_degrees: Math.abs(dLng),
    central_angle_degrees: 2 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, haversine)))) / DEGREE,
  };
}

function roundTrip(point, projection) {
  const output = projectCoordinates(point, projection);
  const restored = output && unprojectCoordinates(output, projection);
  return { projected: Boolean(output), residual: restored && residual(point, restored) };
}

function coordinateResults(projection) {
  let nullForwardCount = 0;
  let nullInverseCount = 0;
  let aboveThresholdCount = 0;
  const maxima = { latitude_degrees: 0, wrapped_longitude_degrees: 0, central_angle_degrees: 0 };
  let worstPoint = null;
  for (const point of samples) {
    const result = roundTrip(point, projection);
    if (!result.projected) {
      nullForwardCount++;
    } else if (!result.residual) {
      nullInverseCount++;
    } else {
      const error = result.residual;
      if (error.central_angle_degrees > ANGULAR_THRESHOLD_DEGREES) aboveThresholdCount++;
      if (error.central_angle_degrees > maxima.central_angle_degrees) worstPoint = point;
      for (const key of Object.keys(maxima)) maxima[key] = Math.max(maxima[key], error[key]);
    }
  }
  return {
    named_locations: fixtures.map(({ id, point }) => {
      const result = roundTrip(point, projection);
      return {
        id, latitude_longitude_degrees: point, forward_available: result.projected,
        round_trip_error_degrees: result.residual && precision(result.residual.central_angle_degrees),
      };
    }),
    grid: {
      count: samples.length,
      null_forward_count: nullForwardCount,
      null_inverse_count: nullInverseCount,
      above_threshold_count: aboveThresholdCount,
      maximum_absolute_residual: Object.fromEntries(Object.entries(maxima).map(([key, value]) => [key, precision(value)])),
      worst_central_angle_point_latitude_longitude_degrees: worstPoint,
    },
  };
}

function pathRings(id) {
  const path = getDymaxionCellPath(id);
  assert(path, `No AirOcean path for ${id}`);
  return path.split('M').slice(1).map(ring => {
    assert(ring.endsWith('Z'), `Unexpected open path for ${id}`);
    return ring.slice(0, -1).split('L').map(point => {
      const pair = point.split(',').map(Number);
      assert(pair.length === 2 && pair.every(Number.isFinite), `Invalid path for ${id}`);
      return pair;
    });
  });
}

function longestClosedSegment(points) {
  return Math.max(...points.map(([x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    return Math.hypot(nextX - x, nextY - y);
  }));
}

const baseCells = getRes0Cells();
const counts = {};
for (const id of baseCells) {
  const pieces = pathRings(id).length;
  counts[pieces] = (counts[pieces] ?? 0) + 1;
}

const seamFixtures = [
  { id: 'split-res0', h3: '801bfffffffffff', resolution: 0 },
  { id: 'san-francisco-res3', h3: latLngToCell(...fixtures[0].point, 3), resolution: 3 },
];

const windows = [
  { id: 'global', bounds: [90, -90, 180, -180] },
  { id: 'san-francisco', bounds: [38, 37.5, -122, -122.8] },
  { id: 'antimeridian', bounds: [10, -10, -170, 170] },
];
const resolutions = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15];
const probesPerWindow = 121;

const inputFiles = ['client/package-lock.json', ...[
  'h3Cells.ts', 'dymaxionPaths.ts', 'projections.ts',
].map(name => `client/src/utils/${name}`)];
const packageVersion = name => JSON.parse(readFileSync(new URL(`node_modules/${name}/package.json`, client), 'utf8')).version;
const evidence = {
  schema_version: 1,
  node: process.versions.node,
  platform: process.platform,
  architecture: process.arch,
  packages: Object.fromEntries(['h3-js', 'd3-geo', 'd3-geo-polygon'].map(name => [name, packageVersion(name)])),
  input_sha256: Object.fromEntries(inputFiles.map(file => [
    file, createHash('sha256').update(readFileSync(new URL(file, root))).digest('hex'),
  ])),
  coordinate_round_trip: {
    method: 'Forward then inverse on the helper coordinates, with a wrap-aware spherical central angle. This tests numerical self-consistency, not area or metric distortion.',
    grid_degrees: grid,
    grid_order: 'inclusive start, inclusive end, step',
    central_angle_threshold_degrees: ANGULAR_THRESHOLD_DEGREES,
    dymaxion: coordinateResults('dymaxion'),
    mercator: coordinateResults('mercator'),
  },
  seam_paths: {
    method: 'Count M-to-Z closed SVG rings from the client AirOcean path; segment lengths use the emitted SVG coordinates and include each closing segment.',
    view_box: dymaxionViewBox.split(' ').map(Number),
    resolution_zero: { h3_cells: baseCells.length, cells_by_subpath_count: counts },
    fixtures: seamFixtures.map(({ id, h3, resolution }) => {
      const rings = pathRings(h3);
      const cell = describeCell(h3);
      return {
        id, h3, resolution, center_latitude_longitude_degrees: cell.center.map(precision),
        boundary_latitude_longitude_degrees: cell.bounds.map(pair => pair.map(precision)),
        subpaths: rings.map(points => ({
          vertex_count: points.length,
          longest_closed_segment_projected_units: precision(longestClosedSegment(points)),
          projected_xy: points,
        })),
      };
    }),
  },
  resolution_workloads: {
    method: 'Apply the production sampleCellIds helper to fixed geographic windows. Each window runs an 11 by 11 grid even when coordinates repeat. The helper deduplicates IDs per layer. Global fraction is a share of H3 index count, not a coverage or area estimate.',
    bounds_order: ['north', 'south', 'east', 'west'],
    bounds_unit: 'degrees',
    samples_per_window_per_resolution: probesPerWindow,
    resolutions,
    windows: windows.map(({ id, bounds }) => ({
      id, bounds,
      layers: resolutions.map(resolution => {
        const unique = sampleCellIds(bounds, resolution).length;
        const worldwide = getNumCells(resolution);
        assert(unique <= probesPerWindow && unique <= worldwide);
        return {
          resolution, unique_cells: unique, total_h3_cells: worldwide,
          unique_per_probe: precision(unique / probesPerWindow),
          fraction_of_worldwide_cell_count: precision(unique / worldwide),
        };
      }),
    })),
  },
};

const receipt = new URL('measurements.json', import.meta.url);
const output = `${JSON.stringify(evidence, null, 2)}\n`;
const arguments_ = process.argv.slice(2);
if (arguments_.length === 0) {
  process.stdout.write(output);
} else if (arguments_.length === 1 && arguments_[0] === '--write') {
  writeFileSync(receipt, output);
  console.log('Wrote docs/manuscript/evidence/measurements.json');
} else if (arguments_.length === 1 && arguments_[0] === '--check') {
  assert(output === readFileSync(receipt, 'utf8'), 'Manuscript measurements differ from the checked receipt');
  console.log('Manuscript measurements match the checked receipt.');
} else {
  throw new Error('Use measure.mjs with --write, --check, or no option to write to stdout.');
}
