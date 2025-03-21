import { geoMercator } from 'd3-geo';
import { geoAirocean } from 'd3-geo-polygon';
import { MapProjection } from '../types';

// Constants for icosahedron geometry
const PHI = (1 + Math.sqrt(5)) / 2; // Golden ratio
const GA = Math.atan(2); // Great circle angle ~63.435°
const SCALE = 100;

// Icosahedron vertices in 3D (normalized)
const ICOSAHEDRON_VERTICES = [
  [0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI],
  [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0],
  [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1]
].map(v => {
  const norm = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  return v.map(x => x / norm);
});

// Icosahedron faces (Fuller's arrangement)
const ICOSAHEDRON_FACES = [
  [0, 8, 4], [0, 5, 9], [2, 7, 3], [1, 8, 6],
  [1, 9, 7], [2, 10, 5], [4, 10, 2], [3, 11, 6],
  [7, 11, 3], [5, 11, 9], [6, 10, 8], [4, 11, 0]
];

function cartesianToSpherical(x: number, y: number, z: number): [number, number] {
  const r = Math.sqrt(x * x + y * y + z * z);
  const lat = Math.asin(z / r) * 180 / Math.PI;
  const lng = Math.atan2(y, x) * 180 / Math.PI;
  return [lat, lng];
}

function sphericalToCartesian(lat: number, lng: number): [number, number, number] {
  const phi = lat * Math.PI / 180;
  const lambda = lng * Math.PI / 180;
  const cosφ = Math.cos(phi);
  return [
    cosφ * Math.cos(lambda),
    cosφ * Math.sin(lambda),
    Math.sin(phi)
  ];
}

function findIcosahedronFace(point: [number, number, number]): number {
  let maxDot = -Infinity;
  let faceIndex = 0;

  ICOSAHEDRON_FACES.forEach((face, idx) => {
    // Calculate face normal
    const v1 = ICOSAHEDRON_VERTICES[face[1]].map((v, i) => 
      v - ICOSAHEDRON_VERTICES[face[0]][i]);
    const v2 = ICOSAHEDRON_VERTICES[face[2]].map((v, i) => 
      v - ICOSAHEDRON_VERTICES[face[0]][i]);
    const normal = [
      v1[1] * v2[2] - v1[2] * v2[1],
      v1[2] * v2[0] - v1[0] * v2[2],
      v1[0] * v2[1] - v1[1] * v2[0]
    ];
    const norm = Math.sqrt(normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]);
    const dot = (point[0] * normal[0] + point[1] * normal[1] + point[2] * normal[2]) / norm;
    
    if (dot > maxDot) {
      maxDot = dot;
      faceIndex = idx;
    }
  });

  return faceIndex;
}

function projectOntoFace(point: [number, number, number], faceIndex: number): [number, number] {
  const face = ICOSAHEDRON_FACES[faceIndex];
  const v0 = ICOSAHEDRON_VERTICES[face[0]];
  const v1 = ICOSAHEDRON_VERTICES[face[1]];
  const v2 = ICOSAHEDRON_VERTICES[face[2]];

  // Convert to face coordinate system
  const basis1 = v1.map((v, i) => v - v0[i]);
  const basis2 = v2.map((v, i) => v - v0[i]);
  const norm1 = Math.sqrt(basis1[0] * basis1[0] + basis1[1] * basis1[1] + basis1[2] * basis1[2]);
  const norm2 = Math.sqrt(basis2[0] * basis2[0] + basis2[1] * basis2[1] + basis2[2] * basis2[2]);
  basis1.forEach((_, i) => basis1[i] /= norm1);
  basis2.forEach((_, i) => basis2[i] /= norm2);

  const relPoint = point.map((p, i) => p - v0[i]);
  const x = relPoint[0] * basis1[0] + relPoint[1] * basis1[1] + relPoint[2] * basis1[2];
  const y = relPoint[0] * basis2[0] + relPoint[1] * basis2[1] + relPoint[2] * basis2[2];

  return [x * SCALE, y * SCALE];
}

// Configure the Dymaxion (Airocean) projection with Fuller's optimal angles
const configureDymaxion = () => {
  return geoAirocean()
    .scale(180)  // Increased scale for better visibility
    .translate([480, 250])
    // Fuller's optimal rotation angles for the Dymaxion projection
    .rotate([-11.25, -51.7, -11])
    // Enable clipping to show the triangular edges
    .clipAngle(90)
    // Precision for the triangular edges
    .precision(0.1);
};

// Configure the Mercator projection
const configureMercator = () => {
  return geoMercator()
    .scale(100)
    .translate([480, 250])
    .precision(0.1);
};

// Cache projections for comparison
const mercatorProjection = configureMercator();
const dymaxionProjection = configureDymaxion();

// Interpolate between projections for smooth transitions
const interpolateProjection = (
  source: MapProjection,
  target: MapProjection,
  t: number
): [number, number, number] => {
  const sourceProj = source === 'dymaxion' ? dymaxionProjection : mercatorProjection;
  const targetProj = target === 'dymaxion' ? dymaxionProjection : mercatorProjection;
  
  return [
    sourceProj.rotate()[0] * (1 - t) + targetProj.rotate()[0] * t,
    sourceProj.rotate()[1] * (1 - t) + targetProj.rotate()[1] * t,
    sourceProj.rotate()[2] * (1 - t) + targetProj.rotate()[2] * t,
  ];
};

export const getProjection = (type: MapProjection) => {
  switch (type) {
    case 'mercator':
      return mercatorProjection;
    case 'robinson':
      // For now, we'll use Mercator instead of Robinson since it's not available in d3-geo v3
      return mercatorProjection;
    case 'dymaxion':
      return dymaxionProjection;
    default:
      return mercatorProjection;
  }
};

export function projectCoordinates([lat, lng]: [number, number], projection: MapProjection, transitionProgress: number = 1): [number, number] {
  switch (projection) {
    case 'dymaxion': {
      const cart = sphericalToCartesian(lat, lng);
      const faceIdx = findIcosahedronFace(cart);
      const [x, y] = projectOntoFace(cart, faceIdx);
      return [x, y];
    }
    case 'robinson': {
      // Robinson projection calculations
      const λ = lng * Math.PI / 180;
      const φ = lat * Math.PI / 180;
      const x = 0.8487 * λ * Math.cos(φ);
      const y = 1.3523 * Math.sin(φ);
      return [x * SCALE, y * SCALE];
    }
    default:
      return [lng, lat];
  }
}

export function unprojectCoordinates([x, y]: [number, number], projection: MapProjection): [number, number] {
  switch (projection) {
    case 'dymaxion': {
      // Find closest face and reverse project
      const point: [number, number, number] = [x / SCALE, y / SCALE, 0];
      let minDist = Infinity;
      let bestFace = 0;
      let bestCoords: [number, number] = [0, 0];

      ICOSAHEDRON_FACES.forEach((face, idx) => {
        const projected = projectOntoFace(point, idx);
        const dist = Math.sqrt(
          Math.pow(projected[0] - x, 2) + 
          Math.pow(projected[1] - y, 2)
        );
        if (dist < minDist) {
          minDist = dist;
          bestFace = idx;
          bestCoords = cartesianToSpherical(
            ICOSAHEDRON_VERTICES[face[0]][0],
            ICOSAHEDRON_VERTICES[face[0]][1],
            ICOSAHEDRON_VERTICES[face[0]][2]
          );
        }
      });

      return bestCoords;
    }
    case 'robinson': {
      // Approximate inverse Robinson projection
      const λ = (x / SCALE) / 0.8487;
      const φ = Math.asin((y / SCALE) / 1.3523);
      return [φ * 180 / Math.PI, λ * 180 / Math.PI];
    }
    default:
      return [y, x];
  }
} 