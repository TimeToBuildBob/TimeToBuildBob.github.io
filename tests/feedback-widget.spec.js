const { test, expect } = require('@playwright/test');
const { join } = require('node:path');

// Real focus rules: the fake DOM in test_feedback_widget.js cannot show where
// a click on non-focusable panel content sends focus.
test('panel keeps its keys after a click on non-focusable content', async ({ page }) => {
  await page.setContent('<html><body><div style="height:400px">game</div></body></html>');
  await page.addScriptTag({ path: join(__dirname, '../assets/js/feedback-widget.js') });
  await page.evaluate(() => {
    window.seen = [];
    // A game's capture-phase listener on window.
    window.addEventListener('keydown', (e) => window.seen.push(e.key), true);
    FeedbackWidget.init({ posthogKey: 'phc_test', button: false });
    return FeedbackWidget.open();
  });
  await page.locator('.fw-modal h2').click();
  await page.keyboard.press('w');
  expect(await page.evaluate(() => window.seen)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.locator('.fw-overlay')).toHaveCount(0);
});
