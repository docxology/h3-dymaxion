#!/usr/bin/env node
// Run with the repository's pinned Node.js and installed client dependencies.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { sampleCellIds } from '../../../client/src/utils/h3Cells.ts';

const root = new URL('../../../', import.meta.url);
const client = new URL('client/', root);
const require = createRequire(new URL('package.json', client));
const { cellToChildren, cellToLatLng, getNumCells, getRes0Cells, latLngToCell } = require('h3-js');
const workloadPath = 'docs/manuscript/evidence/measurements.json';
const workload = JSON.parse(readFileSync(new URL(workloadPath, root), 'utf8'));
const { bounds_order: boundsOrder, windows: workloads } = workload.resolution_workloads;
const resolutions = [0, 1, 2, 3, 4];

assert.deepEqual(boundsOrder, ['north', 'south', 'east', 'west']);
assert.deepEqual(workloads.map(window => window.id), ['global', 'san-francisco', 'antimeridian']);

function containsCenter([north, south, east, west], [lat, lng]) {
  if (lat > north || lat < south) return false;
  if (east - west >= 360) return true;
  // These windows and the returned H3 center longitudes use [-180, 180].
  return west <= east ? west <= lng && lng <= east : west <= lng || lng <= east;
}

function midpointSample([north, south, east, west], resolution) {
  // Keep the same 121 index evaluations but move them off the boundaries.
  const indices = new Set();
  const steps = 11;
  const longitudeWidth = east >= west ? east - west : east - west + 360;
  for (let row = 0; row < steps; row++) {
    const lat = south + (row + 0.5) * (north - south) / steps;
    for (let col = 0; col < steps; col++) {
      const lng = west + (col + 0.5) * longitudeWidth / steps;
      indices.add(latLngToCell(lat, lng > 180 ? lng - 360 : lng, resolution));
    }
  }
  return indices;
}

function score(sampled, reference, universe) {
  assert([...sampled].every(id => universe.has(id)), 'A sampled cell is missing from the H3 enumeration');
  const outside = [...sampled].filter(id => !reference.has(id)).sort();
  const matched = sampled.size - outside.length;
  return {
    unique_sampled_cells: sampled.size,
    matched_centers: matched,
    missed_reference_centers: reference.size - matched,
    outside_center_samples: outside.length,
    outside_center_sample_ids: outside,
    precision: sampled.size ? matched / sampled.size : null,
    recall: reference.size ? matched / reference.size : null,
  };
}

const base = getRes0Cells();
const windows = workloads.map(({ id, bounds }) => ({ id, bounds, layers: [] }));
const totals = [];

for (const resolution of resolutions) {
  const universe = new Set();
  const references = windows.map(() => new Set());
  for (const ancestor of base) {
    const descendants = resolution === 0 ? [ancestor] : cellToChildren(ancestor, resolution);
    for (const id of descendants) {
      assert(!universe.has(id), 'H3 traversal returned a duplicate cell');
      universe.add(id);
      const center = cellToLatLng(id);
      for (const [index, window] of windows.entries()) {
        if (containsCenter(window.bounds, center)) references[index].add(id);
      }
    }
  }
  const expected = getNumCells(resolution);
  assert.equal(universe.size, expected, 'The enumeration disagrees with the official H3 index count');
  assert.equal(references[0].size, expected, 'The world reference must contain every cell center');
  totals.push({ resolution, h3_cells: expected });
  for (const [index, window] of windows.entries()) {
    const reference = references[index];
    const sampled = new Set(sampleCellIds(window.bounds, resolution));
    const earlier = workloads[index].layers.find(layer => layer.resolution === resolution);
    if (earlier) assert.equal(sampled.size, earlier.unique_cells, 'Production count differs from the workload experiment');
    window.layers.push({
      resolution,
      center_reference_cells: reference.size,
      center_reference_sha256: createHash('sha256').update([...reference].sort().join('\n')).digest('hex'),
      production: score(sampled, reference, universe),
      midpoint_control: score(midpointSample(window.bounds, resolution), reference, universe),
    });
  }
}

const inputFiles = ['.node-version', 'client/package-lock.json', 'client/src/utils/h3Cells.ts', workloadPath];
const evidence = {
  schema_version: 1,
  node: process.versions.node,
  platform: process.platform,
  architecture: process.arch,
  h3_js: JSON.parse(readFileSync(new URL('node_modules/h3-js/package.json', client), 'utf8')).version,
  input_sha256: Object.fromEntries(inputFiles.map(file => [
    file, createHash('sha256').update(readFileSync(new URL(file, root))).digest('hex'),
  ])),
  method: {
    reference: 'Exhaustive H3 cells, enumerated across base-cell descendants, filtered by the returned geographic center under closed latitude/longitude bounds. The antimeridian window includes either side of the seam; the world includes all longitudes.',
    reference_hash: 'SHA-256 of lexically sorted ASCII reference IDs joined by line feeds, without a trailing line feed.',
    production: 'Deduplicated IDs reported by the existing endpoint-inclusive 11 by 11 coordinate sampler.',
    midpoint_control: 'Experimental equal-budget 11 by 11 grid with midpoint nodes, included to expose probe-placement sensitivity.',
    scope: 'A cell whose center falls outside a window can contain a probe within the window. Center membership and its precision or recall do not measure intersected polygons, area coverage, or runtime.',
    precision: 'matched_centers / unique_sampled_cells; null if there are no sampled IDs.',
    recall: 'matched_centers / center_reference_cells; null if the reference has no center.',
  },
  bounds_order: boundsOrder,
  bounds_unit: 'degrees',
  probe_evaluations_per_window_per_layer: 121,
  resolution_totals: totals,
  windows,
};

const receipt = new URL('coverage.json', import.meta.url);
const output = `${JSON.stringify(evidence, null, 2)}\n`;
const args = process.argv.slice(2);
if (args.length === 0) {
  process.stdout.write(output);
} else if (args.length === 1 && args[0] === '--write') {
  writeFileSync(receipt, output);
  console.log('Wrote docs/manuscript/evidence/coverage.json');
} else if (args.length === 1 && args[0] === '--check') {
  assert(output === readFileSync(receipt, 'utf8'), 'Center coverage differs from the checked receipt');
  console.log('Center coverage matches the checked receipt.');
} else {
  throw new Error('Use coverage.mjs with --write, --check, or no option to write to stdout.');
}
