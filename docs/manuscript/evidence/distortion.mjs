#!/usr/bin/env node
// Run from the repository root with the pinned Node.js and client dependencies.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

const root = new URL('../../../', import.meta.url);
const client = new URL('client/', root);
const utils = new URL('src/utils/', client);
const projectionSource = 'client/src/utils/projections.ts';
const lockfile = 'client/package-lock.json';

// Match Vite's resolution of the helper's extensionless re-export.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.startsWith(utils.href) && /^\.\/[a-zA-Z0-9]+$/.test(specifier)) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
});
const { projectCoordinates } = await import(new URL(projectionSource, root));
hooks.deregister();

const DEGREE = Math.PI / 180;
const STEP_DEGREES = 0.05;
const PAIRED_TOLERANCE = 1e-3;
const ONE_SIDED_TOLERANCE = 1e-2;
const ANALYTIC_TOLERANCE = 1e-5;
const REFERENCE = [0, 0];
const grid = { latitudes: [-80, 80, 5], longitudes: [-177.5, 177.5, 5] };

function axis([start, end, step]) {
  return Array.from({ length: (end - start) / step + 1 }, (_, index) => start + index * step);
}

const latitudes = axis(grid.latitudes);
const longitudes = axis(grid.longitudes);
const siteCount = latitudes.length * longitudes.length;

function tangentBasis([lat, lng]) {
  const phi = lat * DEGREE;
  const lambda = lng * DEGREE;
  const sinPhi = Math.sin(phi);
  const cosPhi = Math.cos(phi);
  const sinLambda = Math.sin(lambda);
  const cosLambda = Math.cos(lambda);
  return {
    site: [cosPhi * cosLambda, cosPhi * sinLambda, sinPhi],
    east: [-sinLambda, cosLambda, 0],
    north: [-sinPhi * cosLambda, -sinPhi * sinLambda, cosPhi],
  };
}

function displacedPoint(site, tangent, radians) {
  // Unit-vector great-circle steps are equal arcs in either tangent direction.
  const [x, y, z] = site.map((component, i) =>
    Math.cos(radians) * component + Math.sin(radians) * tangent[i]);
  return [Math.atan2(z, Math.hypot(x, y)) / DEGREE, Math.atan2(y, x) / DEGREE];
}

function difference(end, start, divisor) {
  return [(end[0] - start[0]) / divisor, (end[1] - start[1]) / divisor];
}

function stencil(basis, step, center, projection) {
  const { site, east, north } = basis;
  const pairs = [east, north].map(tangent => [
    projectCoordinates(displacedPoint(site, tangent, -step), projection),
    projectCoordinates(displacedPoint(site, tangent, step), projection),
  ]);
  if (pairs.some(([before, after]) => !before || !after)) return null;
  return {
    central: pairs.flatMap(([before, after]) => difference(after, before, 2 * step)),
    forward: pairs.flatMap(([, after]) => difference(after, center, step)),
    backward: pairs.flatMap(([before]) => difference(center, before, step)),
  };
}

function relativeMatrixDifference(first, second, reference) {
  return Math.hypot(...first.map((value, index) => value - second[index])) / Math.hypot(...reference);
}

function probe(point, projection) {
  const center = projectCoordinates(point, projection);
  if (!center) return { rejection: 'nonfinite_projection' };
  const basis = tangentBasis(point);
  const step = STEP_DEGREES * DEGREE;
  const coarse = stencil(basis, step, center, projection);
  const fine = stencil(basis, step / 2, center, projection);
  if (!coarse || !fine) return { rejection: 'nonfinite_projection' };

  const [eastX, eastY, northX, northY] = fine.central;
  const area = Math.abs(eastX * northY - northX * eastY);
  const largest = (
    Math.hypot(eastX + northY, eastY - northX) + Math.hypot(eastX - northY, eastY + northX)
  ) / 2;
  // The singular values multiply to the absolute determinant. This avoids
  // subtracting nearly equal values when the smaller singular value is small.
  const anisotropy = largest ** 2 / area;
  if (!(area > 0) || !Number.isFinite(area) || !Number.isFinite(anisotropy)) {
    return { rejection: 'degenerate_jacobian' };
  }

  const pairedError = relativeMatrixDifference(coarse.central, fine.central, fine.central);
  if (pairedError > PAIRED_TOLERANCE) return { rejection: 'paired_step_instability', pairedError };

  const oneSidedError = relativeMatrixDifference(fine.forward, fine.backward, fine.central);
  if (oneSidedError > ONE_SIDED_TOLERANCE) return { rejection: 'one_sided_instability', oneSidedError };

  return { area, anisotropy, pairedError, oneSidedError };
}

function compact(value) {
  return Number(value.toPrecision(9));
}

function quantiles(samples, spreadOnly = false) {
  if (!samples.length) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  function quantile(probability) {
    const position = probability * (sorted.length - 1);
    const low = Math.floor(position);
    return compact(sorted[low] + (sorted[Math.ceil(position)] - sorted[low]) * (position - low));
  }
  const spread = { p05: quantile(0.05), median: quantile(0.5), p95: quantile(0.95) };
  return spreadOnly ? spread : { minimum: quantile(0), ...spread, maximum: quantile(1) };
}

function analyticMercatorArea(latitude) {
  return 1 / Math.cos(latitude * DEGREE) ** 2;
}

function measure(projection) {
  const reference = probe(REFERENCE, projection);
  assert(!reference.rejection, `Area reference rejected for ${projection}`);
  const rejections = {
    nonfinite_projection: 0,
    degenerate_jacobian: 0,
    paired_step_instability: 0,
    one_sided_instability: 0,
  };
  const rejectedSites = [];
  const accepted = [];
  const latitudeBands = latitudes.map(latitude => {
    const band = [];
    for (const longitude of longitudes) {
      const result = probe([latitude, longitude], projection);
      if (result.rejection) {
        rejections[result.rejection]++;
        rejectedSites.push({
          latitude_longitude_degrees: [latitude, longitude],
          reason: result.rejection,
          ...(result.pairedError !== undefined && {
            paired_relative_frobenius_difference: compact(result.pairedError),
          }),
          ...(result.oneSidedError !== undefined && {
            one_sided_relative_frobenius_difference: compact(result.oneSidedError),
          }),
        });
      } else {
        band.push({
          latitude,
          anisotropy: result.anisotropy,
          relativeArea: result.area / reference.area,
        });
      }
    }
    accepted.push(...band);
    return {
      latitude_degrees: latitude,
      accepted_count: band.length,
      rejected_count: longitudes.length - band.length,
      analytic_mercator_relative_area: compact(analyticMercatorArea(latitude)),
      anisotropy: quantiles(band.map(row => row.anisotropy), true),
      relative_area_scale: quantiles(band.map(row => row.relativeArea), true),
    };
  });

  assert.equal(accepted.length + rejectedSites.length, siteCount);
  return {
    accepted,
    reference,
    summary: {
      accepted_count: accepted.length,
      rejected_count: rejectedSites.length,
      rejections,
      rejected_sites: rejectedSites,
      reference_area_projected_units_squared_per_radian_squared: compact(reference.area),
      metrics: {
        anisotropy: quantiles(accepted.map(row => row.anisotropy)),
        relative_area_scale: quantiles(accepted.map(row => row.relativeArea)),
      },
      latitude_bands: latitudeBands,
    },
  };
}

const mercator = measure('mercator');
const dymaxion = measure('dymaxion');

assert.equal(mercator.accepted.length, siteCount, 'All Mercator grid sites should be admitted');
const maximumAnisotropyError = Math.max(...mercator.accepted.map(row => Math.abs(row.anisotropy - 1)));
const maximumAreaError = Math.max(...mercator.accepted.map(
  row => Math.abs(row.relativeArea / analyticMercatorArea(row.latitude) - 1),
));
const mercatorReferenceError = Math.abs(mercator.reference.area / 100 ** 2 - 1);
assert(maximumAnisotropyError <= ANALYTIC_TOLERANCE, 'Spherical Mercator conformality check failed');
assert(maximumAreaError <= ANALYTIC_TOLERANCE, 'Spherical Mercator relative area check failed');
assert(mercatorReferenceError <= ANALYTIC_TOLERANCE, 'Mercator equatorial area scale check failed');

const packages = ['d3-array', 'd3-geo', 'd3-geo-polygon', 'd3-geo-projection'];
const locked = JSON.parse(readFileSync(new URL(lockfile, root), 'utf8')).packages;
const fingerprints = Object.fromEntries(packages.map(name => {
  const path = `node_modules/${name}`;
  const installed = JSON.parse(readFileSync(new URL(`${path}/package.json`, client), 'utf8'));
  assert.equal(installed.version, locked[path].version, `${name} differs from the client lockfile`);
  assert(locked[path].integrity, `No package fingerprint for ${name}`);
  return [name, { version: installed.version, lockfile_integrity: locked[path].integrity }];
}));

const evidence = {
  schema_version: 1,
  node: process.versions.node,
  platform: process.platform,
  architecture: process.arch,
  packages: fingerprints,
  input_sha256: Object.fromEntries([
    lockfile, projectionSource, 'docs/manuscript/evidence/distortion.mjs',
  ].map(file => [file, createHash('sha256').update(readFileSync(new URL(file, root))).digest('hex')])),
  grid_degrees: { ...grid, grid_order: 'inclusive start, inclusive end, step', site_count: siteCount },
  stencil: {
    method: 'Central differences along orthonormal great-circle east and north directions on the unit sphere, using the production forward projection helper.',
    coarse_step_degrees: STEP_DEGREES,
    retained_step_degrees: STEP_DEGREES / 2,
    paired_relative_frobenius_tolerance: PAIRED_TOLERANCE,
    one_sided_relative_frobenius_tolerance: ONE_SIDED_TOLERANCE,
    rejection_order: Object.keys(mercator.summary.rejections),
    limit: 'Finite step agreement screens this stencil for instability. It does not classify every cut or face-edge kink.',
  },
  normalization: {
    latitude_longitude_degrees: REFERENCE,
    anisotropy: 'Largest singular value divided by smallest singular value of the retained Jacobian; dimensionless.',
    relative_area_scale: 'Absolute determinant of the retained Jacobian divided by the same projection’s absolute determinant at the geographic reference point; dimensionless.',
    jacobian_units: 'Projection-plane units per radian of unit-sphere arc.',
    quantiles: 'Linear interpolation at the (n − 1) p position in ascending order, with equal weight per admitted grid sample.',
  },
  mercator_analytic_check: {
    method: 'Spherical Mercator has anisotropy 1 and equator-relative area sec²(latitude). The installed helper has Mercator scale 100, giving equatorial area scale 100² in the stated Jacobian units.',
    sites_checked: mercator.accepted.length,
    maximum_allowed_error: ANALYTIC_TOLERANCE,
    maximum_absolute_anisotropy_error: compact(maximumAnisotropyError),
    maximum_relative_area_scale_error: compact(maximumAreaError),
    reference_absolute_area_scale_relative_error: compact(mercatorReferenceError),
  },
  projections: { mercator: mercator.summary, dymaxion: dymaxion.summary },
};

const receipt = new URL('distortion.json', import.meta.url);
const output = `${JSON.stringify(evidence, null, 2)}\n`;
const args = process.argv.slice(2);
if (args.length === 0) {
  process.stdout.write(output);
} else if (args.length === 1 && args[0] === '--write') {
  writeFileSync(receipt, output);
  console.log('Wrote docs/manuscript/evidence/distortion.json');
} else if (args.length === 1 && args[0] === '--check') {
  assert(output === readFileSync(receipt, 'utf8'), 'Distortion results differ from the checked receipt');
  console.log('Distortion results match the checked receipt.');
} else {
  throw new Error('Use distortion.mjs with --write, --check, or no option to write to stdout.');
}
