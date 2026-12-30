import { test, expect } from '@playwright/test';
import { ALL_ROUTES, ROUTES, SITE_URL, goto, scrollWhole, watchExternal, watchPage } from './helpers.js';

const ORIGIN = 'http://127.0.0.1:4173';
const CANONICAL = {
  '/': SITE_URL,
  '/hi/': `${SITE_URL}hi/`,
  '/order/': `${SITE_URL}order/`,
  '/hi/order/': `${SITE_URL}hi/order/`,
  '/poster/': `${SITE_URL}poster/`,
  '/hi/poster/': `${SITE_URL}hi/poster/`
};

/** Map a page's absolute canonical URL back onto the locally served path. */
function localTarget(href, pageUrl) {
  const url = new URL(href, pageUrl);
  if (url.origin === ORIGIN) return { path: url.pathname + url.search, hash: url.hash, external: false };
  if (url.href.startsWith(SITE_URL)) {
    const rest = url.href.slice(SITE_URL.length);
    const [path, hash = ''] = rest.split('#');
    return { path: `/${path}`, hash: hash ? `#${hash}` : '', external: true };
  }
  if (url.protocol === 'http:' || url.protocol === 'https:') return { external: true, foreign: true, href: url.href };
  return { protocol: url.protocol, href: url.href };
}

test.describe('Document metadata', () => {
  for (const path of ALL_ROUTES) {
    test(`${path}: canonical, hreflang pair, localized title and description`, async ({ page }) => {
      await goto(page, path);
      const head = await page.evaluate(() => ({
        lang: document.documentElement.lang,
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.content || '',
        canonical: document.querySelector('link[rel="canonical"]')?.href,
        alternates: Object.fromEntries(
          Array.from(document.querySelectorAll('link[rel="alternate"][hreflang]')).map((link) => [link.getAttribute('hreflang'), link.href])
        ),
        viewport: document.querySelector('meta[name="viewport"]')?.content
      }));

      expect(head.canonical).toBe(CANONICAL[path]);
      const enPath = path.startsWith('/hi/') ? path.slice(4) : path.slice(1);
      const hiPath = path.startsWith('/hi/') ? path.slice(1) : `hi/${path.slice(1)}`;
      const pair = [`${SITE_URL}${enPath}`, `${SITE_URL}${hiPath}`];
      expect(head.alternates).toEqual({
        'en-IN': pair[0],
        hi: pair[1],
        'x-default': pair[0]
      });
      expect(head.lang).toBe(path.startsWith('/hi/') ? 'hi' : 'en-IN');
      expect(head.title.length).toBeGreaterThan(15);
      expect(head.description.length).toBeGreaterThan(60);
      expect(head.viewport).toBe('width=device-width, initial-scale=1');
    });
  }

  test('English and Hindi titles/descriptions are genuinely localized', async ({ page }) => {
    const read = async (path) => {
      await goto(page, path);
      return page.evaluate(() => ({ title: document.title, description: document.querySelector('meta[name="description"]').content }));
    };
    const pairs = [
      ['/', '/hi/', /Awadh Hospital Pharmacy/, /अवध हॉस्पिटल फार्मेसी/],
      ['/order/', '/hi/order/', /UP FDA order/, /UP FDA आदेश/],
      ['/poster/', '/hi/poster/', /Counter poster/, /काउंटर पोस्टर/]
    ];
    for (const [en, hi, enPattern, hiPattern] of pairs) {
      const a = await read(en);
      const b = await read(hi);
      expect(a.title).not.toBe(b.title);
      expect(a.description).not.toBe(b.description);
      expect(a.title).toMatch(enPattern);
      expect(b.title).toMatch(hiPattern);
    }
  });
});

test.describe('Links, anchors, assets and runtime isolation', () => {
  test('every internal link, section anchor, PDF and asset resolves; nothing loads from a third party', async ({ page, request }) => {
    const problems = [];
    const externalRequests = [];
    const allHrefs = new Map();
    const resources = new Map();

    for (const path of ALL_ROUTES) {
      const pageProblems = watchPage(page);
      const external = watchExternal(page);
      await goto(page, path);
      await scrollWhole(page);
      // Trigger the only interactive code paths as well.
      const search = page.locator('[data-stock-search], [data-price-search]').first();
      if (await search.count()) {
        await search.fill('zzzz');
        await search.fill('');
      }

      // Canonical and alternate links are metadata, not fetched resources.
      const info = await page.evaluate(() => ({
        hrefs: Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href')),
        resources: performance
          .getEntriesByType('resource')
          .map((r) => r.name)
          .filter((name) => !name.startsWith('data:'))
      }));
      for (const href of info.hrefs) {
        if (!allHrefs.has(href)) allHrefs.set(href, { pages: [], path });
        allHrefs.get(href).pages.push(path);
      }
      for (const name of info.resources) {
        resources.set(name, path);
      }
      expect(pageProblems, `console/network problems on ${path}`).toEqual([]);
      expect(external, `external requests on ${path}`).toEqual([]);
      externalRequests.push(...external);
      problems.push(...pageProblems);
    }

    expect(problems).toEqual([]);
    expect(externalRequests.length, 'no third-party runtime calls').toBe(0);

    // Every resource the browser actually fetched (CSS, JS, fonts, images) is local and 200.
    for (const [name, from] of resources) {
      const url = new URL(name);
      if (url.origin !== ORIGIN) {
        expect(url.href.startsWith(SITE_URL), `unexpected third-party resource ${name} on ${from}`).toBe(true);
        continue;
      }
      const response = await request.get(url.pathname);
      expect(response.status(), `resource ${url.pathname} referenced from ${from}`).toBe(200);
      const ct = response.headers()['content-type'] || '';
      if (url.pathname.endsWith('.woff2')) expect(ct, `font content-type ${url.pathname}`).toContain('font');
      if (url.pathname.endsWith('.css')) expect(ct).toContain('text/css');
      if (url.pathname.endsWith('.js')) expect(ct).toMatch(/javascript/);
      if (url.pathname.endsWith('.webp')) expect(ct).toContain('image/webp');
      if (url.pathname.endsWith('.svg')) expect(ct).toContain('image/svg+xml');
    }
    // The PNG copy of the QR code is a download asset rather than a page resource.
    const qrPng = await request.get('/assets/img/qr-pharmacy.png');
    expect(qrPng.status()).toBe(200);
    expect(qrPng.headers()['content-type']).toContain('image/png');
    expect((await qrPng.body()).subarray(1, 4).toString()).toBe('PNG');

    // Core assets were actually exercised by the pages.
    for (const required of [
      '/assets/fonts/excalifont-latin.woff2',
      '/assets/fonts/assistant-regular.woff2',
      '/assets/fonts/kalam-regular.woff2',
      '/assets/fonts/noto-sans-devanagari.woff2',
      '/assets/css/base.css',
      '/assets/css/record.css',
      '/assets/css/order.css',
      '/assets/css/poster.css',
      '/assets/js/site.js',
      '/assets/js/record.js',
      '/assets/js/poster.js',
      '/assets/img/qr-pharmacy.svg',
      '/assets/img/poster-preview-en.webp',
      '/assets/img/poster-preview-hi.webp',
      '/assets/img/pharmacist-ananya.webp',
      '/assets/img/pharmacist-rohan.webp'
    ]) {
      expect([...resources.keys()].some((name) => new URL(name).pathname === required), `${required} loaded by a page`).toBe(true);
    }

    // Now check every anchor, including anchors on other pages.
    const pages = new Map();
    const getPage = async (pathOnly) => {
      if (!pages.has(pathOnly)) {
        const response = await request.get(pathOnly);
        const text = response.status() === 200 ? await response.text() : '';
        const ids = new Set([...text.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
        pages.set(pathOnly, { status: response.status(), type: response.headers()['content-type'] || '', text, ids });
      }
      return pages.get(pathOnly);
    };

    let checked = 0;
    for (const [href, meta] of allHrefs) {
      const from = meta.pages[0];
      const pageUrl = `${ORIGIN}${from}`;
      if (href.startsWith('mailto:') || href.startsWith('tel:')) {
        if (href.startsWith('tel:')) expect(href).toBe('tel:+919000000000');
        continue;
      }
      if (href.startsWith('javascript:')) {
        throw new Error(`javascript: link on ${from}: ${href}`);
      }
      const target = localTarget(href, pageUrl);
      if (target.foreign) throw new Error(`External link on ${from}: ${href}`);
      if (!target.path) continue;
      checked += 1;
      const cleanPath = target.path.split('#')[0] || '/';

      if (cleanPath.endsWith('.pdf')) {
        const response = await request.get(cleanPath);
        expect(response.status(), `PDF link ${href} from ${from}`).toBe(200);
        expect(response.headers()['content-type'], `PDF content-type ${href}`).toContain('pdf');
        expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
        expect(target.hash, `PDF link should not carry a hash: ${href}`).toBe('');
        continue;
      }

      const info = await getPage(cleanPath);
      expect(info.status, `link target ${href} (from ${from})`).toBe(200);
      expect(info.type).toContain('text/html');
      if (target.hash) {
        const id = decodeURIComponent(target.hash.slice(1));
        expect(info.ids.has(id), `anchor ${target.hash} on ${cleanPath} (linked from ${href})`).toBe(true);
      }
    }
    expect(checked, 'links checked').toBeGreaterThan(40);

    // hreflang alternates are real pages.
    for (const path of ALL_ROUTES) {
      const info = await getPage(path);
      expect(info.status, `alternate page ${path}`).toBe(200);
    }
  });

  test('static hosting requirements: .nojekyll, no workflows, no forms or login', async ({ request }) => {
    const nojekyll = await request.get('/.nojekyll');
    expect(nojekyll.status()).toBe(200);
    expect(await nojekyll.body()).toHaveLength(0);

    for (const path of ALL_ROUTES) {
      const html = await (await request.get(path)).text();
      expect(html).not.toMatch(/<form\b/i);
      expect(html).not.toMatch(/type=["']password["']/i);
      expect(html).not.toMatch(/<iframe\b/i);
      expect(html).not.toMatch(/<script[^>]+src=["']https?:/i);
      expect(html).not.toMatch(/<link[^>]+href=["']https?:[^"']+["'][^>]*rel=["']stylesheet/i);
      // No content hidden behind details/summary or tabs.
      expect(html).not.toMatch(/<details\b/i);
      expect(html).not.toMatch(/role=["']tablist["']/i);
    }
  });
});
