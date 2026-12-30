import { expect } from '@playwright/test';

export const SITE_URL = 'https://subham460.github.io/design7/';
export const PHONE_DISPLAY = '+91 90000 00000';
export const PHONE_HREF = 'tel:+919000000000';
export const ADDRESS =
  'Shop No. G-04, Ground Floor, Awadh Multispeciality Hospital, Sector 14, Gomti Nagar, Lucknow, Uttar Pradesh 226010';

export const ROUTES = {
  record: { en: '/', hi: '/hi/' },
  order: { en: '/order/', hi: '/hi/order/' },
  poster: { en: '/poster/', hi: '/hi/poster/' }
};

export const ALL_ROUTES = Object.values(ROUTES).flatMap((pair) => [pair.en, pair.hi]);

/** Arrays of viewports from the acceptance checklist. */
export const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 961, height: 700 },
  { width: 820, height: 900 },
  { width: 768, height: 900 },
  { width: 600, height: 800 },
  { width: 390, height: 844 },
  { width: 360, height: 740 },
  { width: 320, height: 640 }
];

/**
 * Collect console errors, uncaught page errors, failed requests and HTTP >= 400
 * responses while a test works with a page. Returns the live array.
 */
export function watchPage(page) {
  const problems = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  page.on('requestfailed', (request) => {
    const failure = request.failure();
    // Aborted navigations happen when a test clicks a link mid-load; ignore those.
    if (failure && !/ERR_ABORTED/.test(failure.errorText)) {
      problems.push(`requestfailed: ${request.url()} (${failure.errorText})`);
    }
  });
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`HTTP ${response.status()}: ${response.url()}`);
  });
  return problems;
}

/** In-flight requests from another origin (data: URIs are allowed). */
export function watchExternal(page) {
  const external = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith('http://127.0.0.1:4173/') && !url.startsWith('data:')) external.push(url);
  });
  return external;
}

export async function goto(page, path) {
  await page.goto(path, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

/** Scroll through the whole page so lazy images load, then return to the top. */
export async function scrollWhole(page) {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await page.waitForTimeout(350);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
}

/** Fail if any visible element sticks out horizontally past the viewport. */
export async function expectNoHorizontalOverflow(page, label = '') {
  const result = await page.evaluate(() => {
    const doc = document.documentElement;
    const width = doc.clientWidth;
    const offenders = [];
    if (doc.scrollWidth > width + 1) {
      offenders.push(`document scrollWidth ${doc.scrollWidth} > clientWidth ${width}`);
    }
    for (const el of document.querySelectorAll('body *')) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      // Elements inside a display:none/hidden ancestor are skipped by the rect check
      // (their rect is 0). The skip link parks itself off-screen vertically only.
      if (el.closest('.skip-link')) continue;
      // Content inside a deliberately scrollable region (for example the wide
      // order-format table on a phone) may be wider than the viewport. The page
      // itself must not scroll sideways, and the region stays inside the viewport.
      let scrollable = false;
      for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        const ox = getComputedStyle(parent).overflowX;
        if (ox === 'auto' || ox === 'scroll') {
          scrollable = true;
          break;
        }
      }
      if (scrollable) continue;
      if (rect.right > width + 1 || rect.left < -1) {
        const id = el.id ? `#${el.id}` : '';
        const cls = typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).join('.')}` : '';
        offenders.push(`${el.tagName.toLowerCase()}${id}${cls} [${rect.left.toFixed(1)}, ${rect.right.toFixed(1)}] viewport ${width}`);
      }
    }
    return { width, scrollWidth: doc.scrollWidth, offenders: offenders.slice(0, 12) };
  });
  expect(result.scrollWidth, `${label}: document scrollWidth`).toBeLessThanOrEqual(result.width + 1);
  expect(result.offenders, `${label}: elements outside the viewport`).toEqual([]);
}

/** Return visible text with runs of whitespace collapsed. */
export function squash(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function expectClean(problems, label = '') {
  expect(problems, `${label}: console/network problems`).toEqual([]);
}
