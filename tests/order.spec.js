import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROUTES, expectClean, goto, squash, watchPage } from './helpers.js';

const SOURCE = readFileSync(new URL('./fixtures/up-fda-order-01-10-2026.md', import.meta.url), 'utf8');

/**
 * Turn the supplied order transcript into plain sentences and return the ones
 * that should appear, verbatim, inside the rendered sheet.
 */
function authoritativeLines() {
  const lines = [];
  for (const raw of SOURCE.split('\n')) {
    if (/^---+\s*$/.test(raw)) continue;
    if (/^\s*\|/.test(raw)) continue; // table grid handled separately
    if (/^\s*>/.test(raw)) continue; // reference-transcript note, not the order
    if (/^# UP FDA order/.test(raw)) continue; // document title, not part of the order
    if (/^\*\*Source:|^\*\*Date:|^\*\*Copy forwarded/.test(raw)) continue;
    if (/Signature mark/.test(raw)) continue; // reproduced typographically, not as text
    const cleaned = raw
      .replace(/\*\*|\*|`/g, '')
      .replace(/^>\s?/, '')
      .replace(/^#{1,6}\s+/, '')
      .replace(/^\s*[-*]\s+/, '')
      .replace(/^\s*\d+\.\s+/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleaned) continue;
    lines.push(cleaned);
  }
  return lines;
}

const AUTHORITATIVE = authoritativeLines();

test.describe('Order transcript — verbatim wording and clear provenance', () => {
  for (const lang of ['en', 'hi']) {
    test(`${lang}: sheet wording matches the supplied order, remains English, and notes its limits`, async ({ page }) => {
      const problems = watchPage(page);
      await goto(page, ROUTES.order[lang]);

      await expect(page.locator('html')).toHaveAttribute('lang', lang === 'hi' ? 'hi' : 'en-IN');
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toBeVisible();

      const sheet = page.locator('.order-sheet');
      await expect(sheet).toHaveAttribute('lang', 'en');
      await expect(sheet).toBeVisible();

      // Every sentence and list entry of the supplied order appears in the sheet,
      // without translation or paraphrase, on both language versions of the page.
      const sheetText = squash(await sheet.innerText());
      for (const line of AUTHORITATIVE) {
        expect(sheetText, `sheet should contain: ${line.slice(0, 90)}…`).toContain(line);
      }

      // Spot-check the fixed wording that differs from earlier drafts.
      expect(sheetText).toContain('It is noteworthy that the Hon\'ble Supreme Court');
      expect(sheetText).toContain('“Price to Retail”'.replace(/[“”]/g, '"'));
      expect(sheetText).toContain(
        'All Assistant Commissioners (Drugs), Office of the Divisional Commissioner, Food Safety and Drug Administration, U.P.'
      );
      expect(sheetText).not.toContain('Food Safety and Drug Administration, U.P., Lucknow. All Drug Inspectors');

      // The five prescribed columns survive inside the transcript's format table.
      await expect(sheet.locator('.format-table thead th')).toHaveText([
        'Manufacturer name',
        'Brand name',
        'Generic drug name',
        'PTR: Price to Retail (Hospital)',
        'PTC: Price to Consumer'
      ]);

      // Notice: convenience transcript, signed original prevails, no affiliation.
      const noticeText = squash(await page.locator('.notice-card').innerText());
      if (lang === 'en') {
        expect(noticeText).toContain('A convenience transcript — verify against the signed original');
        expect(noticeText).toContain('the signed original prevails');
        expect(noticeText).toContain('implies no government affiliation');
        expect(noticeText).toContain('not an official Government of Uttar Pradesh publication');
        await expect(page.locator('.notice-card')).toBeVisible();
      } else {
        expect(noticeText).toContain('सुविधा के लिए प्रतिलेख — हस्ताक्षरित मूल से मिलान करें');
        expect(noticeText).toContain('हस्ताक्षरित मूल प्रति ही मान्य होगी');
        expect(noticeText).toContain('सरकार से किसी संबद्धता का दावा नहीं करता');
        expect(noticeText).toContain('आदेश का पाठ अंग्रेज़ी में यथावत दिखाया गया है');
      }

      // Localized chrome on the Hindi order page.
      const pageText = squash(await page.locator('body').innerText());
      const enStrings = ['Open the public record', 'Print the transcript', 'Document record'];
      const hiStrings = ['सार्वजनिक रिकॉर्ड खोलें', 'प्रतिलेख प्रिंट करें', 'दस्तावेज़ विवरण'];
      if (lang === 'hi') {
        for (const value of hiStrings) expect(pageText).toContain(value);
        // The chrome is localized while the English transcript is still present.
        expect(await page.locator('.notice-card').innerText()).not.toContain('A convenience transcript');
      } else {
        for (const value of enStrings) expect(pageText).toContain(value);
      }

      await expectClean(problems, `${lang} order page`);
    });
  }

  test('the print stylesheet keeps only the transcript, clean on A4', async ({ page }) => {
    mkdirSync('test-results', { recursive: true });
    for (const lang of ['en', 'hi']) {
      await goto(page, ROUTES.order[lang]);
      await page.emulateMedia({ media: 'print' });

      // Chrome, navigation, footer and screen-only extras are gone.
      for (const hidden of ['.site-header', '.site-footer', '.order-hero', '.order-toc', '.format-summary', '.order-mapping', '.skip-link']) {
        await expect(page.locator(hidden)).toBeHidden();
      }
      await expect(page.locator('.print-head')).toBeVisible();
      await expect(page.locator('.order-sheet')).toBeVisible();

      // The sheet is no longer a shadowed card but plain printable text.
      const style = await page.locator('.order-sheet').evaluate((el) => {
        const cs = getComputedStyle(el);
        return { border: cs.borderTopWidth, shadow: cs.boxShadow, paddingLeft: cs.paddingLeft };
      });
      expect(parseFloat(style.border)).toBe(0);
      expect(style.shadow).toBe('none');
      expect(parseFloat(style.paddingLeft)).toBe(0);

      // Render an A4 PDF through Chromium's print pipeline and inspect it.
      const pdfPath = join('test-results', `order-${lang}-print.pdf`);
      const buffer = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
      writeFileSync(pdfPath, buffer);
      const info = JSON.parse(
        execFileSync(
          'python3',
          [
            '-c',
            'import json,sys,pymupdf; d=pymupdf.open(sys.argv[1]); print(json.dumps({"pages": len(d), "w": round(d[0].rect.width,1), "h": round(d[0].rect.height,1), "text": " ".join(p.get_text() for p in d)}))',
            pdfPath
          ],
          { encoding: 'utf8' }
        )
      );
      expect(info.pages, `${lang} print PDF pages`).toBeGreaterThanOrEqual(1);
      expect(info.pages, `${lang} print PDF pages`).toBeLessThanOrEqual(5);
      expect(Math.abs(info.w - 595.28)).toBeLessThan(2.5);
      expect(Math.abs(info.h - 841.89)).toBeLessThan(2.5);
      expect(info.text).toContain('ORDER');
      expect(info.text).toContain('Guard file.');
      if (lang === 'en') {
        // Screen-only hero/nav/footer copy must not leak into the printed transcript.
        expect(info.text).not.toContain('The order, in plain reading copy');
        expect(info.text).not.toContain('Switch language');
        expect(info.text).not.toContain('Counter poster');
        expect(info.text).not.toContain('Skip to the order transcript');
      }
      await page.emulateMedia({ media: 'screen' });
    }
  });
});
