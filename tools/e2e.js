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

  // --- filtro
  await page.click('#filterChips .chip[data-filter="veggie"]');
  const veggie = await page.$$eval('#menuGroups .menu-item:not([hidden])', (n) => n.length);
  console.log('FILTER veggie:', veggie, '|', await page.textContent('#menuCount'));
  await page.click('#filterChips .chip[data-filter="all"]');

  // --- ricerca
  await page.fill('#menuSearch', 'tartufo');
  await page.waitForTimeout(300);
  console.log('SEARCH tartufo:', await page.$$eval('#menuGroups .menu-item:not([hidden])', (n) => n.length), '|', await page.textContent('#menuCount'));
  await page.click('.search-clear');
  await page.waitForTimeout(200);
  console.log('AFTER CLEAR:', await page.$$eval('#menuGroups .menu-item:not([hidden])', (n) => n.length));

  // --- carrello
  await page.click('.menu-item .mi-add');
  await page.click('.menu-item .mi-add');
  await page.click('.fries-band [data-action="add-item"]');
  await page.click('.drop-buy [data-action="add-item"]');
  await page.waitForTimeout(200);
  console.log('BADGE:', await page.textContent('[data-cart-count]'), '| NAV TOTAL:', await page.textContent('.nav-cta [data-cart-total]'));

  await page.click('.navbar .nav-link[data-action="open-cart"]');
  await page.waitForTimeout(500);
  const total1 = await page.textContent('#trayTotals .row.total strong');
  console.log('TOTAL:', total1, '| items:', await page.$$eval('.tray-item', (n) => n.length));

  // combo
  await page.click('.tray-item .switch');
  await page.waitForTimeout(250);
  console.log('WITH COMBO:', await page.textContent('#trayTotals .row.total strong'));

  // qty
  await page.click('.tray-item .qty-ctrl [data-delta="1"]');
  await page.waitForTimeout(250);
  console.log('AFTER +1:', await page.textContent('#trayTotals .row.total strong'));

  // split
  await page.$eval('#splitRange', (el) => { el.value = 3; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(250);
  console.log('SPLIT 3:', await page.textContent('#splitResult'));

  // whatsapp link
  const href = await page.getAttribute('#whatsappBtn', 'href');
  console.log('WA LINK OK:', href.startsWith('https://wa.me/393331234567?text='));

  // focus trap + escape
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  console.log('DRAWER CLOSED:', await page.evaluate(() => !document.querySelector('#drawer').classList.contains('is-open')));

  // remove line
  await page.click('.navbar .nav-link[data-action="open-cart"]');
  await page.waitForTimeout(400);
  const before = await page.$$eval('.tray-item', (n) => n.length);
  await page.click('.tray-item .ti-remove');
  await page.waitForTimeout(250);
  console.log('REMOVE:', before, '->', await page.$$eval('.tray-item', (n) => n.length));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // builder
  await page.click('#builderSteps .opt[data-value="triple"]');
  await page.click('#builderSteps .opt[data-value="bacon"]');
  await page.click('#builderSteps .opt[data-value="truffle"]');
  await page.waitForTimeout(200);
  console.log('BUILDER:', await page.textContent('#builderPrice'), '| layers:', await page.$$eval('#builderStack li', (n) => n.length));
  await page.click('[data-action="add-custom"]');
  await page.waitForTimeout(200);
  console.log('AFTER CUSTOM badge:', await page.textContent('[data-cart-count]'));

  // booking
  await page.fill('#bName', 'Marco');
  await page.selectOption('#bPeople', '4');
  await page.click('#bookingForm button[type="submit"]');
  await page.waitForTimeout(300);
  const confirm = await page.textContent('#bookingConfirm');
  console.log('BOOKING:', confirm.replace(/\s+/g, ' ').slice(0, 80));

  // persistence
  await page.reload({ waitUntil: 'networkidle' });
  console.log('PERSISTED badge:', await page.textContent('[data-cart-count]'));

  // copy
  await page.click('.footer .copy-btn');
  await page.waitForTimeout(300);
  console.log('COPY TOAST:', await page.textContent('#toast'));

  // a11y basics
  const a11y = await page.evaluate(() => ({
    h1: document.querySelectorAll('h1').length,
    imgNoAlt: Array.from(document.images).filter((i) => !i.alt).length,
    labels: Array.from(document.querySelectorAll('#bookingForm input, #bookingForm select')).filter((el) => !el.id || !document.querySelector(`label[for="${el.id}"]`)).length,
    lang: document.documentElement.lang
  }));
  console.log('A11Y:', JSON.stringify(a11y));

  console.log('ERRORS', JSON.stringify(errors));
  await browser.close();
})();
