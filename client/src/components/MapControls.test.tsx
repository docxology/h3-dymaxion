import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MapControls } from './MapControls';

it('keeps labels, range descriptions, and changes local to each control panel', () => {
  const first = {
    onProjectionChange: vi.fn(),
    onMinResolutionChange: vi.fn(),
    onMaxResolutionChange: vi.fn(),
  };
  const second = {
    onProjectionChange: vi.fn(),
    onMinResolutionChange: vi.fn(),
    onMaxResolutionChange: vi.fn(),
  };
  render(<>
    <MapControls currentProjection="mercator" minResolution={2} maxResolution={5} {...first} />
    <MapControls currentProjection="dymaxion" minResolution={9} maxResolution={12} {...second} />
  </>);

  const panels = screen.getAllByRole('region', { name: 'Map controls' });
  const controls = panels.map(panel => {
    const scope = within(panel);
    const projection = scope.getByRole('combobox', { name: 'Map projection' });
    const min = scope.getByRole('slider', { name: 'Minimum H3 resolution' });
    const max = scope.getByRole('slider', { name: 'Maximum H3 resolution' });
    const [minArea, maxArea] = scope.getAllByText(/^Average hexagon area /);
    expect(min).toHaveAccessibleDescription(minArea.textContent ?? '');
    expect(max).toHaveAccessibleDescription(maxArea.textContent ?? '');
    return { projection, min, max, ids: [projection.id, min.id, max.id, minArea.id, maxArea.id] };
  });
  expect(new Set(controls.flatMap(({ ids }) => ids)).size).toBe(10);

  fireEvent.change(controls[0].projection, { target: { value: 'robinson' } });
  fireEvent.change(controls[1].min, { target: { value: '10' } });
  fireEvent.change(controls[1].max, { target: { value: '11' } });
  expect(first.onProjectionChange).toHaveBeenCalledExactlyOnceWith('robinson');
  expect(second.onProjectionChange).not.toHaveBeenCalled();
  expect(first.onMinResolutionChange).not.toHaveBeenCalled();
  expect(first.onMaxResolutionChange).not.toHaveBeenCalled();
  expect(second.onMinResolutionChange).toHaveBeenCalledExactlyOnceWith(10);
  expect(second.onMaxResolutionChange).toHaveBeenCalledExactlyOnceWith(11);
});
