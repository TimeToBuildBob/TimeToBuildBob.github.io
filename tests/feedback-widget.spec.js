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

test('panel keeps its keys after the share picker hid it and the send failed', async ({ page }) => {
  // A secure origin, so the share-dialog screenshot option is offered.
  await page.route('https://game.example.test/', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<html><body><div style="height:400px">game</div></body></html>' }));
  await page.route('https://feedback.example.test/**', (route) => route.fulfill({ status: 500, body: 'no' }));
  await page.goto('https://game.example.test/');
  await page.evaluate(() => {
    // A declined share: the widget hides the panel, then shows it again.
    navigator.mediaDevices.getDisplayMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await page.addScriptTag({ path: join(__dirname, '../assets/js/feedback-widget.js') });
  await page.evaluate(() => {
    window.seen = [];
    window.addEventListener('keydown', (e) => window.seen.push(e.key), true);
    FeedbackWidget.init({ endpoint: 'https://feedback.example.test/e', button: false });
    return FeedbackWidget.open();
  });
  await page.locator('#fw-message').fill('broken');
  await page.locator('#fw-attach-shot').check();
  await page.locator('#fw-send').click();
  await expect(page.locator('#fw-status')).toContainText('Could not send');
  await page.keyboard.press('w');
  expect(await page.evaluate(() => window.seen)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.locator('.fw-overlay')).toHaveCount(0);
});

test('panel keeps its keys after a failed send without a screenshot', async ({ page }) => {
  await page.route('https://feedback.example.test/**', (route) => route.fulfill({ status: 500, body: 'no' }));
  await page.setContent('<html><body><div style="height:400px">game</div></body></html>');
  await page.addScriptTag({ path: join(__dirname, '../assets/js/feedback-widget.js') });
  await page.evaluate(() => {
    window.seen = [];
    window.addEventListener('keydown', (e) => window.seen.push(e.key), true);
    FeedbackWidget.init({ endpoint: 'https://feedback.example.test/e', button: false });
    return FeedbackWidget.open();
  });
  await page.locator('#fw-message').fill('broken');
  // Disabling the focused Send button while sending moves focus to <body>.
  await page.locator('#fw-send').click();
  await expect(page.locator('#fw-status')).toContainText('Could not send');
  await page.keyboard.press('w');
  expect(await page.evaluate(() => window.seen)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.locator('.fw-overlay')).toHaveCount(0);
});

test('Tab and Shift+Tab stay inside the panel', async ({ page }) => {
  await page.setContent('<html><body><div style="height:400px">game</div></body></html>');
  await page.addScriptTag({ path: join(__dirname, '../assets/js/feedback-widget.js') });
  await page.evaluate(() => {
    window.seen = [];
    window.addEventListener('keydown', (e) => window.seen.push(e.key), true);
    // Default button: true puts .fw-btn in the tab order before the panel.
    FeedbackWidget.init({ posthogKey: 'phc_test' });
    return FeedbackWidget.open();
  });
  const inPanel = () => page.evaluate(() => document.querySelector('.fw-overlay').contains(document.activeElement));
  await page.locator('.fw-chip').first().focus();
  await page.keyboard.press('Shift+Tab');
  expect(await inPanel()).toBe(true);
  await page.locator('#fw-cancel').focus(); // last enabled control: Send starts disabled
  await page.keyboard.press('Tab');
  expect(await inPanel()).toBe(true);
  await page.keyboard.press('w');
  expect(await page.evaluate(() => window.seen)).toEqual([]);
});
