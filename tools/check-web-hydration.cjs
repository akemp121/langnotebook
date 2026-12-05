// Start Expo web first. Run with PLAYWRIGHT_MODULE pointing to an installed playwright module.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const width of [360, 820, 1440]) {
      for (const route of ['/', '/lessons/spanish/01-spanish-sounds-and-spelling', '/speaking-practice']) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        const errors = [];
        page.on('console', m => { if (['warning', 'error'].includes(m.type())) errors.push(m.text()); });
        page.on('pageerror', e => errors.push(e.message));
        const response = await page.goto(`${process.env.HYDRATION_ORIGIN || 'http://localhost:8093'}${route}`, { waitUntil: 'networkidle' });
        assert.equal(response.status(), 200);
        await page.waitForTimeout(1000);
        assert.equal(await page.getByText('Unmatched Route', { exact: false }).count(), 0);
        // Also exercise subscription updates after hydration.
        await page.setViewportSize({ width: width === 360 ? 1440 : 360, height: 900 });
        await page.waitForTimeout(300);
        assert.deepEqual(errors, [], `${route} at ${width}px`);
        console.log(`PASS ${route} at ${width}px + resize`);
        await page.close();
      }
    }
    console.log(`Browser: ${browser.version()}`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
