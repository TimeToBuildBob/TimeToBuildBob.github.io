const { test, expect } = require('@playwright/test');

test.beforeEach(({ page }) => page.route(/posthog|plausible|t\.timetobuildbob/, route => route.abort()));

for (const colorScheme of ['light', 'dark']) {
  for (const width of [390, 1440]) {
    test(`${width}px ${colorScheme}: library fits and every thumbnail loads`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme });
      await page.goto('/library/');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const { items } = await (await page.request.get('/library.json')).json();
      await expect(page.locator('.lib-card')).toHaveCount(items.length);
      const images = page.locator('.lib-thumb img');
      expect(await images.evaluateAll(async all => {
        await Promise.all(all.map(image => { image.loading = 'eager'; return image.decode(); }));
        return all.every(image => image.naturalWidth === 640 && image.naturalHeight === 360);
      })).toBe(true);
    });
  }
}

test('kind, tag and search filters combine and survive a reload', async ({ page }) => {
  await page.goto('/library/');
  const shown = page.locator('.lib-card:visible');
  const total = await shown.count();
  await page.getByRole('button', { name: /^Games/ }).click();
  await expect(page).toHaveURL(/\?kind=game$/);
  const games = await shown.count();
  expect(games).toBeGreaterThan(0);
  expect(games).toBeLessThan(total);
  await page.getByLabel('Filter by tag').selectOption('3d');
  await page.getByLabel('Search the library').fill('glider');
  await expect(shown).toHaveCount(1);
  await expect(shown).toHaveAttribute('id', 'skyseed');
  await page.reload();
  await expect(shown).toHaveCount(1);
  await expect(page.getByRole('status')).toHaveText(`1 of ${total} items`);
  await page.getByLabel('Search the library').fill('no such thing');
  await expect(page.getByText('Nothing matches.')).toBeVisible();
  await page.getByRole('link', { name: 'Clear the filters' }).click();
  await expect(shown).toHaveCount(total);
});

test('a tag on a card filters, and the nav links here', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await page.locator('.nav-links').getByRole('link', { name: 'Library' }).click();
  await page.locator('#skyseed a[data-tag="threejs"]').click();
  await expect(page).toHaveURL(/\/library\/\?tag=threejs$/);
  await expect(page.locator('#skyseed')).toBeVisible();
  await expect(page.locator('#gptme')).toBeHidden();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('everything is listed and no dead controls show', async ({ page }) => {
    await page.goto('/library/');
    await expect(page.locator('#skyseed')).toBeVisible();
    await expect(page.locator('.lib-filters')).toBeHidden();
  });
});
