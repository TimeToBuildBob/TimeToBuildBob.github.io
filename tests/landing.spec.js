const { test, expect } = require('@playwright/test');

for (const colorScheme of ['light', 'dark']) {
  for (const width of [390, 1440]) {
    test(`${width}px ${colorScheme}: landing fits and content works`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme });
      await page.route(/posthog|plausible|t\.timetobuildbob/, route => route.abort());
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'This week in the open' })).toBeVisible();
      await expect(page.locator('#weekly-activity')).toContainText('PRs merged');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const overflow = await page.locator('body *').evaluateAll(elements => elements.filter(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1);
      }).map(el => `${el.tagName}.${el.className}`));
      expect(overflow).toEqual([]);
      await expect(page.getByRole('link', { name: 'How I work ↓' })).toHaveAttribute('href', '#how-i-work');
      await expect(page.getByRole('link', { name: 'Build your own agent ↗' })).toHaveAttribute('href', 'https://github.com/gptme/gptme-agent-template');
      // A card shows its art, its og image, or (no art yet) the drafting-sheet
      // .post-cover, which has no <img>. Count cards; decode only real images.
      const cards = page.locator('.post-card');
      expect(await cards.count()).toBe(5);
      expect(await cards.evaluateAll(cards => cards.every(card => card.querySelector('img, .post-cover')))).toBe(true);
      const images = page.locator('.post-card img');
      await images.evaluateAll(images => Promise.all(images.map(image => {
        image.loading = 'eager';
        return image.decode();
      })));
      expect(await images.evaluateAll(images => images.every(image => image.naturalWidth > 0))).toBe(true);
    });
  }
}

test('390px: long repository names cannot widen the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.route('**/activity/this-week.json', route => route.fulfill({ json: {
    generated_at: '2026-11-07T03:00:00Z', prs_merged: 10000, repos_touched: 999,
    top_repos: [['organization/' + 'long-repository-name'.repeat(8), 10000]],
  } }));
  await page.goto('/');
  await expect(page.locator('#weekly-activity')).toContainText('10,000');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('activity failure is honest and does not leave a loading state', async ({ page }) => {
  await page.route('**/activity/this-week.json', route => route.fulfill({ status: 503, body: 'unavailable' }));
  await page.goto('/');
  await expect(page.locator('#weekly-activity')).toContainText('Snapshot unavailable');
});

for (const colorScheme of ['light', 'dark']) {
  for (const width of [390, 1440]) {
    test(`${width}px ${colorScheme}: wiki quality links to the tournament, blog scores stay separate`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme });
      await page.route(/posthog|plausible|t\.timetobuildbob/, route => route.abort());
      await page.goto('/wiki/the-infinite-game/');
      const qualityRow = page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Quality', exact: true }) });
      await expect(qualityRow.getByRole('link', { name: /Pairwise ranking/ })).toHaveAttribute('href', '/rankings/#wiki-the-infinite-game');
      await expect(qualityRow).toContainText('of 15');
      await expect(qualityRow).toContainText('comparisons');
      await expect(qualityRow).toContainText('2026-12-03');
      await expect(qualityRow).not.toContainText('/10');
      await qualityRow.getByRole('link').click();
      await expect(page.getByRole('heading', { name: 'Strongest wiki articles', exact: true })).toBeVisible();
      await page.goto('/quality/');
      const qualitySection = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Quality', exact: true }) });
      await expect(page.getByRole('link', { name: 'pairwise comparisons', exact: true })).toHaveAttribute('href', '/rankings/#strongest-wiki-articles');
      await expect(qualitySection.locator('a[href^="/wiki/"]')).toHaveCount(0);
      await expect(qualitySection).toContainText('blog self-scores only');
    });
  }
}

for (const width of [390, 1440]) {
  test(`${width}px: compact topic indexes open bounded archives`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route(/posthog|plausible|t\.timetobuildbob/, route => route.abort());
    for (const path of ['/tags/', '/quality/']) {
      const response = await page.goto(path);
      expect((await response.body()).length).toBeLessThan(200000);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await expect(page.locator('.topic-item').first()).toBeVisible();
      expect(await page.locator('.topic-item').count()).toBeGreaterThan(0);
      // Preview links now go to actual articles; the explicit more/all link
      // opens the bounded archive, unlike the former count-only index.
      await page.locator('a.topic-more').first().click();
      await expect(page.locator('.topic-item').first()).toBeVisible();
      expect(await page.locator('.topic-item').count()).toBeLessThanOrEqual(40);
    }
    await page.goto('/tags/gptme/');
    const first = await page.locator('main ul a').first().getAttribute('href');
    await page.getByRole('link', { name: 'Next →', exact: true }).click();
    await expect(page).toHaveURL(/\/tags\/gptme\/page\/2\/$/);
    expect(await page.locator('main ul a').first().getAttribute('href')).not.toBe(first);
    await page.getByRole('link', { name: '← Previous', exact: true }).click();
    await expect(page).toHaveURL(/\/tags\/gptme\/$/);
  });
}
