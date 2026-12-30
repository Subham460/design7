import { test, expect } from '@playwright/test';
import { pharmacy, pharmacists, stock, prices, counts, dates } from '../src/data.mjs';
import { t, formatDate, money } from '../scripts/lib/helpers.mjs';
import {
  ADDRESS,
  PHONE_DISPLAY,
  PHONE_HREF,
  ROUTES,
  expectClean,
  expectNoHorizontalOverflow,
  goto,
  squash,
  watchPage
} from './helpers.js';

const LANGS = ['en', 'hi'];

test.describe('R2 — identity in the first viewport', () => {
  for (const lang of LANGS) {
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 }
    ]) {
      test(`${lang} ${viewport.width}×${viewport.height}`, async ({ page }) => {
        const problems = watchPage(page);
        await page.setViewportSize(viewport);
        await goto(page, ROUTES.record[lang]);

        const h1 = page.locator('h1');
        await expect(h1).toHaveCount(1);
        await expect(h1).toHaveText(pharmacy.name);
        await expect(h1).toBeVisible();

        const identity = page.locator('#identity');
        await expect(identity).toBeVisible();
        const text = squash(await identity.innerText());
        expect(text).toContain(pharmacy.name);
        expect(text).toContain(pharmacy.holder);
        for (const licence of pharmacy.licences) {
          expect(text).toContain(licence.form);
          expect(text).toContain(licence.number);
        }
        expect(text).toContain(ADDRESS);

        // The whole identity card, not just its first line, sits inside the fold.
        const box = await identity.boundingBox();
        expect(box).not.toBeNull();
        expect(box.y).toBeGreaterThan(0);
        expect(box.y + box.height, 'identity card bottom inside first viewport').toBeLessThanOrEqual(viewport.height);
        await expect(identity).toBeInViewport({ ratio: 1 });

        // The demo disclosure is near the top, also inside the fold.
        const demo = page.locator('.hero .sticker--demo');
        await expect(demo).toBeVisible();
        await expect(demo).toContainText(lang === 'en' ? /sample data/i : /नमूना डेटा/);
        const demoBox = await demo.boundingBox();
        expect(demoBox.y + demoBox.height).toBeLessThanOrEqual(viewport.height);

        // One header landmark, one main, one visible h1.
        await expect(page.locator('header.site-header')).toHaveCount(1);
        await expect(page.locator('main#main')).toHaveCount(1);
        await expect(page.locator('h1:visible')).toHaveCount(1);

        await expectNoHorizontalOverflow(page, `${lang} record first fold`);
        expect(problems).toEqual([]);
      });
    }
  }
});

test.describe('R4/R5 — weekly stock is complete, dated and filterable', () => {
  for (const lang of LANGS) {
    test(`${lang}: 28 items with 20 in / 6 low / 2 out and exact dates`, async ({ page }) => {
      await goto(page, ROUTES.record[lang]);
      const section = page.locator('#stock');

      const rows = section.locator('tbody tr[data-stock-row]');
      await expect(rows).toHaveCount(counts.stock);
      expect(await rows.count()).toBe(28);
      const statuses = await rows.evaluateAll((els) => els.map((el) => el.getAttribute('data-status')));
      expect(statuses.filter((s) => s === 'in')).toHaveLength(20);
      expect(statuses.filter((s) => s === 'low')).toHaveLength(6);
      expect(statuses.filter((s) => s === 'out')).toHaveLength(2);

      // Row content and text statuses (never colour-only).
      const inRow = rows.nth(0);
      await expect(inRow).toContainText(stock[0].name);
      await expect(inRow).toContainText(t(lang, 'statusIn'));
      const outRow = rows.filter({ hasText: 'Pulse oximeter' });
      await expect(outRow).toContainText(t(lang, 'statusOut'));
      await expect(rows.filter({ hasText: 'Digital thermometer' })).toContainText(t(lang, 'statusIn'));
      const lowRow = rows.filter({ hasText: 'Ondansetron 4 mg' });
      await expect(lowRow).toContainText(t(lang, 'statusLow'));

      // Dates come from the data file.
      const updated = formatDate(dates.stockUpdatedISO, lang, 'long');
      const next = formatDate(dates.stockNextISO, lang, 'long');
      const stockText = squash(await section.innerText());
      expect(stockText).toContain(updated);
      expect(stockText).toContain(next);
      if (lang === 'en') {
        expect(stockText).toContain('Monday, 28 December 2026');
        expect(stockText).toContain('Monday, 4 January 2027');
      } else {
        expect(stockText).toContain('सोमवार, 28 दिसंबर 2026');
        expect(stockText).toContain('सोमवार, 4 जनवरी 2027');
      }

      // Indicative notice sits with the phone number next to the list.
      const notice = section.locator('.callout');
      await expect(notice).toContainText(t(lang, 'indicativeNotice'));
      await expect(notice).toContainText(PHONE_DISPLAY);
      await expect(notice.locator(`a[href="${PHONE_HREF}"]`)).toBeVisible();
      if (lang === 'en') expect(stockText).toContain('indicative — please call to confirm');

      // Caption + column headers with scopes.
      await expect(section.locator('table caption')).toContainText(updated);
      await expect(section.locator('thead th[scope="col"]')).toHaveCount(4);

      // Static content: nothing is behind a tab or disclosure.
      await expect(rows.nth(0)).toBeVisible();
      await expect(rows.nth(27)).toBeAttached();
    });

    test(`${lang}: search, status filters, counts and empty state`, async ({ page }) => {
      await goto(page, ROUTES.record[lang]);
      const rows = page.locator('table[data-stock-table] tbody tr[data-stock-row]');
      const visibleRows = page.locator('table[data-stock-table] tbody tr[data-stock-row]:visible');
      const count = page.locator('#stock-count');
      const empty = page.locator('#stock-empty');

      await expect(visibleRows).toHaveCount(28);
      const fmt = (shown) => t(lang, 'stockCount', { shown, total: 28 });
      await expect(count).toHaveText(fmt(28));
      await expect(empty).toBeHidden();

      // Status filters.
      await page.locator('[data-stock-filter="low"]').click();
      await expect(visibleRows).toHaveCount(6);
      await expect(count).toHaveText(fmt(6));
      await expect(page.locator('[data-stock-filter="low"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('[data-stock-filter="all"]')).toHaveAttribute('aria-pressed', 'false');

      await page.locator('[data-stock-filter="out"]').click();
      await expect(visibleRows).toHaveCount(2);
      await expect(count).toHaveText(fmt(2));
      for (const name of ['Pulse oximeter', 'Iron + Folic Acid']) {
        await expect(rows.filter({ hasText: name })).toBeVisible();
      }

      await page.locator('[data-stock-filter="in"]').click();
      await expect(visibleRows).toHaveCount(20);

      // Search combines with the active status filter.
      await page.locator('[data-stock-filter="all"]').click();
      await page.locator('[data-stock-search]').fill('insulin');
      await expect(visibleRows).toHaveCount(1);
      await expect(visibleRows.first()).toContainText('Insulin glargine');
      await expect(count).toHaveText(fmt(1));

      await page.locator('[data-stock-search]').fill('zzzz-no-such-item');
      await expect(visibleRows).toHaveCount(0);
      await expect(empty).toBeVisible();
      await expect(empty).toContainText(t(lang, 'stockEmptyTitle'));
      await expect(count).toHaveText(fmt(0));
      await expect(page.locator('[data-stock-table]').locator('..')).toBeHidden();

      // Clear restores the full list and the All state.
      await page.locator('[data-stock-clear]').click();
      await expect(visibleRows).toHaveCount(28);
      await expect(empty).toBeHidden();
      await expect(count).toHaveText(fmt(28));
      await expect(page.locator('[data-stock-search]')).toHaveValue('');
      await expect(page.locator('[data-stock-filter="all"]')).toHaveAttribute('aria-pressed', 'true');
    });
  }
});

test.describe('R6 — hospital price list, exact columns and INR formatting', () => {
  for (const lang of LANGS) {
    test(`${lang}: 20 rows, exact headers, definitions, effective date, search`, async ({ page }) => {
      await goto(page, ROUTES.record[lang]);
      const section = page.locator('#price-list');
      const table = section.locator('table[data-price-table]');
      const rows = table.locator('tbody tr[data-price-row]');

      await expect(rows).toHaveCount(counts.prices);
      expect(await rows.count()).toBe(20);

      const expectedHeaders = [
        t(lang, 'priceColManufacturer'),
        t(lang, 'priceColBrand'),
        t(lang, 'priceColGeneric'),
        t(lang, 'priceColPtr'),
        t(lang, 'priceColPtc')
      ];
      await expect(table.locator('thead th[scope="col"]')).toHaveText(expectedHeaders);
      if (lang === 'en') {
        expect(expectedHeaders).toEqual([
          'Manufacturer name',
          'Brand name',
          'Generic drug name',
          'PTR: Price to Retail (Hospital)',
          'PTC: Price to Consumer'
        ]);
      }

      // Caption and definitions.
      const effective = formatDate(dates.priceEffectiveISO, lang, 'long');
      await expect(table.locator('caption')).toContainText(effective);
      const sectionText = squash(await section.innerText());
      expect(sectionText).toContain(effective);
      expect(sectionText).toContain(t(lang, 'ptrTitle'));
      expect(sectionText).toContain(t(lang, 'ptcTitle'));
      expect(sectionText).toContain(t(lang, 'ptrDefinition'));
      expect(sectionText).toContain(t(lang, 'ptcDefinition'));

      // Data cells match the single source of truth; INR with two decimals.
      const first = rows.nth(0);
      await expect(first).toContainText(prices[0].manufacturer);
      await expect(first).toContainText(prices[0].brand);
      await expect(first).toContainText(prices[0].generic);
      const priceTexts = await table.locator('.price-value').allInnerTexts();
      expect(priceTexts).toHaveLength(40);
      for (const value of priceTexts) {
        expect(value).toMatch(/^₹[\d,]+\.\d{2}$/);
      }
      expect(priceTexts[0]).toBe(money(prices[0].ptr));
      expect(priceTexts[1]).toBe(money(prices[0].ptc));
      expect(priceTexts[0]).toBe('₹22.40');
      expect(priceTexts).toContain('₹690.00');

      // Latin official identifiers stay Latin in Hindi too.
      const rowText = squash(await rows.nth(0).innerText());
      expect(rowText).toContain('Arogya Labs Pvt. Ltd.');
      expect(rowText).toContain('Arogya-P 650');
      expect(rowText).toContain('Paracetamol 650 mg tablet');

      // Search + count + empty state.
      const visible = table.locator('tbody tr[data-price-row]:visible');
      const count = page.locator('#price-count');
      const fmt = (shown) => t(lang, 'priceCount', { shown, total: 20 });
      await expect(count).toHaveText(fmt(20));

      await page.locator('[data-price-search]').fill('Kashi');
      await expect(visible).toHaveCount(3);
      await expect(count).toHaveText(fmt(3));

      await page.locator('[data-price-search]').fill('Ganga Therapeutics');
      await expect(visible).toHaveCount(2);
      await expect(visible.nth(0)).toContainText('Ganga-Pant 40');

      await page.locator('[data-price-search]').fill('zzzz-no-such-medicine');
      await expect(visible).toHaveCount(0);
      await expect(page.locator('#price-empty')).toBeVisible();
      await expect(count).toHaveText(fmt(0));

      await page.locator('[data-price-clear]').click();
      await expect(visible).toHaveCount(20);
      await expect(page.locator('#price-empty')).toBeHidden();
      await expect(page.locator('[data-price-search]')).toHaveValue('');
    });

    test(`${lang}: mobile price cards use real DOM labels`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await goto(page, ROUTES.record[lang]);
      const table = page.locator('table[data-price-table]');
      const labelsExpected = [
        t(lang, 'priceColManufacturer'),
        t(lang, 'priceColBrand'),
        t(lang, 'priceColGeneric'),
        t(lang, 'priceColPtr'),
        t(lang, 'priceColPtc')
      ];
      // Labels exist as real spans in every row, whether or not CSS shows them.
      await expect(table.locator('tbody tr[data-price-row]').first().locator('.m-label')).toHaveCount(5);
      expect(await table.locator('tbody .m-label').count()).toBe(100);
      const labels = table.locator('tbody tr[data-price-row]').first().locator('.m-label');
      await expect(labels).toHaveText(labelsExpected);
      for (let i = 0; i < 5; i += 1) {
        await expect(labels.nth(i)).toBeVisible();
      }
      // Headers themselves stay in the DOM for assistive tech and print.
      await expect(table.locator('thead th[scope="col"]')).toHaveText(labelsExpected);
      // First card is not truncated and fits the viewport.
      const firstRow = table.locator('tbody tr[data-price-row]').first();
      await expect(firstRow).toContainText('₹22.40');
      await expect(firstRow).toContainText('₹26.00');
      const box = await firstRow.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
      await expectNoHorizontalOverflow(page, `${lang} price cards`);
    });
  }
});

test.describe('R3 — pharmacists', () => {
  for (const lang of LANGS) {
    test(`${lang}: every pharmacist, registration, consent date, photo alt and illustrative note`, async ({ page }) => {
      await goto(page, ROUTES.record[lang]);
      const section = page.locator('#pharmacists');
      const cards = section.locator('article.pharmacist-card');
      await expect(cards).toHaveCount(pharmacists.length);

      for (let i = 0; i < pharmacists.length; i += 1) {
        const person = pharmacists[i];
        const card = cards.nth(i);
        await expect(card.locator('h3')).toHaveText(person.name);
        await expect(card).toContainText(t(lang, person.roleKey));
        await expect(card).toContainText(person.registration);
        await expect(card).toContainText(
          t(lang, 'consentOn', { date: formatDate(person.consentISO, lang, 'medium') })
        );
        const photo = card.locator('img');
        await photo.scrollIntoViewIfNeeded();
        const alt = await photo.getAttribute('alt');
        expect(alt).toBe(t(lang, 'pharmacistAlt', { name: person.name, role: t(lang, person.roleKey) }));
        expect(alt).toContain(person.name);
        expect(alt).not.toBe('');
        expect(await photo.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
        expect(await photo.getAttribute('loading')).toBe('lazy');
        expect(await photo.getAttribute('width')).toBe('640');
        expect(await photo.getAttribute('height')).toBe('800');
        expect(await photo.getAttribute('src')).toContain(person.photo);
      }

      // Licensed stock photographs are labelled illustrative, and the people are fictional.
      const text = squash(await section.innerText());
      if (lang === 'en') {
        expect(text).toContain('licensed stock images');
        expect(text).toContain('fictional sample data');
        expect(text).toMatch(/not depicting the named person/);
      } else {
        expect(text).toContain('स्टॉक इमेज');
        expect(text).toContain('काल्पनिक नमूना डेटा');
        expect(text).toContain('नामित व्यक्ति को नहीं दिखातीं');
      }
    });
  }
});

test.describe('R7/R8/R9 — poster teaser, corrections and disclosures', () => {
  for (const lang of LANGS) {
    test(`${lang}: QR target, poster PDFs, corrections phone and hours, demo disclosures`, async ({ page }) => {
      const problems = watchPage(page);
      await goto(page, ROUTES.record[lang]);

      // Poster teaser: live URL, QR image, print view, PDF download.
      const counter = page.locator('#counter');
      await expect(counter).toContainText('https://subham460.github.io/design7/');
      await expect(counter.locator('a[href$="poster/"]').first()).toBeVisible();
      const qr = counter.locator('img[src$="qr-pharmacy.svg"]');
      await expect(qr).toHaveAttribute('alt', t(lang, 'posterQrAlt'));
      const pdfHref = lang === 'en' ? 'assets/downloads/awadh-counter-poster-a4.pdf' : 'assets/downloads/awadh-counter-poster-hi-a4.pdf';
      await expect(counter.locator(`a[href$="${pdfHref}"]`)).toBeVisible();

      // Corrections: tappable phone and opening hours, visible + in footer + by the stock notice.
      const telLinks = page.locator(`a[href="${PHONE_HREF}"]:visible`);
      expect(await telLinks.count()).toBeGreaterThanOrEqual(4);
      const corrections = page.locator('#corrections');
      await expect(corrections).toContainText(PHONE_DISPLAY);
      await expect(corrections.locator(`a[href="${PHONE_HREF}"]`).first()).toBeVisible();
      await expect(corrections).toContainText(t(lang, 'correctionsHours'));
      if (lang === 'en') expect(squash(await corrections.innerText())).toContain('Monday–Saturday · 9:00 am – 6:00 pm');
      await expect(corrections.locator(`a[href="mailto:${pharmacy.email}"]`)).toBeVisible();

      const stockCall = page.locator('#stock .callout');
      await expect(stockCall.locator(`a[href="${PHONE_HREF}"]`)).toBeVisible();
      await expect(stockCall).toContainText(PHONE_DISPLAY);

      // Footer: phone, hours, placeholders, fictional disclosure, no affiliation.
      const footer = page.locator('footer.site-footer');
      await expect(footer.locator(`a[href="${PHONE_HREF}"]`).first()).toBeVisible();
      await expect(footer).toContainText(PHONE_DISPLAY);
      await expect(footer).toContainText(t(lang, 'correctionsHours'));
      const footerText = squash(await footer.innerText());
      for (const placeholder of [PHONE_DISPLAY, 'records@awadhpharmacy.in', 'wa.me/919000000000']) {
        expect(footerText).toContain(placeholder);
      }
      if (lang === 'en') {
        expect(footerText).toContain('fictional pharmacy');
        expect(footerText).toContain('Not affiliated with the Government of Uttar Pradesh');
        expect(footerText).toContain('licensed stock images');
      } else {
        expect(footerText).toContain('काल्पनिक फार्मेसी');
        expect(footerText).toContain('उत्तर प्रदेश सरकार से किसी प्रकार का संबंध नहीं');
        expect(footerText).toContain('लाइसेंस प्राप्त स्टॉक इमेज');
      }

      // WhatsApp placeholder is documented in the footer text; no live chat widget is embedded.
      expect(await page.locator('a[href*="wa.me"]').count()).toBe(0);
      // No government emblem/logo images: only our mark, QR, two photos and the poster preview.
      const srcs = await page.locator('main img, footer img, header img').evaluateAll((imgs) => imgs.map((img) => img.getAttribute('src')));
      for (const src of srcs) {
        expect(src, `unexpected image ${src}`).toMatch(/assets\/img\/(favicon\.svg|qr-pharmacy\.svg|pharmacist-(ananya|rohan)\.webp|poster-preview-(en|hi)\.webp)$/);
      }

      expect(problems).toEqual([]);
    });
  }

  test('derived counts on the page match the source data', async ({ page }) => {
    await goto(page, ROUTES.record.en);
    await expect(page.locator('.stat__value')).toHaveText(['02', '28', '20', 'None']);
    await expect(page.locator('.stat').filter({ hasText: 'Logins needed' })).toContainText('None');
  });
});
