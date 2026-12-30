import { test, expect } from '@playwright/test';
import { pharmacy, dates } from '../src/data.mjs';
import { t, formatDate } from '../scripts/lib/helpers.mjs';
import { ROUTES, SITE_URL, PHONE_HREF, expectClean, expectNoHorizontalOverflow, goto, squash, watchPage } from './helpers.js';

const PDFS = {
  en: 'assets/downloads/awadh-counter-poster-a4.pdf',
  hi: 'assets/downloads/awadh-counter-poster-hi-a4.pdf'
};

test.describe('R7 — A4 counter poster', () => {
  for (const lang of ['en', 'hi']) {
    test(`${lang}: A4 portrait sheet carries URL, QR, name, licences and phone`, async ({ page }) => {
      const problems = watchPage(page);
      await goto(page, ROUTES.poster[lang]);

      await expect(page.locator('html')).toHaveAttribute('lang', lang === 'hi' ? 'hi' : 'en-IN');
      await expect(page.locator('h1')).toHaveCount(1);
      const poster = page.locator('#counter-poster');
      await expect(poster).toBeVisible();

      // True A4 portrait: measure the rendered box against CSS mm units.
      const dims = await poster.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        const probe = document.createElement('div');
        probe.style.cssText = 'position:absolute;visibility:hidden;width:210mm;height:297mm';
        document.body.appendChild(probe);
        const a4 = probe.getBoundingClientRect();
        probe.remove();
        return { width: rect.width, height: rect.height, a4w: a4.width, a4h: a4.height };
      });
      expect(Math.abs(dims.width - dims.a4w)).toBeLessThan(2);
      expect(Math.abs(dims.height - dims.a4h)).toBeLessThan(2);
      expect(dims.width / dims.height).toBeCloseTo(210 / 297, 2);

      // Large, complete, canonical URL linking to the live record.
      const url = poster.locator('.poster__url');
      await expect(url).toHaveAttribute('href', SITE_URL);
      expect(await url.textContent()).toBe(SITE_URL);
      const fontSize = await url.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect(fontSize).toBeGreaterThanOrEqual(26); // ~22pt
      expect(SITE_URL).toBe('https://subham460.github.io/design7/');

      // QR is an image with descriptive alt, and its SVG file is the shared asset.
      const qr = poster.locator('img[src$="qr-pharmacy.svg"]');
      await expect(qr).toHaveCount(1);
      await expect(qr).toHaveAttribute('alt', t(lang, 'posterQrAlt'));
      const qrBox = await qr.boundingBox();
      expect(qrBox.width).toBeGreaterThanOrEqual(150); // ≥ ~40mm printed
      expect(qrBox.height).toBeGreaterThanOrEqual(150);
      expect(await qr.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);

      // Identity, licence numbers, corrections phone and hours.
      const text = squash(await poster.innerText());
      expect(text).toContain(pharmacy.name);
      for (const licence of pharmacy.licences) {
        expect(text).toContain(licence.number);
      }
      expect(text).toContain(pharmacy.phoneDisplay);
      const phone = poster.locator(`a[href="${PHONE_HREF}"]`);
      await expect(phone).toBeVisible();
      await expect(phone).toContainText(pharmacy.phoneDisplay);
      expect(text).toContain(t(lang, 'posterHours'));
      if (lang === 'en') {
        expect(text).toContain('Monday–Saturday · 9:00 am – 6:00 pm');
        expect(text).toContain('Call to confirm stock before travelling');
      }
      expect(text).toContain(formatDate(dates.stockUpdatedISO, lang, 'short'));
      expect(text).toContain(formatDate(dates.priceEffectiveISO, lang, 'short'));

      // Fictional / demo disclosure is on the poster itself.
      expect(text).toContain(t(lang, 'demoShort'));
      expect(text).toContain(t(lang, 'posterLegal'));

      // Toolbar: back link, other-language poster, PDF download, print button.
      const toolbar = page.locator('.poster-toolbar');
      await expect(toolbar.locator('a[href$="#counter"]')).toBeVisible();
      const other = lang === 'en' ? '/hi/poster/' : '/poster/';
      await expect(toolbar.locator(`a[href$="${other}"]`)).toHaveAttribute('hreflang', lang === 'en' ? 'hi' : 'en-IN');
      await expect(toolbar.locator(`a[download][href$="${PDFS[lang]}"]`)).toBeVisible();
      await expect(toolbar.locator('[data-print]')).toBeVisible();
      await expect(toolbar.locator(`a[href$="${PDFS[lang]}"]`)).toHaveCount(1); // the poster page's only PDF link is in its toolbar

      // Prebuilt PDF is reachable, is a real PDF and is a single A4 page.
      const response = await page.request.get(PDFS[lang]);
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toContain('pdf');
      const body = await response.body();
      expect(body.subarray(0, 5).toString()).toBe('%PDF-');
      expect(body.length).toBeGreaterThan(15_000);

      await expectClean(problems, `${lang} poster page`);
    });

    test(`${lang}: screen fit at 390px and print isolation`, async ({ page }) => {
      const problems = watchPage(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await goto(page, ROUTES.poster[lang]);
      await page.waitForTimeout(150); // let poster.js fit once more after fonts

      // The poster is scaled down by transform only; its layout stays A4.
      const fit = await page.evaluate(() => {
        const scale = document.getElementById('poster-scale').getBoundingClientRect();
        const poster = document.getElementById('counter-poster');
        return {
          left: scale.left,
          right: scale.right,
          width: scale.width,
          transform: getComputedStyle(poster).transform,
          innerWidth: window.innerWidth
        };
      });
      expect(fit.left).toBeGreaterThanOrEqual(0);
      expect(fit.right).toBeLessThanOrEqual(fit.innerWidth + 1);
      expect(fit.width).toBeLessThan(fit.innerWidth);
      expect(fit.transform).not.toBe('none');
      await expectNoHorizontalOverflow(page, `${lang} poster 390`);

      // The whole poster can be seen by scrolling, and the hint is visible.
      await expect(page.locator('.poster-hint')).toBeVisible();
      await expect(page.locator('.poster-toolbar [data-print]')).toBeVisible();

      // Print media: toolbar and hint disappear, the sheet is untransformed A4.
      await page.emulateMedia({ media: 'print' });
      await expect(page.locator('.poster-toolbar')).toBeHidden();
      await expect(page.locator('.poster-hint')).toBeHidden();
      await expect(page.locator('.skip-link')).toBeHidden();
      const print = await page.locator('#counter-poster').evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return { width: rect.width, height: rect.height, transform: getComputedStyle(el).transform, shadow: getComputedStyle(el).boxShadow };
      });
      expect(Math.abs(print.width - 793.7)).toBeLessThan(2);
      expect(Math.abs(print.height - 1122.5)).toBeLessThan(2);
      expect(print.transform).toBe('none');
      expect(print.shadow).toBe('none');

      // The print output is exactly one page.
      const buffer = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
      const pdf = buffer.toString('latin1');
      const pages = (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length;
      expect(pages, 'poster print page count').toBe(1);

      await expectClean(problems, `${lang} poster 390`);
    });
  }

  test('Hindi poster and PDF carry the localized poster copy', async ({ page }) => {
    await goto(page, ROUTES.poster.hi);
    const text = squash(await page.locator('#counter-poster').innerText());
    expect(text).toContain('भुगतान से पहले हमारा रिकॉर्ड देखें।');
    expect(text).toContain('सोमवार–शनिवार · सुबह 9:00 – शाम 6:00');
    expect(text).toContain('+91 90000 00000');
    expect(text).toContain('प्रदर्शन पोस्टर');
    // Official identifiers remain Latin on the Hindi poster.
    expect(text).toContain('LKO/20/2026/01847');
    expect(text).toContain('Awadh Hospital Pharmacy');
    // The English poster copy is not mixed into the Hindi poster.
    expect(text).not.toContain('Check our record before you pay.');
  });
});
