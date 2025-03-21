import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, useMap, Polygon, LayerGroup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useH3 } from '../hooks/useH3';
import { H3Cell, MapProjection, MapState } from '../types';
import { styled } from '@mui/material/styles';
import { projectCoordinates, unprojectCoordinates } from '../utils/projections';
import * as h3 from 'h3-js';

const MapWrapper = styled('div')({
  width: '100%',
  height: '100vh',
  position: 'relative',
  transition: 'all 0.5s ease-in-out',
});

const StyledPolygon = styled(Polygon)({
  transition: 'all 0.3s ease-in-out',
});

interface MapProps {
  initialState: MapState;
  onStateChange?: (state: MapState) => void;
}

interface H3LayerProps {
  cells: H3Cell[];
  projection: MapProjection;
  minResolution: number;
  maxResolution: number;
}

const getNestedHexagons = (cell: H3Cell, targetResolution: number): H3Cell[] => {
  const currentResolution = h3.getResolution(cell.id);
  if (currentResolution >= targetResolution) return [cell];

  const childCells: H3Cell[] = [];
  const children = h3.cellToChildren(cell.id, targetResolution);
  
  for (const childId of children) {
    const bounds = h3.cellToBoundary(childId);
    const [centerLat, centerLng] = h3.cellToLatLng(childId);
    childCells.push({
      id: childId,
      center: [centerLat, centerLng],
      bounds: bounds,
    });
  }
  
  return childCells;
};

const getOpacityForResolution = (resolution: number, minRes: number, maxRes: number) => {
  const range = maxRes - minRes;
  if (range === 0) return 0.3;
  const factor = (resolution - minRes) / range;
  return 0.15 + factor * 0.25;
};

const ScaleBar: React.FC<{ resolution: number }> = ({ resolution }) => {
  const edgeLengths = {
    0: 1107.71, 1: 418.68, 2: 158.24, 3: 59.81,
    4: 22.61, 5: 8.54, 6: 3.23, 7: 1.22,
    8: 0.461, 9: 0.174, 10: 0.066, 11: 0.025,
    12: 0.009, 13: 0.003, 14: 0.001, 15: 0.0005
  };

  const length = edgeLengths[resolution as keyof typeof edgeLengths];
  const formattedLength = length >= 1 ? `${length.toFixed(1)} km` : `${(length * 1000).toFixed(1)} m`;

  return (
    <div style={{
      position: 'absolute',
      bottom: '20px',
      left: '20px',
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      padding: '5px 10px',
      borderRadius: '4px',
      color: 'white',
      fontSize: '12px',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      gap: '5px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <svg width="30" height="30" viewBox="0 0 30 30">
          <path
            d="M15 2.598L26.93 15 15 27.402 3.07 15 15 2.598z"
            fill="none"
            stroke="white"
            strokeWidth="2"
          />
        </svg>
        <span>Hex Edge: {formattedLength}</span>
      </div>
    </div>
  );
};

const H3Layer: React.FC<H3LayerProps> = ({ cells, projection, minResolution, maxResolution }) => {
  const [hoveredCell, setHoveredCell] = useState<string | null>(null);
  const [animatingCells, setAnimatingCells] = useState<Set<string>>(new Set());
  
  // Initialize with a single cell at resolution 0 if no cells provided
  const initialCells = useMemo(() => {
    if (cells && cells.length > 0) return cells;
    return [h3.latLngToCell(0, 0, 0)];
  }, [cells]);

  const layeredCells = useMemo(() => {
    const layers: { [key: number]: string[] } = {};
    for (let res = minResolution; res <= maxResolution; res++) {
      const resCells = new Set<string>();
      initialCells.forEach(cell => {
        if (h3.getResolution(cell) > res) {
          resCells.add(h3.cellToParent(cell, res));
        } else if (h3.getResolution(cell) < res) {
          h3.cellToChildren(cell, res).forEach(child => resCells.add(child));
        } else {
          resCells.add(cell);
        }
      });
      layers[res] = Array.from(resCells);
    }
    return layers;
  }, [initialCells, minResolution, maxResolution]);

  const getHexStyle = (resolution: number, isHovered: boolean, isAnimating: boolean) => {
    const baseOpacity = 0.2 + ((resolution - minResolution) / (maxResolution - minResolution)) * 0.3;
    return {
      color: isHovered ? '#ff4444' : isAnimating ? '#44ff44' : '#3388ff',
      weight: isHovered ? 2.5 : isAnimating ? 2 : 1.5,
      fillOpacity: isHovered ? 0.4 : isAnimating ? 0.35 : baseOpacity,
      fillColor: isHovered ? '#ff4444' : isAnimating ? '#44ff44' : '#3388ff',
      opacity: 1,
    };
  };

  const handleCellHover = (cellId: string) => {
    setHoveredCell(cellId);
    const neighbors = h3.gridDisk(cellId, 1);
    setAnimatingCells(new Set(neighbors));
  };

  return (
    <>
      {Object.entries(layeredCells).map(([resolution, resCells]) => {
        const resInt = parseInt(resolution);
        
        return (
          <LayerGroup key={resolution}>
            {resCells.map((cellId) => {
              const isHovered = hoveredCell === cellId;
              const isAnimating = animatingCells.has(cellId);
              const bounds = h3.cellToBoundary(cellId, true);
              const transformedBounds = bounds.map(([lat, lng]) => 
                projectCoordinates([lat, lng], projection)
              );

              return (
                <StyledPolygon
                  key={cellId}
                  positions={transformedBounds}
                  pathOptions={getHexStyle(resInt, isHovered, isAnimating)}
                  eventHandlers={{
                    mouseover: () => handleCellHover(cellId),
                    mouseout: () => {
                      setHoveredCell(null);
                      setAnimatingCells(new Set());
                    },
                  }}
                />
              );
            })}
          </LayerGroup>
        );
      })}
    </>
  );
};

// Add Dymaxion overlay component
const DymaxionOverlay: React.FC<{ projection: MapProjection }> = ({ projection }) => {
  if (projection !== 'dymaxion') return null;

  // Fuller's icosahedron vertices (normalized)
  const vertices = [
    [0, 90], [0, -90], // North and South poles
    [-144.0, 0.0], [-72.0, 0.0], [0.0, 0.0], [72.0, 0.0], [144.0, 0.0], // Equator
    [-144.0, 52.62], [-72.0, 52.62], [0.0, 52.62], [72.0, 52.62], [144.0, 52.62], // North
    [-144.0, -52.62], [-72.0, -52.62], [0.0, -52.62], [72.0, -52.62], [144.0, -52.62] // South
  ];

  // Icosahedron faces (Fuller's arrangement)
  const faces = [
    // Northern hemisphere
    [0, 7, 8], [0, 8, 9], [0, 9, 10], [0, 10, 11], [0, 11, 7],
    // Southern hemisphere
    [1, 12, 13], [1, 13, 14], [1, 14, 15], [1, 15, 16], [1, 16, 12],
    // Equatorial belt
    [7, 2, 8], [8, 3, 9], [9, 4, 10], [10, 5, 11], [11, 6, 7],
    [12, 2, 13], [13, 3, 14], [14, 4, 15], [15, 5, 16], [16, 6, 12]
  ];

  return (
    <>
      {faces.map((face, idx) => {
        const positions = face.map(i => {
          const [lng, lat] = vertices[i];
          return projectCoordinates([lat, lng], projection);
        });

        return (
          <StyledPolygon
            key={`dymaxion-face-${idx}`}
            positions={positions}
            pathOptions={{
              color: '#ff2222',
              weight: 2,
              fillOpacity: 0.05,
              dashArray: '5, 5',
              lineCap: 'round',
              lineJoin: 'round'
            }}
          />
        );
      })}
    </>
  );
};

const MapStateController: React.FC<{
  onStateChange?: (state: MapState) => void;
  currentState: MapState;
}> = ({
  onStateChange,
  currentState,
}) => {
  const map = useMap();

  useEffect(() => {
    if (!onStateChange) return;

    const handleMove = () => {
      const center = map.getCenter();
      const projectedCenter = projectCoordinates([center.lat, center.lng], currentState.projection);
      onStateChange({
        ...currentState,
        center: projectedCenter,
        zoom: map.getZoom(),
      });
    };

    map.on('moveend', handleMove);
    map.on('zoomend', handleMove);

    return () => {
      map.off('moveend', handleMove);
      map.off('zoomend', handleMove);
    };
  }, [map, onStateChange, currentState]);

  return null;
};

const ScaleOverlay: React.FC<{
  minResolution: number;
  maxResolution: number;
  projection: MapProjection;
}> = ({ minResolution, maxResolution, projection }) => {
  const edgeLengths = {
    0: 1107.71, 1: 418.68, 2: 158.24, 3: 59.81,
    4: 22.61, 5: 8.54, 6: 3.23, 7: 1.22,
    8: 0.461, 9: 0.174, 10: 0.066, 11: 0.025,
    12: 0.009, 13: 0.003, 14: 0.001, 15: 0.0005
  };

  const formatLength = (length: number): string => {
    if (length >= 1000) return `${(length / 1000).toFixed(1)}k km`;
    if (length >= 1) return `${length.toFixed(1)} km`;
    return `${(length * 1000).toFixed(0)} m`;
  };

  const getScaleDescription = (resolution: number): string => {
    if (resolution <= 2) return 'Continental';
    if (resolution <= 4) return 'Regional';
    if (resolution <= 6) return 'Metropolitan';
    if (resolution <= 8) return 'City';
    if (resolution <= 10) return 'Neighborhood';
    if (resolution <= 12) return 'Block';
    return 'Building';
  };

  return (
    <div style={{
      position: 'absolute',
      bottom: '20px',
      left: '20px',
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      padding: '10px',
      borderRadius: '4px',
      color: 'white',
      fontSize: '12px',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      maxWidth: '300px'
    }}>
      <div style={{ borderBottom: '1px solid rgba(255,255,255,0.2)', paddingBottom: '5px' }}>
        <strong>H3 Resolution Scale</strong>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
        <div>
          <strong>Min (Res {minResolution}):</strong>
          <div>{getScaleDescription(minResolution)} - {formatLength(edgeLengths[minResolution as keyof typeof edgeLengths])} hex edge</div>
        </div>
        <div>
          <strong>Max (Res {maxResolution}):</strong>
          <div>{getScaleDescription(maxResolution)} - {formatLength(edgeLengths[maxResolution as keyof typeof edgeLengths])} hex edge</div>
        </div>
      </div>
      {projection === 'dymaxion' && (
        <div style={{ 
          marginTop: '5px', 
          paddingTop: '5px', 
          borderTop: '1px solid rgba(255,255,255,0.2)'
        }}>
          <strong>Dymaxion Projection</strong>
          <div>Showing Fuller's icosahedral faces</div>
        </div>
      )}
    </div>
  );
};

export const Map: React.FC<MapProps> = ({ initialState, onStateChange }) => {
  const { getHexagonsInBoundingBox } = useH3(initialState.minResolution);
  const [cells, setCells] = useState<H3Cell[]>([]);

  const updateHexagons = (map: L.Map) => {
    const bounds = map.getBounds();
    const hexagons = getHexagonsInBoundingBox(
      bounds.getNorth(),
      bounds.getSouth(),
      bounds.getEast(),
      bounds.getWest()
    );
    setCells(hexagons);
  };

  const MapController: React.FC = () => {
    const map = useMap();

    useEffect(() => {
      const handleViewportChanged = () => {
        updateHexagons(map);
      };

      map.on('moveend', handleViewportChanged);
      map.on('zoomend', handleViewportChanged);
      updateHexagons(map);

      return () => {
        map.off('moveend', handleViewportChanged);
        map.off('zoomend', handleViewportChanged);
      };
    }, [map]);

    return null;
  };

  // Transform the initial center coordinates according to the current projection
  const transformedCenter = unprojectCoordinates(initialState.center, initialState.projection);

  return (
    <MapWrapper>
      <MapContainer
        center={transformedCenter}
        zoom={initialState.zoom}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <H3Layer 
          cells={cells} 
          projection={initialState.projection} 
          minResolution={initialState.minResolution} 
          maxResolution={initialState.maxResolution} 
        />
        <DymaxionOverlay projection={initialState.projection} />
        <MapController />
        <MapStateController onStateChange={onStateChange} currentState={initialState} />
      </MapContainer>
      <ScaleOverlay 
        minResolution={initialState.minResolution}
        maxResolution={initialState.maxResolution}
        projection={initialState.projection}
      />
    </MapWrapper>
  );
};