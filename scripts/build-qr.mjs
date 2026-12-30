#!/usr/bin/env node
/**
 * Generates the QR assets for the canonical public record URL.
 * The same SVG is embedded on the record page, the poster pages and the PDFs.
 * Run: npm run build:qr
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { SITE_URL } from '../src/data.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(ROOT, 'assets', 'img');
await mkdir(outDir, { recursive: true });

// Error correction level M keeps the modules chunky while tolerating print wear.
const options = {
  errorCorrectionLevel: 'M',
  margin: 2,
  color: { dark: '#000000', light: '#ffffff' }
};

const svg = await QRCode.toString(SITE_URL, {
  ...options,
  type: 'svg',
  width: 336
});
await writeFile(join(outDir, 'qr-pharmacy.svg'), svg, 'utf8');

await QRCode.toFile(join(outDir, 'qr-pharmacy.png'), SITE_URL, {
  ...options,
  type: 'png',
  width: 1024,
  scale: 8
});

console.log(`QR written for ${SITE_URL} -> assets/img/qr-pharmacy.svg and qr-pharmacy.png`);
