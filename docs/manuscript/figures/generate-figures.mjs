import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const client = createRequire(new URL('../../../client/package.json', import.meta.url));
const { cellToBoundary } = client('h3-js');
const { geoGraticule10, geoPath } = await import(client.resolve('d3-geo'));
const { geoAirocean } = await import(client.resolve('d3-geo-polygon'));
function readReceipt(name) {
  return JSON.parse(readFileSync(new URL(`../evidence/${name}.json`, import.meta.url), 'utf8'));
}

const receipt = readReceipt('measurements');
const projection = geoAirocean().precision(0.2);
const path = geoPath(projection);
const sphere = { type: 'Sphere' };
const seam = receipt.seam_paths.fixtures.find(item => item.id === 'split-res0');
const polygon = { type: 'Polygon', coordinates: [cellToBoundary(seam.h3, true).reverse()] };
const outline = path(sphere);
const netBounds = path.bounds(sphere);
const graticule = path(geoGraticule10());
const netFragments = path(polygon).match(/M[^M]+/g);
const colors = {
  ink: '#172639', teal: '#155c56', slate: '#485260', grid: '#abbab8',
  pale: '#e6f3ef', paper: '#f8f4ea', white: '#ffffff', cut: '#8c2231', cutPaper: '#f9ebec',
};

function escape(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function text(x, y, value, { size = 24, fill = colors.ink, weight = 500, anchor = 'start', mono = false } = {}) {
  const font = mono ? 'DejaVu Sans Mono, monospace' : 'DejaVu Sans, sans-serif';
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${escape(value)}</text>`;
}

function rect(x, y, width, height, fill, stroke = 'none') {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" stroke="${stroke}"/>`;
}

function line(x1, y1, x2, y2, { stroke = colors.grid, width = 1, dash = '' } = {}) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
}

function shape(d, fill, stroke, width = 1) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`;
}

function dot(x, y, r, fill, stroke = 'none') {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
}

function svg(width, height, title, description, content) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description">`,
    `<title id="title">${escape(title)}</title>`,
    `<desc id="description">${escape(description)}</desc>`,
    rect(0, 0, width, height, colors.white), ...content, '</svg>', '',
  ].join('\n');
}

function fit(bounds, x, y, width, height) {
  const [[left, top], [right, bottom]] = bounds;
  const scale = Math.min(width / (right - left), height / (bottom - top));
  const offsetX = x + (width - (right - left) * scale) / 2 - left * scale;
  const offsetY = y + (height - (bottom - top) * scale) / 2 - top * scale;
  return { scale, offsetX, offsetY, wrap: content => `<g transform="translate(${offsetX} ${offsetY}) scale(${scale})">${content.join('')}</g>` };
}

function world(x, y, width, height, traces = true) {
  return fit(netBounds, x, y, width, height).wrap([
    shape(outline, colors.paper, colors.slate, 1.3),
    shape(graticule, 'none', colors.grid, .8),
    ...(traces ? netFragments.map((fragment, index) => shape(fragment, index ? colors.cut : colors.teal, colors.white, 1.7)) : []),
  ]);
}

function heading(title, subtitle) {
  return [text(38, 71, title, { size: 43, weight: 750 }), text(40, 112, subtitle, { size: 24, fill: colors.slate })];
}

function pathPoints(d) {
  return [...d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
}

function checkPaths() {
  if (netFragments.length !== 2 || JSON.stringify(netFragments.map(pathPoints)) !==
      JSON.stringify(seam.subpaths.map(part => part.projected_xy))) {
    throw new Error('Projected H3 polygons differ from the checked measurement receipt');
  }
}

function geographic(x, y, width, height) {
  const point = ([latitude, longitude]) => [x + (longitude + 70) * width / 50, y + (70 - latitude) * height / 40];
  const boundary = cellToBoundary(seam.h3).map(point);
  const content = [rect(x, y, width, height, colors.paper, colors.grid)];
  for (const latitude of [40, 50, 60]) {
    const [, at] = point([latitude, -70]);
    content.push(line(x, at, x + width, at), text(x + 8, at - 5, `${latitude}° N`, { size: 18, fill: colors.slate }));
  }
  for (const longitude of [-60, -40]) {
    const [at] = point([70, longitude]);
    content.push(line(at, y, at, y + height), text(at + 6, y + height - 8, `${-longitude}° W`, { size: 18, fill: colors.slate }));
  }
  content.push(shape(`M${boundary.map(pair => pair.join(',')).join('L')}Z`, colors.pale, colors.teal, 3));
  boundary.forEach(([px, py]) => content.push(dot(px, py, 3.8, colors.teal)));
  return content;
}

function overview() {
  const title = 'One H3 cell, two map routes';
  const subtitle = `Checked H3 cell ${seam.h3} · resolution ${seam.resolution}`;
  const description = `One H3 cell in the North Atlantic is shown twice. The left diagram plots the exact geographic boundary vertices on a longitude and latitude grid. ` +
    `Leaflet receives latitude then longitude. The right diagram uses the client’s D3 AirOcean projection and shows two clipped pieces of the same cell on the net. ` +
    `Screen positions are normalized per panel and there is no basemap.`;
  return svg(1200, 460, title, description, [
    rect(0, 0, 1200, 116, colors.ink),
    text(38, 62, title, { size: 48, weight: 750, fill: colors.white }),
    text(40, 99, subtitle, { size: 22, fill: colors.pale, mono: true }),
    line(586, 139, 586, 408),
    text(40, 157, 'Leaflet input · geographic degrees', { size: 23, weight: 750, fill: colors.teal }),
    text(40, 185, '[latitude, longitude]', { size: 20, mono: true }),
    ...geographic(40, 201, 520, 191),
    text(615, 157, 'Dymaxion output · projected SVG', { size: 23, weight: 750, fill: colors.teal }),
    text(615, 185, 'D3 takes [longitude, latitude] and emits [x, y].', { size: 20 }),
    world(625, 201, 535, 190),
    line(40, 412, 1160, 412),
    text(40, 443, 'Exact H3 vertices and D3 paths. Display scales differ. No basemap.', { size: 20, fill: colors.slate }),
  ]);
}

function contract() {
  const title = 'Track order and units through both routes';
  const [latitude, longitude] = cellToBoundary(seam.h3)[0];
  const [px, py] = projection([longitude, latitude]);
  const geographicPoint = `[${latitude.toFixed(5)}°, ${longitude.toFixed(5)}°]`;
  const d3Source = `[${longitude.toFixed(5)}°, ${latitude.toFixed(5)}°]`;
  const planar = `[${px.toFixed(3)}, ${py.toFixed(3)}]`;
  return svg(1200, 650, title,
    `One checked vertex of ${seam.h3} illustrates the coordinate contracts. H3 and Leaflet use ${geographicPoint} in latitude and longitude order. ` +
    `D3 takes ${d3Source} in longitude and latitude order. Direct AirOcean projection maps the vertex to ${planar} in projected units. ` +
    `D3 path streaming clips complete spherical rings. This one point is shown before streaming clipping.`, [
      ...heading(title, `Working vertex from H3 ${seam.h3}. Labels show rounded values.`),
      rect(40, 148, 1120, 124, colors.ink),
      text(64, 191, 'H3 BOUNDARY VERTEX', { size: 22, fill: colors.pale, weight: 750 }),
      text(64, 240, geographicPoint, { size: 36, mono: true, fill: colors.white, weight: 750 }),
      text(626, 235, '[latitude, longitude] in degrees', { size: 24, fill: colors.pale }),
      line(600, 272, 600, 300, { stroke: colors.teal, width: 3 }),
      line(310, 300, 890, 300, { stroke: colors.teal, width: 3 }),
      line(310, 300, 310, 324, { stroke: colors.teal, width: 3 }),
      line(890, 300, 890, 324, { stroke: colors.teal, width: 3 }),
      rect(40, 325, 540, 243, colors.paper, colors.grid),
      rect(620, 325, 540, 243, colors.pale, colors.grid),
      text(65, 374, 'LEAFLET · KEEP GEOGRAPHIC ORDER', { size: 23, weight: 750, fill: colors.teal }),
      text(65, 422, geographicPoint, { size: 30, mono: true, weight: 750 }),
      text(65, 478, 'Give the map a geographic polygon.', { size: 23 }),
      text(65, 518, 'Choose the nearby wrapped world copy.', { size: 22, fill: colors.slate }),
      text(645, 374, 'D3 · SUPPLY GEOJSON ORDER', { size: 23, weight: 750, fill: colors.teal }),
      text(645, 422, d3Source, { size: 30, mono: true, weight: 750 }),
      text(645, 470, 'AirOcean vertex projection gives', { size: 22 }),
      text(645, 530, planar, { size: 30, mono: true, weight: 750 }),
      text(992, 529, '[x, y]', { size: 23, fill: colors.slate }),
      text(40, 610, 'The D3 path stream clips and resamples the complete spherical ring.', { size: 22, fill: colors.slate }),
    ]);
}

function seamPaths() {
  const title = 'AirOcean splits one cell at a net cut';
  const name = `H3 ${seam.h3} · ${seam.subpaths.length} emitted subpaths`;
  const positions = netFragments.map(pathPoints).map(points => {
    const xs = points.map(point => point[0]);
    const ys = points.map(point => point[1]);
    return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
  });
  const visible = fit(netBounds, 64, 144, 1070, 380);
  const centers = positions.map(([[x0, y0], [x1, y1]]) => [visible.offsetX + (x0 + x1) / 2 * visible.scale, visible.offsetY + (y0 + y1) / 2 * visible.scale]);
  const status = receipt.seam_paths.resolution_zero.cells_by_subpath_count;
  const [first, second] = seam.subpaths;
  return svg(1200, 890, title,
    `The client’s D3 AirOcean projection clips ${seam.h3} into two SVG subpaths, shown on the net and as equally scaled enlargements. ` +
    `Fragment A has ${first.vertex_count} emitted vertices and fragment B has ${second.vertex_count}, including coincident vertices at clipping. ` +
    `The longest closed segments are ${first.longest_closed_segment_projected_units} and ${second.longest_closed_segment_projected_units} projected units. ` +
    'The figure uses real H3 boundary and D3 path data without map tiles.', [
      ...heading(title, name),
      rect(40, 137, 1120, 394, colors.white, colors.grid),
      world(64, 144, 1070, 380),
      text(56, 170, 'AirOcean net', { size: 21, fill: colors.slate }),
      text(56, 199, '10° graticule', { size: 20, fill: colors.slate }),
      ...centers.flatMap(([x, y], i) => [
        line(x, y, x + (i ? 48 : -48), y - 32, { stroke: i ? colors.cut : colors.teal, width: 2 }),
        dot(x + (i ? 54 : -54), y - 36, 16, i ? colors.cut : colors.teal, colors.white),
        text(x + (i ? 54 : -54), y - 30, i ? 'B' : 'A', { size: 18, fill: colors.white, weight: 750, anchor: 'middle' }),
      ]),
      ...netFragments.flatMap((fragment, i) => {
        const x = i ? 620 : 40;
        const stroke = i ? colors.cut : colors.teal;
        const [[left, top], [right, bottom]] = positions[i];
        const center = [(left + right) / 2, (top + bottom) / 2];
        const box = [[center[0] - 45, center[1] - 40], [center[0] + 45, center[1] + 40]];
        const part = seam.subpaths[i];
        return [rect(x, 554, 540, 240, colors.paper, colors.grid),
          text(x + 22, 597, `Fragment ${i ? 'B' : 'A'}`, { size: 28, fill: stroke, weight: 750 }),
          text(x + 22, 645, `${part.vertex_count} emitted vertices`, { size: 22 }),
          text(x + 22, 683, 'Longest closed segment', { size: 20, fill: colors.slate }),
          text(x + 22, 720, `${part.longest_closed_segment_projected_units.toFixed(2)} projected units`, { size: 20, mono: true }),
          fit(box, x + 348, 612, 171, 150).wrap([shape(fragment, i ? colors.cutPaper : colors.pale, stroke, 3)]),
        ];
      }),
      text(40, 830, 'Both enlargements use the same scale. Reported units precede figure scaling.', { size: 20, fill: colors.slate }),
      text(40, 862, `At resolution 0, ${status['1']} cells produced one piece, ${status['2']} produced two, ${status['3']} produced three, and ${status['4']} produced four.`, { size: 20, fill: colors.slate }),
    ]);
}

function workloads() {
  const title = 'Sampling stays bounded as H3 grows';
  const panels = receipt.resolution_workloads.windows;
  const names = ['World', 'San Francisco window', 'Antimeridian window'];
  const descriptions = ['Global extent with wrapped edges', '37.5–38° N · 122.8–122° W', '10° S–10° N · 170° E to 170° W'];
  const full = panels[0].layers;
  const high = full.at(-1);
  const cap = receipt.resolution_workloads.samples_per_window_per_resolution;
  const plotY = value => 499 - value * 1.88;
  return svg(1200, 730, title,
    `Three measured windows each use at most ${cap} probe positions per resolution. Unique H3 IDs after de-duplication are shown at selected resolutions. ` +
    panels.map((panel, n) => `${names[n]}: ${panel.layers.map(layer => `r${layer.resolution}=${layer.unique_cells}`).join(', ')}.`).join(' ') +
    ` Worldwide grid counts rise from ${full[0].total_h3_cells} at resolution 0 to ${high.total_h3_cells} at resolution ${high.resolution}.`, [
      ...heading(title, `${cap} probe positions per resolution · counts after removing duplicate H3 IDs`),
      text(40, 162, 'UNIQUE SAMPLED IDS', { size: 21, fill: colors.teal, weight: 750 }),
      ...panels.flatMap((panel, n) => {
        const x = 40 + n * 378;
        const left = x + 42;
        const plotX = value => left + value * 19.25;
        const points = panel.layers.map(layer => [plotX(layer.resolution), plotY(layer.unique_cells)]);
        const firstFull = panel.layers.find(layer => layer.unique_cells === cap);
        const summary = firstFull ? `First tested with ${cap} IDs: r${firstFull.resolution}` : `Maximum: ${Math.max(...panel.layers.map(layer => layer.unique_cells))} unique IDs`;
        return [
          text(x, 206, names[n], { size: 25, weight: 750 }),
          text(x, 235, descriptions[n], { size: 19, fill: colors.slate }),
          ...[0, 30, 60, 90, 120].flatMap(value => [
            line(left, plotY(value), plotX(15), plotY(value), { dash: value ? '3 3' : '' }),
            text(left - 7, plotY(value) + 5, value, { size: 17, fill: colors.slate, anchor: 'end' }),
          ]),
          ...[0, 5, 10, 15].map(value => text(plotX(value), 531, value, { size: 18, fill: colors.slate, anchor: 'middle' })),
          shape(`M${points.map(pair => pair.join(',')).join('L')}`, 'none', colors.teal, 2.2),
          ...points.map(([px, py]) => dot(px, py, 4.4, colors.teal, colors.white)),
          text(x, 573, summary, { size: 20, weight: 750, fill: colors.teal }),
        ];
      }),
      text(600, 608, 'H3 resolution · dots mark measured levels', { size: 21, anchor: 'middle', fill: colors.slate }),
      rect(40, 632, 1120, 68, colors.pale),
      text(55, 661, 'WORLDWIDE H3 CELL COUNT', { size: 20, weight: 750, fill: colors.teal }),
      text(55, 686, `${full[0].total_h3_cells.toLocaleString('en-US')} at r0 → ${high.total_h3_cells.toLocaleString('en-US')} at r${high.resolution}. These are grid totals.`, { size: 20 }),
    ]);
}

const superscriptDigits = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
function exponent(n) {
  return (n < 0 ? '⁻' : '') + [...String(Math.abs(n))].map(digit => superscriptDigits[Number(digit)]).join('');
}

function scientific(value) {
  const [mantissa, power] = value.toExponential(2).split('e');
  return `${mantissa} × 10${exponent(Number(power))}°`;
}

function roundTrip() {
  const title = 'How close is the round trip?';
  const data = receipt.coordinate_round_trip;
  const routes = [['dymaxion', 'AirOcean'], ['mercator', 'Mercator']];
  const limit = Math.round(Math.log10(data.central_angle_threshold_degrees));
  const plotX = power => 405 + (power + 15) * (1108 - 405) / (limit + 15);
  const samples = routes.map(([id]) => data[id].grid);
  const maxima = samples.map(sample => sample.maximum_absolute_residual.central_angle_degrees);
  const names = { 'san-francisco': 'San Francisco', quito: 'Quito', tokyo: 'Tokyo', reykjavik: 'Reykjavík', 'cape-town': 'Cape Town', sydney: 'Sydney' };
  const tableColumns = [[40, 223, 394], [620, 792, 973]];
  return svg(1200, 780, title,
    `Numerical round-trip check on ${samples[0].count} geographic points for each route. The largest wrap-aware spherical angle residual was ` +
    `${scientific(maxima[0])} in AirOcean and ${scientific(maxima[1])} in Mercator. Neither route recorded a null forward or inverse result or exceeded ` +
    `the check threshold of 10${exponent(limit)} degrees. Six named points are listed separately.`, [
      ...heading(title, 'Project [latitude, longitude] and invert. Measure the spherical angle to the input.'),
      text(40, 159, 'MAXIMUM GRID RESIDUAL', { size: 21, weight: 750, fill: colors.teal }),
      text(1108, 178, 'Check threshold', { size: 21, fill: colors.cut, anchor: 'end', weight: 750 }),
      ...[-15, -13, -11, -9, limit].flatMap(power => [
        line(plotX(power), 193, plotX(power), 355, { stroke: power === limit ? colors.cut : colors.grid, dash: '4 4', width: power === limit ? 2 : 1 }),
        text(plotX(power), 391, `10${exponent(power)}°`, { size: 20, fill: colors.slate, anchor: 'middle' }),
      ]),
      ...routes.flatMap(([, name], i) => {
        const y = 242 + i * 84;
        const marker = plotX(Math.log10(maxima[i]));
        return [
          text(40, y + 8, name, { size: 27, weight: 750 }),
          text(212, y + 6, scientific(maxima[i]), { size: 21, mono: true }),
          line(plotX(-15), y, plotX(limit), y), dot(marker, y, 8, colors.teal, colors.white),
        ];
      }),
      text(756, 432, 'Angular error in degrees · logarithmic scale', { size: 21, fill: colors.slate, anchor: 'middle' }),
      rect(40, 455, 1120, 56, colors.pale),
      text(57, 490, `${samples[0].count.toLocaleString('en-US')} grid points per route · both below threshold · zero missing points`, { size: 22, weight: 750 }),
      text(40, 553, 'SIX NAMED POINTS · ANGULAR ERROR IN DEGREES', { size: 21, weight: 750, fill: colors.teal }),
      ...tableColumns.flatMap(([, air, merc]) => [
        text(air, 589, 'AirOcean', { size: 20, weight: 750 }),
        text(merc, 589, 'Mercator', { size: 20, weight: 750 }),
      ]),
      ...data.dymaxion.named_locations.flatMap((point, index) => {
        const [left, air, merc] = tableColumns[index < 3 ? 0 : 1];
        const y = 625 + index % 3 * 38;
        const mercator = data.mercator.named_locations.find(item => item.id === point.id);
        return [
          text(left, y, names[point.id], { size: 21 }),
          text(air, y, scientific(point.round_trip_error_degrees), { size: 19, mono: true }),
          text(merc, y, scientific(mercator.round_trip_error_degrees), { size: 19, mono: true }),
          line(left, y + 9, left + 540, y + 9),
        ];
      }),
      text(40, 756, 'The check measures coordinate consistency. Map area and distance use different tests.', { size: 20, fill: colors.slate }),
    ]);
}

function formatCount(value) {
  return value.toLocaleString('en-US');
}

function percent(value) {
  if (value === null) return 'n/a';
  const digits = value > 0 && value < 0.001 ? 2 : 1;
  return `${(value * 100).toFixed(digits).replace(/\.0$/, '')}%`;
}

function centerMembership() {
  const title = 'Which cell centers does the sampler find?';
  const study = readReceipt('coverage');
  const windows = { global: 'World', 'san-francisco': 'San Francisco', antimeridian: 'Antimeridian' };
  const columns = study.resolution_totals.map((total, index) => ({ ...total, x: 342 + 185 * index }));
  const rowLabels = ['Exact center count', 'Matched centers', 'Missed centers', 'Sampled, center outside', 'Recall / precision'];
  const controlExamples = ['global', 'antimeridian'].map(id => {
    const { production, midpoint_control: midpoint } = study.windows.find(window => window.id === id).layers.at(-1);
    return `${windows[id]} ${production.matched_centers} → ${midpoint.matched_centers}`;
  });
  const dataDescription = study.windows.map(window => `${windows[window.id]}: ${window.layers.map(layer => {
    const { matched_centers: matched, missed_reference_centers: missed, outside_center_samples: outside } = layer.production;
    return `r${layer.resolution} ${matched} matched of ${layer.center_reference_cells}, ${missed} missed, ${outside} sampled IDs centered outside`;
  }).join('; ')}.`).join(' ');
  return svg(1200, 851, title,
    `Production sampling compared with all H3 cell centers inside each closed geographic window. ${dataDescription} ` +
    `Recall divides matches by the exact center count. Precision divides matches by sampled IDs. ` +
    `At r${columns.at(-1).resolution}, an equal-budget midpoint grid changes center matches: ${controlExamples.join('; ')}.`, [
      ...heading(title, `${study.probe_evaluations_per_window_per_layer} production probes per window and resolution · closed geographic bounds`),
      text(40, 163, 'ENDPOINT GRID', { size: 20, weight: 750, fill: colors.teal }),
      ...columns.map(({ resolution, x }) => text(x, 163, `r${resolution}`, { size: 24, weight: 750, anchor: 'middle' })),
      ...study.windows.flatMap((window, index) => {
        const y = 182 + 177 * index;
        return [
          rect(40, y, 1120, 170, index % 2 ? colors.white : colors.paper),
          line(40, y, 1160, y, { stroke: colors.grid }),
          text(52, y + 28, windows[window.id], { size: 25, weight: 750, fill: colors.teal }),
          ...rowLabels.map((label, row) => text(52, y + 55 + 23 * row, label, { size: 18, fill: colors.slate })),
          ...columns.flatMap(({ resolution, x }) => {
            const layer = window.layers.find(candidate => candidate.resolution === resolution);
            const score = layer.production;
            const values = [layer.center_reference_cells, score.matched_centers, score.missed_reference_centers, score.outside_center_samples];
            return [
              ...values.map((value, row) => text(x, y + 55 + 23 * row, formatCount(value), {
                size: 21, mono: true, anchor: 'middle', weight: row === 1 ? 750 : 500,
                fill: row === 1 ? colors.teal : (row === 3 && value > 0 ? colors.cut : colors.ink),
              })),
              text(x, y + 147, `${percent(score.recall)} / ${percent(score.precision)}`, { size: 18, mono: true, anchor: 'middle' }),
              line(x - 64, y + 161, x + 64, y + 161),
              ...(score.recall === null ? [] : [line(x - 64, y + 161, x - 64 + 128 * score.recall, y + 161, { stroke: colors.teal, width: 3 })]),
            ];
          }),
        ];
      }),
      text(40, 735, 'Recall = matched ÷ exact. Precision = matched ÷ sampled. Each bar shows recall on a 0–100% scale.', { size: 20, fill: colors.slate }),
      text(40, 762, 'n/a means the reference window has no centers. A probe can still hit a cell centered outside the window.', { size: 20, fill: colors.slate }),
      rect(40, 785, 1120, 49, colors.pale),
      text(54, 817, `Same ${study.probe_evaluations_per_window_per_layer} probes at r${columns.at(-1).resolution} · midpoint grid shifts matches: ${controlExamples.join(' · ')}`, { size: 20, weight: 750, fill: colors.teal }),
    ]);
}

function pathThrough(points, close = false) {
  const coordinates = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`);
  return `M${coordinates.join('L')}${close ? 'Z' : ''}`;
}

function distortionPanel({ left, title, subtitle, mercator, airocean, metric, theoretical, ticks, transform }) {
  const top = 266;
  const bottom = 545;
  const start = left + 63;
  const end = left + 530;
  const x = degrees => start + (degrees + 80) / 160 * (end - start);
  const min = transform(ticks[0]);
  const max = transform(ticks.at(-1));
  const y = value => bottom - (transform(value) - min) / (max - min) * (bottom - top);
  const points = (bands, interval) => bands.map(band => [x(band.latitude_degrees), y(band[metric][interval])]);
  const model = mercator.map(band => [x(band.latitude_degrees), y(theoretical(band))]);
  const airEnvelope = [...points(airocean, 'p95'), ...points(airocean, 'p05').reverse()];
  return [
    text(left, 204, title, { size: 23, weight: 750, fill: colors.teal }),
    text(left, 231, subtitle, { size: 20, fill: colors.slate }),
    ...ticks.map(value => text(start - 12, y(value) + 6, value, { size: 18, fill: colors.slate, anchor: 'end' })),
    ...ticks.map(value => line(start, y(value), end, y(value), { dash: value === 1 ? '' : '3 4' })),
    ...[-80, -40, 0, 40, 80].flatMap(degrees => [
      line(x(degrees), top, x(degrees), bottom, { dash: degrees === 0 ? '' : '3 4' }),
      text(x(degrees), 575, `${degrees < 0 ? '−' : ''}${Math.abs(degrees)}°`, { size: 18, fill: colors.slate, anchor: 'middle' }),
    ]),
    shape(pathThrough(airEnvelope, true), colors.pale, 'none'),
    `<path d="${pathThrough(model)}" fill="none" stroke="${colors.slate}" stroke-width="2.5" stroke-dasharray="7 5"/>`,
    shape(pathThrough(points(airocean, 'median')), 'none', colors.teal, 3),
    ...points(mercator, 'median').map(([px, py]) => dot(px, py, 3.2, colors.white, colors.ink)),
  ];
}

function localDistortion() {
  const title = 'Local area and shape change across latitude';
  const study = readReceipt('distortion');
  const { mercator, dymaxion } = study.projections;
  const projectionData = [mercator, dymaxion];
  const allBands = projectionData.flatMap(datum => datum.latitude_bands);
  if (allBands.some(band => band.accepted_count === 0)) {
    throw new Error('The distortion figure requires admitted sites in each measured latitude band');
  }
  const areaValues = allBands.flatMap(band => [band.relative_area_scale.p05, band.relative_area_scale.p95, band.analytic_mercator_relative_area]);
  const bottomPower = Math.floor(Math.log2(Math.min(...areaValues)));
  const topPower = Math.ceil(Math.log2(Math.max(...areaValues)));
  const areaTicks = Array.from({ length: topPower - bottomPower + 1 }, (_, index) => 2 ** (bottomPower + index));
  const highAnisotropy = Math.max(1.25, ...allBands.map(band => band.anisotropy.p95));
  const anisotropyStep = Math.ceil((highAnisotropy - 1) * 4) / 20;
  const shapeTicks = Array.from({ length: 6 }, (_, index) => Number((1 + index * anisotropyStep).toFixed(2)));
  const projections = { mercator: mercator.latitude_bands, airocean: dymaxion.latitude_bands };
  const observedCounts = projectionData.map(datum => `${formatCount(datum.accepted_count)} of ${formatCount(datum.accepted_count + datum.rejected_count)} admitted`);
  const airArea = dymaxion.metrics.relative_area_scale;
  const observedArea = [airArea.minimum, airArea.median, airArea.maximum].map(value => value.toFixed(3)).join(' / ');
  const edgeLatitude = mercator.latitude_bands.at(-1);
  const edgeArea = edgeLatitude.analytic_mercator_relative_area.toFixed(2);
  const airReject = dymaxion.rejections;
  const cutSummary = `Excluded: ${airReject.paired_step_instability} paired-step, ${airReject.one_sided_instability} one-sided.`;
  return svg(1200, 735, title,
    `Numerical Jacobians for Mercator and AirOcean on a common geographic point grid. Area is relative to the same projection’s admitted determinant at 0 degrees north and east. ` +
    `Shape anisotropy is the larger over the smaller singular value, with one indicating local conformality. ` +
    `The dashed Mercator models are secant squared of latitude for area and one for shape. Open dots show observed Mercator medians. ` +
    `AirOcean’s envelope spans its fifth through ninety-fifth percentiles over accepted longitudes, with a line for the median. ` +
    `Mercator ${observedCounts[0]}; AirOcean ${observedCounts[1]}. ${cutSummary} AirOcean area minimum, median, and maximum: ${observedArea}.`, [
      ...heading(title, 'Spherical east–north Jacobian · comparisons over admitted sites at each latitude'),
      line(42, 152, 74, 152, { stroke: colors.slate, dash: '6 4', width: 2.5 }),
      text(88, 159, 'Mercator model', { size: 20 }),
      dot(308, 152, 4, colors.white, colors.ink),
      text(325, 159, 'Mercator measured', { size: 20 }),
      rect(563, 140, 36, 24, colors.pale),
      line(563, 152, 599, 152, { stroke: colors.teal, width: 3 }),
      text(611, 159, 'AirOcean median and 5th–95th percentiles', { size: 20 }),
      ...distortionPanel({
        left: 40, title: 'RELATIVE AREA · LOG SCALE', subtitle: 'Normalized at 0°N, 0°E · Mercator model sec²(latitude)',
        ...projections, metric: 'relative_area_scale', theoretical: band => band.analytic_mercator_relative_area,
        ticks: areaTicks, transform: Math.log2,
      }),
      text(337, 305, `Mercator model at ±${edgeLatitude.latitude_degrees}°: ${edgeArea}×`, { size: 19, fill: colors.slate, anchor: 'middle' }),
      ...distortionPanel({
        left: 620, title: 'SHAPE ANISOTROPY', subtitle: 'Larger ÷ smaller singular value · 1 is conformal',
        ...projections, metric: 'anisotropy', theoretical: () => 1,
        ticks: shapeTicks, transform: value => value,
      }),
      text(600, 610, 'Latitude in degrees', { size: 20, fill: colors.slate, anchor: 'middle' }),
      rect(40, 632, 1120, 74, colors.paper),
      text(56, 662, `Mercator · ${observedCounts[0]}`, { size: 21, weight: 750 }),
      text(582, 662, `AirOcean · ${observedCounts[1]}`, { size: 21, weight: 750 }),
      text(56, 692, `AirOcean area min / median / max: ${observedArea}`, { size: 18, fill: colors.slate }),
      text(582, 692, cutSummary, { size: 19, fill: colors.cut }),
    ]);
}

checkPaths();
const figures = {
  'map-routes': overview(),
  'coordinate-contract': contract(),
  'seam-paths': seamPaths(),
  'sampling-workloads': workloads(),
  'round-trip-errors': roundTrip(),
  'center-membership': centerMembership(),
  'local-distortion': localDistortion(),
};
const check = process.argv.includes('--check');
const writeRasterManifest = process.argv.includes('--write-raster-manifest');
if (process.argv.slice(2).some(argument => !['--check', '--write-raster-manifest'].includes(argument))
    || (check && writeRasterManifest)) {
  throw new Error('Use generate-figures.mjs with --check, --write-raster-manifest, or no option.');
}

function sha256(contents) {
  return createHash('sha256').update(contents).digest('hex');
}

const registry = JSON.parse(readFileSync(new URL('figure_registry.json', import.meta.url), 'utf8'));
const registered = new Map(Object.values(registry).map(entry => [entry.filename.replace(/\.png$/, ''), entry.filename]));
const rasterSettings = { rasterizer: 'librsvg 2.60.0', zoom: 2, fonts: 'DejaVu' };

function checkFiguresAgainstRegistry() {
  for (const name of Object.keys(figures)) {
    if (!registered.has(name)) throw new Error(`${name} is missing from figure_registry.json`);
  }
  for (const name of registered.keys()) {
    if (!Object.hasOwn(figures, name)) throw new Error(`${name} is registered but not generated`);
  }
}

function checkRasters() {
  const manifest = JSON.parse(readFileSync(new URL('raster_manifest.json', import.meta.url), 'utf8'));
  if (manifest.schema_version !== 1) throw new Error('Unsupported raster manifest schema');
  for (const [key, value] of Object.entries(rasterSettings)) {
    if (manifest[key] !== value) throw new Error(`Raster manifest ${key} differs from the documented ${value}`);
  }
  for (const [name, contents] of Object.entries(figures)) {
    const entry = manifest.figures?.[name];
    if (!entry) throw new Error(`${name} is missing from the raster manifest`);
    if (entry.svg_sha256 !== sha256(contents)) {
      throw new Error(`${name}.svg changed after rasterization; rasterize it and run --write-raster-manifest`);
    }
    const pngName = registered.get(name);
    const pngPath = new URL(pngName, import.meta.url);
    if (!existsSync(pngPath)) throw new Error(`${pngName} is missing; rasterize ${name}.svg`);
    const png = readFileSync(pngPath);
    if (entry.png_bytes !== png.length || entry.png_sha256 !== sha256(png)) {
      throw new Error(`${pngName} differs from the raster manifest; rasterize ${name}.svg and run --write-raster-manifest`);
    }
  }
  if (Object.keys(manifest.figures ?? {}).length !== Object.keys(figures).length) {
    throw new Error('The raster manifest lists figures that are not generated');
  }
}

function writeRasterManifestFile() {
  const entries = {};
  for (const [name, contents] of Object.entries(figures)) {
    const svgPath = new URL(`${name}.svg`, import.meta.url);
    if (readFileSync(svgPath, 'utf8') !== contents) {
      throw new Error(`${name}.svg on disk differs from the generated sources; run generate-figures.mjs first`);
    }
    const pngName = registered.get(name);
    const pngPath = new URL(pngName, import.meta.url);
    if (!existsSync(pngPath)) throw new Error(`${pngName} is missing; rasterize ${name}.svg first`);
    const png = readFileSync(pngPath);
    entries[name] = { svg_sha256: sha256(contents), png_sha256: sha256(png), png_bytes: png.length };
  }
  const manifest = { schema_version: 1, ...rasterSettings, figures: entries };
  writeFileSync(new URL('raster_manifest.json', import.meta.url), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log('Wrote docs/manuscript/figures/raster_manifest.json');
}

checkFiguresAgainstRegistry();
for (const [name, contents] of Object.entries(figures)) {
  const destination = fileURLToPath(new URL(`${name}.svg`, import.meta.url));
  if (check) {
    if (readFileSync(destination, 'utf8') !== contents) throw new Error(`${name}.svg differs from the checked sources`);
  } else if (!writeRasterManifest) {
    writeFileSync(destination, contents);
  }
}
if (check) {
  checkRasters();
  console.log('Figure SVGs and raster manifest match the generated sources.');
} else if (writeRasterManifest) {
  writeRasterManifestFile();
} else {
  console.log('Wrote figure SVGs. Rasterize changed figures with rsvg-convert, then run --write-raster-manifest.');
}
