import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { sampleCellIds } from './utils/h3Cells';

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

    chooseProjection('robinson');
    const restored = await screen.findByRole('region', { name: 'Tiled map' });
    expect(restored).toHaveAttribute('data-center', '1,41');
    expect(restored).toHaveAttribute('data-zoom', '4');
    expect(screen.getByLabelText('OpenStreetMap tiles')).toBeInTheDocument();
  });
});
