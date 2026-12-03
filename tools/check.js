const { chromium } = require('playwright');

const BASE = 'http://localhost:4173/';
const SHOTS = 'shots';

(async () => {
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}
  );
  const errors = [];

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);

  const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  console.log('BODY FONT:', font);
  console.log('STATUS:', await page.textContent('#openStatus'));
  console.log('CLAIMS:', (await page.$$('.claim-item')).length);
  console.log('FRIES IMG:', await page.getAttribute('.fries-media img', 'src'));

  // contrast probe: computed colors of key surfaces
  const probe = await page.evaluate(() => {
    const pick = (sel, prop) => {
      const el = document.querySelector(sel);
      return el ? getComputedStyle(el)[prop] : null;
    };
    return {
      btnHotBg: pick('.btn-hot', 'backgroundColor'),
      btnHotColor: pick('.btn-hot', 'color'),
      badgeBg: pick('.badge', 'backgroundColor'),
      badgeColor: pick('.badge', 'color'),
      placeholder: (() => {
        const s = getComputedStyle(document.documentElement);
        return s.getPropertyValue('--font-body').trim();
      })()
    };
  });
  console.log('PROBE:', JSON.stringify(probe));

  await page.screenshot({ path: `${SHOTS}/r-hero.png`, clip: { x: 0, y: 0, width: 1440, height: 900 } });

  // section screenshots
  for (const id of ['drop', 'menu', 'fries', 'builder']) {
    const el = await page.$('#' + id);
    if (el) await el.screenshot({ path: `${SHOTS}/r-${id}.png` });
  }
  await page.screenshot({ path: `${SHOTS}/r-footer.png`, fullPage: false });

  // cart flow
  await page.click('.menu-item .mi-add');
  await page.click('.menu-item .mi-add');
  console.log('BADGE:', await page.textContent('[data-cart-count]'));
  await page.click('.navbar .nav-link[data-action="open-cart"]');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/r-drawer.png` });
  console.log('DRAWER TOTAL:', await page.textContent('#trayTotals .row.total strong'));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // builder
  await page.click('#builderSteps .opt[data-value="double"]');
  console.log('BUILDER PRICE:', await page.textContent('#builderPrice'));
  console.log('BP LABEL:', await page.evaluate(() => getComputedStyle(document.querySelector('.bp-label')).fontSize));
  console.log('BT LABEL:', await page.evaluate(() => getComputedStyle(document.querySelector('.bt-label')).fontSize));

  // layout overflow
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log('DESKTOP OVERFLOW:', overflow);

  // section padding check
  const pad = await page.evaluate(() => {
    const s = document.querySelector('#drop');
    const cs = getComputedStyle(s);
    return cs.paddingLeft + ' / ' + cs.paddingRight;
  });
  console.log('SECTION PADDING INLINE:', pad);

  // mobile
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const m = await mctx.newPage();
  m.on('pageerror', (e) => errors.push('M-PAGEERROR ' + e.message));
  await m.goto(BASE, { waitUntil: 'networkidle' });
  await m.evaluate(() => document.fonts.ready);
  console.log('MOBILE OVERFLOW:', await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
  console.log('NAV FONT:', await m.evaluate(() => getComputedStyle(document.querySelector('.nav-link')).fontSize));
  await m.screenshot({ path: `${SHOTS}/r-mobile.png`, fullPage: false });
  const claim = await m.$('.claim-band');
  if (claim) await claim.screenshot({ path: `${SHOTS}/r-mobile-claim.png` });

  console.log('ERRORS', JSON.stringify(errors));
  await browser.close();
})();
