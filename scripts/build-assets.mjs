#!/usr/bin/env node
/**
 * Renders the prebuilt A4 counter-poster PDFs and preview images straight from
 * the generated poster pages, so the screen view, PDF and QR cannot drift.
 * Run after build-pages.mjs: npm run build:posters
 */
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const downloads = join(ROOT, 'assets', 'downloads');
const img = join(ROOT, 'assets', 'img');
await mkdir(downloads, { recursive: true });
await mkdir(img, { recursive: true });

// Fonts are loaded with CORS, so file:// is not enough: serve the built site
// over a throwaway localhost port for the render.
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.json': 'application/json'
};
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    let relative = normalize(pathname).replace(/^([/\\])+/, '');
    if (!relative || relative.endsWith('/') || relative.endsWith('\\')) relative += 'index.html';
    const file = join(ROOT, relative);
    if (!file.startsWith(ROOT)) throw new Error('outside root');
    const body = await readFile(file);
    response.writeHead(200, {
      'Content-Type': MIME[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    response.end(body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found');
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

const targets = [
  { lang: 'en', page: '/poster/', pdf: 'awadh-counter-poster-a4.pdf' },
  { lang: 'hi', page: '/hi/poster/', pdf: 'awadh-counter-poster-hi-a4.pdf' }
];

const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 1100, height: 1500 },
    deviceScaleFactor: 2
  });

  for (const target of targets) {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto(`${origin}${target.page}`, { waitUntil: 'load' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images)
          .filter((image) => !image.complete)
          .map(
            (image) =>
              new Promise((resolve) => {
                image.addEventListener('load', resolve, { once: true });
                image.addEventListener('error', resolve, { once: true });
              })
          )
      );
      // Wait for the last font faces actually used by the poster.
      await document.fonts.ready;
    });
    await page.emulateMedia({ media: 'print' });
    // Print CSS restores the poster to 210mm × 297mm; ensure no JS scale remains.
    await page.evaluate(() => {
      const poster = document.getElementById('counter-poster');
      if (poster) poster.style.transform = 'none';
      const wrap = document.getElementById('poster-scale');
      if (wrap) {
        wrap.style.width = '';
        wrap.style.height = '';
      }
    });
    await page.waitForTimeout(150);

    const pdfPath = join(downloads, target.pdf);
    await page.pdf({
      path: pdfPath,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' }
    });

    const poster = page.locator('#counter-poster');
    const pngPath = join(img, `poster-preview-${target.lang}.png`);
    await poster.screenshot({ path: pngPath, type: 'png' });

    if (errors.length) {
      throw new Error(`Page errors while rendering ${target.page}:\n${errors.join('\n')}`);
    }
    console.log(`rendered ${target.pdf} and poster-preview-${target.lang}.png`);
    await page.close();
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
