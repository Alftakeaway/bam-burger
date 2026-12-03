/* Rigenera og-image.png dal sorgente tools/og-card.html (1200×630).
   Uso:  node tools/render-og.js
   Richiede Playwright e un Chromium installato (CHROME_PATH). */
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}
  );
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

  await page.goto('file://' + path.join(root, 'tools', 'og-card.html').replace(/\\/g, '/'));
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);

  await page.screenshot({ path: path.join(root, 'og-image.png') });
  await browser.close();
  console.log('og-image.png aggiornata');
})();
