import { Buffer } from 'node:buffer';
import { expect, test, type Locator } from '@playwright/test';

// One solid-color PNG stands in for every geographic tile.
const tile = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOQUDMEAADJAHDS9V03AAAAAElFTkSuQmCC',
  'base64',
);

function centerTile(map: Locator) {
  return map.evaluate(element => {
    const frame = element.getBoundingClientRect();
    const centerX = frame.left + frame.width / 2;
    const centerY = frame.top + frame.height / 2;
    for (const image of element.querySelectorAll<HTMLImageElement>('.leaflet-tile-loaded')) {
      const rect = image.getBoundingClientRect();
      if (centerX >= rect.left && centerX < rect.right && centerY >= rect.top && centerY < rect.bottom) {
        return {
          path: new URL(image.src).pathname,
          x: Math.round(rect.left - frame.left),
          y: Math.round(rect.top - frame.top),
        };
      }
    }
    return null;
  });
}

for (const width of [320, 1280]) {
  test(`inspects a cell and restores the geographic viewport at ${width}px`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 800 });
    let tilesServed = 0;
    const blocked: string[] = [];
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === baseURL) return route.continue();
      if (/^[abc]\.tile\.openstreetmap\.org$/.test(url.hostname) && url.pathname.endsWith('.png')) {
        tilesServed += 1;
        return route.fulfill({ contentType: 'image/png', body: tile });
      }
      blocked.push(url.origin);
      return route.abort();
    });

    await page.goto('/');
    const map = page.locator('.leaflet-container');
    await expect.poll(async () => (await centerTile(map))?.path).toMatch(/^\/2\//);
    const initial = await centerTile(map);
    expect(initial).not.toBeNull();
    await map.press('ArrowRight');
    await expect.poll(async () => {
      const panned = await centerTile(map);
      return panned !== null && panned.x !== initial?.x;
    }).toBe(true);
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect.poll(async () => (await centerTile(map))?.path).toMatch(/^\/3\//);
    const saved = await centerTile(map);
    expect(saved?.path).toMatch(/^\/3\//);

    const projection = page.getByRole('combobox', { name: 'Map projection' });
    await projection.selectOption('dymaxion');
    const net = page.getByRole('img', { name: 'Dymaxion world map with sampled H3 cells' });
    await expect(net).toBeVisible();
    const sample = page.getByRole('combobox', { name: 'Sample H3 index' });
    await expect(sample).toBeEnabled();
    await expect(sample).toHaveValue('');
    await sample.focus();
    await expect(sample).toBeFocused();
    // Native typeahead finds an H3 index without opening the platform select menu.
    await page.keyboard.press('8');
    await expect(sample).not.toHaveValue('');
    const inspector = page.getByRole('region', { name: 'Sample inspector' });
    await expect(inspector.getByText('Cell center')).toBeVisible();
    await expect(inspector.locator('code')).toHaveText(await sample.inputValue());
    await expect(net.locator('.dymaxion-selection-center')).toBeVisible();

    const canvas = page.getByRole('main', { name: 'H3 map' });
    const sidebar = page.getByRole('complementary', { name: 'Map controls and inspection' });
    const canvasBox = await canvas.boundingBox();
    const sidebarBox = await sidebar.boundingBox();
    if (!canvasBox || !sidebarBox) throw new Error('Expected the map and sidebar to have visible bounds');
    if (width === 320) {
      expect(sidebarBox.y).toBeGreaterThanOrEqual(canvasBox.y + canvasBox.height - 1);
    } else {
      expect(sidebarBox.x).toBeGreaterThanOrEqual(canvasBox.x + canvasBox.width - 1);
    }
    expect(await page.locator('html').evaluate(element => element.scrollWidth)).toBe(width);

    await projection.selectOption('mercator');
    await expect.poll(() => centerTile(map)).toEqual(saved);
    expect(tilesServed).toBeGreaterThan(0);
    expect(blocked).toEqual([]);
  });
}
