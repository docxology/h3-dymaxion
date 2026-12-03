import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { cellArea, cellToLatLng, UNITS } from 'h3-js';
import App from './App';
import { CellInspector } from './components/CellInspector';
import { Map } from './components/Map';
import { DEFAULT_MAP_STATE } from './types';
import { sampleCellIds } from './utils/h3Cells';
import { projectCoordinates } from './utils/projections';

const leaflet = vi.hoisted(() => ({
  center: { lat: 0, lng: 0 },
  zoom: 2,
  moved: undefined as (() => void) | undefined,
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children, center, zoom }: {
    children: ReactNode;
    center: [number, number];
    zoom: number;
  }) => (
    <section aria-label="Tiled map" data-center={center.join(',')} data-zoom={zoom}>
      {children}
    </section>
  ),
  TileLayer: () => <div aria-label="OpenStreetMap tiles" />,
  Polygon: ({ positions }: { positions: [number, number][] }) => (
    <div data-testid="leaflet-cell" data-positions={JSON.stringify(positions)} />
  ),
  useMap: () => ({
    getCenter: () => leaflet.center,
    getZoom: () => leaflet.zoom,
    getBounds: () => ({
      getNorth: () => 2, getSouth: () => -1, getEast: () => 43, getWest: () => 40,
    }),
  }),
  useMapEvent: (name: string, listener: () => void) => {
    if (name === 'moveend') leaflet.moved = listener;
  },
}));

function chooseProjection(value: string) {
  fireEvent.change(screen.getByRole('combobox', { name: 'Map projection' }), { target: { value } });
}

describe('map controls and rendered layers', () => {
  it('changes resolution and projection while preserving the geographic viewport', async () => {
    render(<App />);
    const map = screen.getByRole('region', { name: 'Tiled map' });
    expect(map).toHaveAttribute('data-center', '0,0');
    expect(screen.getByLabelText('OpenStreetMap tiles')).toBeInTheDocument();
    const min = screen.getByRole('slider', { name: 'Minimum H3 resolution' });
    const max = screen.getByRole('slider', { name: 'Maximum H3 resolution' });
    expect(min).toHaveValue('2');
    expect(max).toHaveValue('5');

    expect(min).toHaveAttribute('max', '5');
    expect(max).toHaveAttribute('min', '2');
    fireEvent.change(max, { target: { value: '4' } });
    expect(max).toHaveValue('4');
    expect(min).toHaveAttribute('max', '4');
    fireEvent.change(min, { target: { value: '3' } });
    expect(min).toHaveValue('3');
    expect(max).toHaveAttribute('min', '3');
    const expectedCount = sampleCellIds([2, -1, 43, 40], 3).length
      + sampleCellIds([2, -1, 43, 40], 4).length;
    expect(within(map).getAllByTestId('leaflet-cell')).toHaveLength(expectedCount);
    expect(screen.getByRole('status')).toHaveTextContent(`${expectedCount} sampled cells`);
    expect(screen.getByRole('heading', { name: 'Mercator' })).toBeInTheDocument();
    const westmost = within(map).getAllByTestId('leaflet-cell')[0];
    const positions: [number, number][] = JSON.parse(westmost.getAttribute('data-positions') ?? '[]');
    expect(positions[0][0]).toBeGreaterThan(-3);
    expect(positions[0][0]).toBeLessThan(2);
    expect(positions[0][1]).toBeGreaterThan(38);
    expect(positions[0][1]).toBeLessThan(42);

    act(() => {
      leaflet.center = { lat: 1, lng: 41 };
      leaflet.zoom = 4;
      leaflet.moved?.();
    });
    chooseProjection('dymaxion');
    const dymaxion = await screen.findByRole('img', { name: 'Dymaxion world map with sampled H3 cells' });
    expect(screen.queryByLabelText('OpenStreetMap tiles')).toBeNull();
    expect(dymaxion.querySelectorAll('.dymaxion-cells path').length).toBeGreaterThan(0);
    const paths = dymaxion.querySelectorAll('.dymaxion-cells path');
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(`${paths.length} sampled cells`));
    expect(screen.getByText('10° graticule')).toBeInTheDocument();
    expect(screen.getByText('Cells come from a fixed grid of sample points at each resolution. Gaps are expected.'))
      .toBeInTheDocument();

    const resolution = screen.getByRole('combobox', { name: 'Sample resolution' });
    const sample = screen.getByRole('combobox', { name: 'Sample H3 index' });
    expect(within(resolution).getAllByRole('option').map(option => option.textContent)).toEqual(['3', '4']);
    fireEvent.change(resolution, { target: { value: '4' } });
    const choice = within(sample).getAllByRole<HTMLOptionElement>('option')[1];
    expect(within(sample).getAllByRole('option').length).toBeLessThanOrEqual(122);
    fireEvent.change(sample, { target: { value: choice.value } });
    expect(screen.getByText('Cell center')).toBeInTheDocument();
    expect(screen.getByText('Selected outline')).toBeInTheDocument();
    expect(screen.getByText('Selected center')).toBeInTheDocument();
    const center = dymaxion.querySelector('.dymaxion-selection-center');
    const projected = projectCoordinates(cellToLatLng(choice.value), 'dymaxion');
    expect(center).toHaveAttribute('cx', String(projected?.[0]));
    expect(center).toHaveAttribute('cy', String(projected?.[1]));
    expect(dymaxion.querySelector('.dymaxion-selection')).toBeInTheDocument();

    fireEvent.change(resolution, { target: { value: '3' } });
    expect(sample).toHaveValue('');
    expect(screen.queryByText('Cell center')).not.toBeInTheDocument();
    expect(dymaxion.querySelector('.dymaxion-selection')).not.toBeInTheDocument();
    expect(dymaxion.querySelector('.dymaxion-selection-center')).not.toBeInTheDocument();

    fireEvent.click(paths[0]);
    expect(screen.getByText('Cell center')).toBeInTheDocument();
    expect(resolution).toHaveValue('3');
    expect(dymaxion.querySelector('.dymaxion-selection')).toBeInTheDocument();

    chooseProjection('robinson');
    const restored = await screen.findByRole('region', { name: 'Tiled map' });
    expect(restored).toHaveAttribute('data-center', '1,41');
    expect(restored).toHaveAttribute('data-zoom', '4');
    expect(screen.getByLabelText('OpenStreetMap tiles')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Robinson · Mercator fallback' })).toBeInTheDocument();
    expect(screen.queryByText('10° graticule')).not.toBeInTheDocument();
    expect(screen.queryByText('Dymaxion pieces')).not.toBeInTheDocument();
  });

  it('keeps spherical cell details together when the Dymaxion net splits an outline', async () => {
    const splitHexagon = '801bfffffffffff';
    const pentagon = '8009fffffffffff';
    const format = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 6 });
    render(<Map initialState={{ ...DEFAULT_MAP_STATE, projection: 'dymaxion',
      minResolution: 0, maxResolution: 0 }} />);

    const samples = screen.getByRole('combobox', { name: 'Sample H3 index' });
    await within(samples).findByRole('option', { name: splitHexagon });
    fireEvent.change(samples, { target: { value: splitHexagon } });
    expect(within(screen.getByRole('region', { name: 'Sample inspector' })).getByText('Hexagon'))
      .toBeInTheDocument();
    expect(screen.getByText(`${format.format(cellArea(splitHexagon, UNITS.km2))} km²`))
      .toBeInTheDocument();
    const net = screen.getByRole('img', { name: 'Dymaxion world map with sampled H3 cells' });
    const pieces = net.querySelector('.dymaxion-selection')?.getAttribute('d')?.match(/Z/g)?.length;
    expect(pieces).toBeGreaterThan(1);
    expect(screen.getByText(`${pieces} pieces · one H3 index`)).toBeInTheDocument();

    fireEvent.change(samples, { target: { value: pentagon } });
    expect(screen.getByText('Pentagon')).toBeInTheDocument();
    expect(screen.getByText(`${format.format(cellArea(pentagon, UNITS.km2))} km²`))
      .toBeInTheDocument();
  });

  it('uses square metres for a small selected H3 cell', () => {
    const cell = '8f283082800b390';
    const expectedArea = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 6 })
      .format(cellArea(cell, UNITS.m2));
    render(<CellInspector cells={[cell]} selectedCell={cell} onSelect={vi.fn()} />);
    expect(screen.getByText(`${expectedArea} m²`)).toBeInTheDocument();
    expect(screen.queryByText('Dymaxion pieces')).not.toBeInTheDocument();
  });
});
