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

for (const kind of ['video', 'track']) {
  test(`${kind} filter works, including an empty published collection`, async ({ page }) => {
    await page.goto('/library/');
    const { items } = await (await page.request.get('/library.json')).json();
    const media = items.filter(item => item.kind === kind);
    await page.getByRole('button', { name: new RegExp(`^${kind === 'video' ? 'Videos' : 'Tracks'}`) }).click();
    await expect(page).toHaveURL(new RegExp(`\\?kind=${kind}$`));
    await expect(page.locator('.lib-card:visible')).toHaveCount(media.length);
    await page.reload();
    await expect(page.locator('.lib-card:visible')).toHaveCount(media.length);
    if (!media.length) await expect(page.getByText('Nothing matches.')).toBeVisible();
    for (const item of media) {
      const player = page.locator(`[id="${item.id}"] ${kind === 'video' ? 'video' : 'audio'}`);
      await expect(player).toHaveAttribute('src', item.media);
      await expect(player).toHaveJSProperty('controls', true);
      await expect(player).toHaveAttribute('preload', 'none');
    }
  });
}

test('a published video actually loads and plays', async ({ page }) => {
  test.skip(process.env.LIBRARY_MEDIA_NETWORK !== '1', 'explicit R2 integration check');
  await page.goto('/library/?kind=video');
  const player = page.locator('#gptme-story-cut-20260813-02e8-53330d1e video');
  await player.evaluate(async video => { video.muted = true; await video.play(); });
  await expect.poll(() => player.evaluate(video => video.currentTime)).toBeGreaterThan(0.2);
  await player.evaluate(video => video.pause());
});
