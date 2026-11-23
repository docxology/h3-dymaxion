import React from 'react';
import {
  Paper,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Slider,
  Typography,
  Box,
  Tooltip,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { MapControls as MapControlsType, MapProjection } from '../types';

const ControlsWrapper = styled(Paper)(({ theme }) => ({
  position: 'absolute',
  top: theme.spacing(2),
  right: theme.spacing(2),
  zIndex: 1000,
  padding: theme.spacing(2),
  minWidth: 300,
}));

const ResolutionInfo = styled(Typography)(({ theme }) => ({
  marginTop: theme.spacing(1),
  fontSize: '0.875rem',
  color: theme.palette.text.secondary,
}));

interface MapControlsProps extends MapControlsType {
  currentProjection: MapProjection;
  minResolution: number;
  maxResolution: number;
  onMinResolutionChange: (value: number) => void;
  onMaxResolutionChange: (value: number) => void;
}

const getResolutionInfo = (resolution: number): string => {
  const edgeLengths = {
    0: 1107.71, 1: 418.68, 2: 158.24, 3: 59.81,
    4: 22.61, 5: 8.54, 6: 3.23, 7: 1.22,
    8: 0.461, 9: 0.174, 10: 0.066, 11: 0.025,
    12: 0.009, 13: 0.003, 14: 0.001, 15: 0.0005
  };

  const edgeLength = edgeLengths[resolution as keyof typeof edgeLengths];
  const hexArea = 2.598 * Math.pow(edgeLength, 2); // Approximate area in km²

  let description: string;
  if (resolution <= 2) description = 'Continental';
  else if (resolution <= 4) description = 'Regional';
  else if (resolution <= 6) description = 'Metropolitan';
  else if (resolution <= 8) description = 'City';
  else if (resolution <= 10) description = 'Neighborhood';
  else if (resolution <= 12) description = 'Block';
  else description = 'Building';

  const formatArea = (area: number): string => {
    if (area >= 1000000) return `${(area / 1000000).toFixed(1)}M`;
    if (area >= 1000) return `${(area / 1000).toFixed(1)}K`;
    if (area >= 1) return area.toFixed(1);
    return `${(area * 1000).toFixed(1)}m`;
  };

  return `${description} scale (~${formatArea(hexArea)} km²)`;
};

export const MapControls: React.FC<MapControlsProps> = ({
  currentProjection,
  minResolution,
  maxResolution,
  onProjectionChange,
  onMinResolutionChange,
  onMaxResolutionChange,
}) => {
  const minResInfo = getResolutionInfo(minResolution);
  const maxResInfo = getResolutionInfo(maxResolution);

  const handleMinResolutionChange = (_: Event, value: number | number[]) => {
    const newValue = typeof value === 'number' ? value : value[0];
    if (newValue <= maxResolution) {
      onMinResolutionChange(newValue);
    }
  };

  const handleMaxResolutionChange = (_: Event, value: number | number[]) => {
    const newValue = typeof value === 'number' ? value : value[0];
    if (newValue >= minResolution) {
      onMaxResolutionChange(newValue);
    }
  };

  return (
    <ControlsWrapper>
      <FormControl fullWidth margin="normal">
        <InputLabel>Map Projection</InputLabel>
        <Select
          value={currentProjection}
          label="Map Projection"
          onChange={(e) => onProjectionChange(e.target.value as MapProjection)}
        >
          <MenuItem value="mercator">Mercator (Standard)</MenuItem>
          <MenuItem value="dymaxion">Dymaxion (Fuller)</MenuItem>
          <MenuItem value="robinson">Robinson (Compromise)</MenuItem>
        </Select>
      </FormControl>

      <Box sx={{ mt: 3 }}>
        <Typography gutterBottom>Minimum H3 Resolution</Typography>
        <Tooltip title={minResInfo} placement="left" arrow>
          <Slider
            value={minResolution}
            min={0}
            max={15}
            step={1}
            marks
            valueLabelDisplay="auto"
            onChange={handleMinResolutionChange}
          />
        </Tooltip>
        <ResolutionInfo>{minResInfo}</ResolutionInfo>
      </Box>

      <Box sx={{ mt: 3 }}>
        <Typography gutterBottom>Maximum H3 Resolution</Typography>
        <Tooltip title={maxResInfo} placement="left" arrow>
          <Slider
            value={maxResolution}
            min={0}
            max={15}
            step={1}
            marks
            valueLabelDisplay="auto"
            onChange={handleMaxResolutionChange}
          />
        </Tooltip>
        <ResolutionInfo>{maxResInfo}</ResolutionInfo>
      </Box>
    </ControlsWrapper>
  );
}; 