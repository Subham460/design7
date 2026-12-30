import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {
  ALL_ROUTES,
  ROUTES,
  VIEWPORTS,
  expectNoHorizontalOverflow,
  goto,
  scrollWhole,
  watchPage
} from './helpers.js';

test.describe('Responsive — no horizontal overflow at any checklist width', () => {
  for (const viewport of VIEWPORTS) {
    test(`${viewport.width}×${viewport.height}: every page stays inside the viewport`, async ({ browser }) => {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      const problems = watchPage(page);
      for (const path of ALL_ROUTES) {
        await page.goto(path, { waitUntil: 'networkidle' });
        await page.evaluate(async () => {
          await document.fonts.ready;
        });
        // Poster fit runs in rAF; give it a beat before measuring.
        if (path.includes('poster')) await page.waitForTimeout(120);
        await expectNoHorizontalOverflow(page, `${path} @ ${viewport.width}px`);
      }
      expect(problems, `console/network problems at ${viewport.width}px`).toEqual([]);
      await context.close();
    });
  }
});

test.describe('Accessibility — axe-core', () => {
  for (const path of ALL_ROUTES) {
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 }
    ]) {
      test(`${path} @ ${viewport.width}px has no axe violations`, async ({ browser }) => {
        const context = await browser.newContext({ viewport });
        const page = await context.newPage();
        await goto(page, path);
        await page.waitForTimeout(400);
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        const summary = results.violations.map(
          (v) => `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`
        );
        expect(summary, `axe violations on ${path}`).toEqual([]);
        await context.close();
      });
    }
  }
});

test.describe('Mobile menu and header breakpoints', () => {
  test('opens with Enter, closes with Escape (focus restored) and closes after a link is chosen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await goto(page, '/');
    const toggle = page.locator('[data-menu-toggle]');
    const menu = page.locator('#mobile-menu');

    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-controls', 'mobile-menu');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveAttribute('aria-label', 'Open menu');
    await expect(menu).toBeHidden();

    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(menu).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toHaveAttribute('aria-label', 'Close menu');
    // Menu links are reachable and the page stays inside the viewport while open.
    await expect(menu.locator('a.mobile-nav__link')).toHaveCount(6);
    await expectNoHorizontalOverflow(page, 'mobile menu open');

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveAttribute('aria-label', 'Open menu');
    await expect(toggle).toBeFocused();

    // Open by mouse and follow an in-page link: the drawer closes and the hash updates.
    await toggle.click();
    await expect(menu).toBeVisible();
    await menu.locator('a[href="#price-list"]').click();
    await expect(menu).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page).toHaveURL(/#price-list$/);
    await expect(page.locator('#price-list')).toBeInViewport();
  });

  test('tablet widths use the drawer; desktop widths use the toolbar nav', async ({ page }) => {
    for (const width of [961, 1024]) {
      await page.setViewportSize({ width, height: 768 });
      await goto(page, '/');
      const toggle = page.locator('[data-menu-toggle]');
      await expect(toggle, `toggle at ${width}`).toBeVisible();
      await expect(page.locator('.toolbar__nav'), `desktop nav at ${width}`).toBeHidden();
      await toggle.click();
      await expect(page.locator('#mobile-menu')).toBeVisible();
      await expectNoHorizontalOverflow(page, `tablet menu at ${width}`);
      await toggle.click();
      await expect(page.locator('#mobile-menu')).toBeHidden();
      await expectNoHorizontalOverflow(page, `tablet closed at ${width}`);
    }
    for (const width of [1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await goto(page, '/');
      await expect(page.locator('[data-menu-toggle]'), `toggle at ${width}`).toBeHidden();
      await expect(page.locator('.toolbar__nav'), `desktop nav at ${width}`).toBeVisible();
      await expect(page.locator('.toolbar__list a')).toHaveCount(6);
      const bar = await page.locator('.toolbar').boundingBox();
      expect(bar.x + bar.width).toBeLessThanOrEqual(width);
    }
  });
});

test.describe('Keyboard, focus, motion and images', () => {
  for (const path of ALL_ROUTES) {
    test(`${path}: skip link, visible focus, one h1 and ordered headings`, async ({ page }) => {
      await goto(page, path);
      const skip = page.locator('a.skip-link');
      await expect(skip).toHaveAttribute('href', '#main');
      await expect(page.locator('main#main')).toHaveCount(1);
      // Parked off-screen until focused.
      const parked = await skip.boundingBox();
      expect(parked.y).toBeLessThan(0);

      await page.keyboard.press('Tab');
      await expect(skip).toBeFocused();
      const shown = await skip.boundingBox();
      expect(shown.y).toBeGreaterThanOrEqual(0);
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#main$/);

      // One h1, and heading levels never skip (h1 → h2 → h3 is fine, h2 → h4 is not).
      const headings = await page.locator('h1,h2,h3,h4,h5,h6').evaluateAll((els) =>
        els.filter((el) => el.getClientRects().length > 0).map((el) => Number(el.tagName.slice(1)))
      );
      expect(headings.filter((level) => level === 1)).toHaveLength(1);
      expect(headings[0]).toBe(1);
      for (let i = 1; i < headings.length; i += 1) {
        expect(headings[i], `heading order around index ${i}: ${headings.join(',')}`).toBeLessThanOrEqual(headings[i - 1] + 1);
      }
    });

    test(`${path}: keyboard focus ring is visible`, async ({ page }) => {
      await goto(page, path);
      // 1st Tab = skip link, 2nd Tab = brand (or first toolbar control).
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const focus = await page.evaluate(() => {
        const el = document.activeElement;
        const cs = getComputedStyle(el);
        return { tag: el.tagName, text: (el.textContent || '').trim().slice(0, 40), outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor };
      });
      expect(focus.tag).not.toBe('BODY');
      expect(focus.outlineStyle).not.toBe('none');
      expect(parseFloat(focus.outlineWidth)).toBeGreaterThan(0);
    });
  }

  test('reduced motion removes smooth scrolling and long animations', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await goto(page, '/');
    const styles = await page.evaluate(() => {
      const hero = getComputedStyle(document.querySelector('.hero__meta'));
      const button = getComputedStyle(document.querySelector('.btn--brand'));
      return {
        scroll: getComputedStyle(document.documentElement).scrollBehavior,
        heroDuration: hero.animationDuration,
        heroDelay: hero.animationDelay,
        buttonTransition: button.transitionDuration
      };
    });
    expect(styles.scroll).toBe('auto');
    const seconds = (value) => (String(value).endsWith('ms') ? parseFloat(value) / 1000 : parseFloat(value));
    expect(seconds(styles.heroDuration)).toBeLessThanOrEqual(0.001);
    expect(seconds(styles.heroDelay)).toBeLessThanOrEqual(0.001);
    expect(seconds(styles.buttonTransition)).toBeLessThanOrEqual(0.001);
    await context.close();
  });

  test('lazy images load when scrolled into view, with alt text and no layout shift placeholders', async ({ page }) => {
    await goto(page, '/');
    const before = await page.locator('img').evaluateAll((imgs) =>
      imgs.map((img) => ({ src: img.getAttribute('src'), loading: img.getAttribute('loading'), decoding: img.getAttribute('decoding'), alt: img.getAttribute('alt'), width: img.getAttribute('width'), height: img.getAttribute('height') }))
    );
    expect(before.length).toBeGreaterThanOrEqual(4);
    for (const img of before) {
      expect(img.alt, `alt on ${img.src}`).toBeTruthy();
      expect(img.width, `width attr on ${img.src}`).toBeTruthy();
      expect(img.height, `height attr on ${img.src}`).toBeTruthy();
    }
    const lazy = before.filter((img) => img.loading === 'lazy');
    expect(lazy.length, 'below-the-fold images are lazy').toBeGreaterThanOrEqual(4);
    expect(lazy.length, 'every image on the record page is below the fold').toBe(before.length);
    for (const img of lazy) expect(img.decoding).toBe('async');

    await scrollWhole(page);
    const loaded = await page.locator('img').evaluateAll((imgs) =>
      imgs.map((img) => ({ src: img.getAttribute('src'), complete: img.complete, naturalWidth: img.naturalWidth }))
    );
    for (const img of loaded) {
      expect(img.naturalWidth, `${img.src} should have decoded`).toBeGreaterThan(0);
      expect(img.complete).toBe(true);
    }
  });

  test('self-hosted fonts load, including Devanagari for Hindi', async ({ page }) => {
    await goto(page, '/');
    const english = await page.evaluate(() => ({
      excalifont: document.fonts.check('16px "Excalifont"'),
      assistant: document.fonts.check('16px "Assistant"'),
      kalam: document.fonts.check('16px "Kalam"'),
      noto: document.fonts.check('16px "Noto Sans Devanagari"'),
      faces: Array.from(document.fonts).map((f) => `${f.family}:${f.status}`),
      files: performance.getEntriesByType('resource').filter((r) => /\.woff2(\?|$)/.test(r.name)).map((r) => new URL(r.name).pathname)
    }));
    expect(english.excalifont).toBe(true);
    expect(english.assistant).toBe(true);
    // English pages do not need to download Devanagari faces.
    expect(english.files.every((p) => p.startsWith('/assets/fonts/'))).toBe(true);
    expect(english.files.some((p) => p.endsWith('excalifont-latin.woff2'))).toBe(true);

    await goto(page, ROUTES.record.hi);
    const hindi = await page.evaluate(() => ({
      kalam: document.fonts.check('16px "Kalam"'),
      noto: document.fonts.check('16px "Noto Sans Devanagari"'),
      assistant: document.fonts.check('16px "Assistant"'),
      files: performance.getEntriesByType('resource').filter((r) => /\.woff2(\?|$)/.test(r.name)).map((r) => new URL(r.name).pathname)
    }));
    expect(hindi.kalam).toBe(true);
    expect(hindi.noto).toBe(true);
    expect(hindi.assistant).toBe(true);
    expect(hindi.files.some((p) => p.endsWith('noto-sans-devanagari.woff2'))).toBe(true);
    expect(hindi.files.some((p) => p.endsWith('kalam-regular.woff2'))).toBe(true);
  });
});
