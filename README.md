# Awadh Hospital Pharmacy — public record (demonstration)

A public, login-free, static record for the fictional **Awadh Hospital Pharmacy**, built to the UP FDA requirements for pharmacy public disclosures. It follows the Excalidraw-flavoured design system: white canvas, indigo `#6965db`, lavender surfaces, Excalifont headings, Assistant body text, 8px radii and sketch arrows.

**Live site:** <https://subham460.github.io/design7/>  
**Repository:** <https://github.com/Subham460/design7>

> **Demonstration record — fictional pharmacy, sample data.** Awadh Hospital Pharmacy, its licence holder, licence numbers, pharmacists, stock, prices, phone number, email address and WhatsApp number are invented for this project. It is not a real pharmacy record, is not an offer to sell medicines, and is not affiliated with, endorsed by or connected to the Government of Uttar Pradesh or any government body. No government emblem or logo is used.

---

## 1. Page map

| Path | Language | What it is |
| --- | --- | --- |
| [`/`](https://subham460.github.io/design7/) | English (`lang="en-IN"`) | The public record: identity, pharmacists, weekly stock, hospital price list, counter poster/QR, corrections. Root leads straight to the record — no splash page, no login. |
| [`/hi/`](https://subham460.github.io/design7/hi/) | Hindi (`lang="hi"`) | Hindi version of the same record. Official identifiers (names, address, licence numbers, manufacturer/brand/generic names, URLs, phone) stay in Latin as printed. |
| [`/order/`](https://subham460.github.io/design7/order/) | English (`lang="en-IN"`) | Reference transcript of the UP FDA order dated 01 October 2026, with provenance notice, five-column format and a mapping of each direction to this record. |
| [`/hi/order/`](https://subham460.github.io/design7/hi/order/) | Hindi chrome (`lang="hi"`) | Hindi labels/notes around the same verbatim **English** order text (`lang="en"`), explicitly marked as not an official Hindi translation. |
| [`/poster/`](https://subham460.github.io/design7/poster/) | English | A4 portrait counter poster: screen view with print button, and print stylesheet that outputs exactly one A4 page. |
| [`/hi/poster/`](https://subham460.github.io/design7/hi/poster/) | Hindi | Hindi A4 counter poster, same URL, QR, licence numbers and phone. |
| `/404.html` | English | Static not-found page linking back to the record. |
| `assets/downloads/awadh-counter-poster-a4.pdf` | English | Prebuilt single-page A4 poster PDF. |
| `assets/downloads/awadh-counter-poster-hi-a4.pdf` | Hindi | Prebuilt single-page A4 poster PDF. |
| `assets/img/qr-pharmacy.svg` / `.png` | — | QR code for `https://subham460.github.io/design7/`. |

The site is plain HTML, CSS, JS, fonts and images committed to the repository. There is **no build step to view it**, no backend, no framework runtime, no cookies, no analytics and no third-party requests.

---

## 2. Requirements → where to verify

Acceptance requirements R1–R10 from the project brief are covered as follows. Automated checks live in [`tests/`](tests/).

| Ref | Requirement | Where it is implemented | Automated check |
| --- | --- | --- | --- |
| **R1** | Public, login-free, static, no patient data, no third-party runtime calls, nothing behind tabs/accordions | Every page is static HTML. No `<form>`, `<iframe>`, password field, `<details>` or tablist. All fonts, CSS, JS and images are same-origin. Root `/` is the record. | `tests/links.spec.js` (metadata, links, assets, no third-party requests, no forms) |
| **R2** | Pharmacy name, holder, all licence numbers and full licensed address in the first viewport at 1440×900 and 390×844 | `#identity` card at the top of the record page (`/` and `/hi/`). On mobile it sits directly under the compact toolbar. | `tests/record.spec.js` → "R2 — identity in the first viewport" (asserts the whole card is inside the fold at both viewports) |
| **R3** | Every pharmacist: name, role, full registration number, photo, consent date; photo alt text; illustrative stock images labelled | `#pharmacists`; two cards from `src/data.mjs`; images `assets/img/pharmacist-ananya.webp`, `pharmacist-rohan.webp` (640×800, lazy, explicit dimensions); section note says fictional sample data and licensed stock images not depicting the named person. | `tests/record.spec.js` → "R3 — pharmacists" |
| **R4/R5** | 28 weekly stock items (20 in, 6 low, 2 out), last updated Monday 28 December 2026, next refresh Monday 4 January 2027, text statuses, "indicative — please call to confirm" + phone, search/filter/count/empty state | `#stock`; data in `src/data.mjs`; rendering `scripts/build-pages.mjs`; behaviour `assets/js/record.js`. All 28 rows are in the HTML; JS only hides non-matching rows. | `tests/record.spec.js` → "R4/R5" (counts, dates in EN & HI, text statuses, notice, filters, search, counts, empty state, clear) |
| **R6** | 20-row hospital price list effective 28 December 2026; exact English columns; PTR/PTC definitions; INR 2 decimals, Indian grouping; mobile labels as real DOM text; caption + `th scope="col"` | `#price-list`; `prices` in `src/data.mjs`; `.m-label` spans generated in every row; PTR/PTC definition cards; `money()` uses `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`. | `tests/record.spec.js` → "R6" (headers, 20 rows, definitions, effective date, formatting, search, mobile labels, card bounds) |
| **R7** | A4 portrait counter poster (210×297 mm) with large URL, QR (SVG/PNG), name, licences, phone; prebuilt 1-page PDF; QR decodes to live URL from asset, poster page and PDF render | `#counter` teaser; `/poster/`, `/hi/poster/`; `assets/css/poster.css`; `assets/js/poster.js`; `assets/downloads/*.pdf`; QR `assets/img/qr-pharmacy.*`. `scripts/verify-assets.py` decodes the QR from the PNG, rasterised SVG, both rendered poster pages, both WebP previews and 150-dpi renders of both PDFs, and asserts 1 page / A4. | `tests/poster.spec.js`; `npm run verify:assets` |
| **R8** | Corrections phone `+91 90000 00000` / `tel:+919000000000`, hours Mon–Sat 9–6, tappable, visible on page, poster, footer and stock notice | `#corrections`; stock notice `.callout` in `#stock`; footer; both poster variants; all phone links use `href="tel:+919000000000"`. | `tests/record.spec.js` → "R7/R8/R9"; `tests/poster.spec.js` |
| **R9** | Visible demo/fictional/sample-data disclosure near top and in footer; placeholders documented; no government affiliation or emblems | Hero sticker "Demo · sample data" (inside first viewport), footer disclosure on every page, notice cards on order/poster pages, this README; no government emblem assets. | `tests/record.spec.js` → R2/R7/R8/R9; `tests/poster.spec.js`; `tests/order.spec.js` |
| **R10** | Complete English + Hindi; `lang` attributes; keyboard-accessible switcher on every page preserving page/section; localized titles/meta/dates/statuses/labels; official identifiers stay Latin; self-hosted Devanagari font; Hindi poster/PDF also QR-verified | `/hi/`, `/hi/order/`, `/hi/poster/`; dictionaries in `src/i18n.mjs`; viewer `assets/js/site.js` adds `#hash` when switching; fonts in `assets/fonts/`; Hindi poster & PDF built and QR-checked. | Every bilingual test in `tests/record.spec.js`, `tests/order.spec.js`, `tests/poster.spec.js`; `tests/links.spec.js` (canonical/hreflang/localized titles); `tests/a11y-responsive.spec.js` (font loading); `npm run verify:assets` |

Supporting rules:

- **No date drift.** Every visible date comes from `dates` in `src/data.mjs`; helpers format with `Intl.DateTimeFormat` (`en-IN`, `hi-IN`). Changing a date there and rebuilding updates every page, table caption, poster and PDF.
- **Order transcript is verbatim English.** Wording lives in `src/order.mjs` and is checked against the supplied copy in `tests/fixtures/up-fda-order-01-10-2026.md`. A `tests/order.spec.js` assertion confirms every substantive line appears unchanged on both `/order/` and `/hi/order/`. The signed original always prevails.
- **Print.** `/order/` print CSS hides all chrome and prints only the notice/transcript header and the sheet on A4 (2 pages at current content); `/poster/` print CSS hides the toolbar/hint and prints the 210×297 mm sheet at 100% on one page.

---

## 3. Demonstration disclosures and placeholders

| Item | Value shipped | Status |
| --- | --- | --- |
| Pharmacy name, holder, address, licence numbers | Awadh Hospital Pharmacy · Smt. Meera Srivastava · Forms 20/21/20F `LKO/20/2026/01847`, `LKO/21/2026/01848`, `LKO/20F/2026/01849` | Fictional sample data |
| Pharmacists | Dr. Ananya Tripathi (`UP/SPC/2014/04821`), Rohan Srivastava (`UP/SPC/2018/11276`) | Fictional sample data; consent dates are sample entries |
| Pharmacist photographs | `assets/img/pharmacist-ananya.webp`, `assets/img/pharmacist-rohan.webp` | Licensed stock images used illustratively. They do not depict the named people. Replace with consented photographs before any real use. |
| Stock list and prices | 28 stock items, 20 prices in `src/data.mjs` | Fictional sample data; not an offer |
| Corrections phone | `+91 90000 00000` → `tel:+919000000000` | **Placeholder** number shown on page, poster, PDF and footer |
| Email | `records@awadhpharmacy.in` | **Placeholder** mailbox |
| WhatsApp | `https://wa.me/919000000000` | **Placeholder**; printed in the footer as a documented contact, no live chat widget or link is embedded |
| Order page | Reference transcript of the UP FDA order dated 01 October 2026, letter `F.S.D.A./A.K./2026-27/838` | Supplied copy, not an official Government of Uttar Pradesh publication. Verify against the signed original; the signed original prevails. |

The footer on both language versions lists the phone, hours, email, WhatsApp placeholder, the fictional-pharmacy disclosure, the illustrative-image note and the no-affiliation statement. The 404 page carries the same fictional-demo note.

---

## 4. Counter poster, PDF and QR

- **QR target (canonical):** `https://subham460.github.io/design7/`
- **QR assets:** `assets/img/qr-pharmacy.svg` (used on pages, poster and PDFs) and `assets/img/qr-pharmacy.png` (1024px download copy). Generated with `qrcode`, error correction level `M`, margin `2`.
- **Poster sources:** `/poster/` and `/hi/poster/`, same shared QR file, same URL, same licence numbers, phone and hours.
- **PDFs:** `assets/downloads/awadh-counter-poster-a4.pdf` and `awadh-counter-poster-hi-a4.pdf`, each one A4 page (595.0 × 841.9 pt).
- **Previews:** `assets/img/poster-preview-en.webp` and `poster-preview-hi.webp` (840×1188), derived from the rendered PDFs.

### If the URL moves (or any poster/data changes)

Everything derives from `SITE_URL` in `src/data.mjs` and the surrounding data files.

```bash
# 1. Edit SITE_URL (and any content) in src/data.mjs
# 2. Rebuild HTML
npm run build:pages
# 3. Rebuild the QR assets for the new URL
npm run build:qr
# 4. Re-render both poster pages to PDF + preview PNGs
npm run build:posters
# 5. Convert previews to WebP, decode every QR (PNG, SVG, both poster
#    renders, both previews, 150-dpi renders of both PDFs) and assert 1-page A4
npm run verify:assets
# 6. Re-run the test suite
npm test
```

Notes:

- `npm run build` runs steps 2 and 4 (not QR).
- `verify:assets` consumes the intermediate `poster-preview-*.png` files left by `build:posters` and removes them when it finishes, so run the two commands back to back.
- `scripts/verify-assets.py` reads the canonical URL from `src/data.mjs`, so the check cannot drift from a moved site.
- QR generation/verification needs `qrcode` (Node dev dependency) and Python `pymupdf`, `zxing-cpp` and `Pillow`.
- Tests hard-code the canonical URL in `tests/helpers.js` and `tests/links.spec.js`; update those constants as well when the site moves.

---

## 5. Accessibility, design notes and intentional deviations

- **No axe violations.** `@axe-core/playwright` (WCAG 2.0/2.1/2.2 A + AA + best-practice rules) reports **0 violations** on all six pages at 1440×900 and 390×844.
- **Secondary ink darkened.** The reference palette uses very light greys (`#999`, `#b8b8b8`) and `#b8b8b8` for hairline arrows. For AA contrast, secondary text uses `--ink-soft #62626e` (6.0:1 on white, 5.1:1 on lavender) and `--ink-faint #6d6d78` (5.1:1 on white). `#b8b8b8` is kept for non-text decoration (sketch arrows, hairlines).
- **Indigo text rules.** `#6965db` on white is 4.68:1 and is used for links, bold/large labels and accents there. On lavender surfaces the contrast drops (3.98:1 on `#ececf4`, 3.61:1 on `#e0dfff`), so body-size copy on lavender uses the dark inks and indigo appears only as large/bold display text, borders, icons and non-text accents.
- **Type scale on the web.** Excalifont is capped at 18px for web headings. The counter poster deliberately uses large print display type (headline ≈ 50px equivalent, URL 22pt) because it is an A4 poster read at counter distance; this is the one place the web type cap does not apply.
- **Fonts and ₹.** Excalifont and Assistant do not include a rupee glyph, so `₹` falls back to Noto Sans Devanagari (or Kalam on Hindi posters), which contains it. All fonts are self-hosted WOFF2; licences are in `assets/fonts/licenses/` and summarised in `assets/fonts/LICENSES.md`.
- **Wide order table on phones.** The five-column "prescribed format" table inside the order transcript scrolls horizontally inside a labelled, keyboard-focusable region (`role="region"`, `tabindex="0"`) below its natural width. The page itself never scrolls sideways. The rest of the order transcript reflows, and print expands the table to the full A4 width.
- **Hindi order page.** Surrounding labels, headings and notes are Hindi; the order transcript itself stays verbatim English inside `lang="en"`, with an explicit note that it is not an official Hindi translation.
- **Pricing tables on mobile.** The price table restacks into labelled cards below 760px; labels are real `<span class="m-label">` elements in the DOM, not CSS `::before`. Column headers stay in the DOM (visually hidden) for assistive technology and print.
- **Mobile menu.** Below 1100px the desktop nav collapses into a drawer opened by a button with `aria-expanded`/`aria-controls`; it closes on Escape (restoring focus to the toggle), on link activation and on outside click.
- **Motion.** `prefers-reduced-motion: reduce` removes reveal/entrance animations, smooth scrolling and transitions.
- **Static-first filtering.** Stock and price tables ship complete; without JavaScript the full lists are visible. With JS, search, status filters, result counts and empty states work locally with no network calls.
- **No login, no cookies, no analytics, no service worker, no iframe.**

---

## 6. Project structure

```text
.
├── index.html                     English record (generated)
├── hi/index.html                  Hindi record (generated)
├── order/index.html               English order transcript page (generated)
├── hi/order/index.html            Hindi-chrome order page (generated)
├── poster/index.html              English A4 poster screen/print page (generated)
├── hi/poster/index.html           Hindi A4 poster screen/print page (generated)
├── 404.html                       Static not-found page (generated)
├── .nojekyll                      Tells GitHub Pages to serve files as-is
├── src/
│   ├── data.mjs                   Single source of truth: identity, dates, 28 stock rows, 20 prices, counts, SITE_URL
│   ├── i18n.mjs                   English + Hindi copy dictionaries (~200 keys each)
│   └── order.mjs                  Verbatim English transcript model
├── scripts/
│   ├── build-pages.mjs            Generates all pages from src/
│   ├── build-qr.mjs               Generates qr-pharmacy.svg/.png from SITE_URL
│   ├── build-assets.mjs           Renders poster pages → PDFs + preview PNGs
│   ├── verify-assets.py           WebP previews + QR decode across every surface + PDF page/A4 assertions
│   └── lib/                       esc/t/money/formatDate helpers + inline SVG icon set
├── assets/
│   ├── css/                       base.css, record.css, order.css, poster.css
│   ├── js/                        site.js (menu, language hash, print, scroll-spy), record.js (filters), poster.js (screen fit)
│   ├── fonts/                     Self-hosted WOFF2 + licences
│   ├── img/                       Pharmacist photos, poster previews, QR assets, favicon
│   └── downloads/                 Prebuilt poster PDFs
├── tests/                         Playwright + axe test suite (73 tests)
├── package.json / package-lock.json
├── playwright.config.js
└── README.md
```

Generated HTML is committed on purpose: GitHub Pages serves it without a build step.

### Editing content

- **Record data** (dates, stock, prices, pharmacists, licences, phone): `src/data.mjs`, then `npm run build:pages`.
- **Wording** (English/Hindi labels, notes, section intros): `src/i18n.mjs`, then `npm run build:pages`.
- **Order transcript:** `src/order.mjs` (must stay verbatim to the supplied order), then `npm run build:pages`.
- **Styling:** `assets/css/*.css`.
- **Behaviour:** `assets/js/*.js`.
- After any poster-visible change, re-run `npm run build:posters && npm run verify:assets`.

---

## 7. Local development and tests

Requirements for rebuilding/testing only: Node 22+, Python 3.11+ with `pymupdf`, `zxing-cpp`, `Pillow`, and Playwright Chromium (`npx playwright install chromium`; on a bare Linux container also `npx playwright install-deps chromium`).

```bash
npm install
npm run serve            # http://127.0.0.1:4173 — view the committed site as-is
npm test                 # Playwright suite (starts the static server itself if needed)
npm run test:headed      # same, headed
```

The test suite (`playwright.config.js`) serves the directory with `python3 -m http.server 4173` — the same plain-file setup GitHub Pages uses — and includes:

| Spec | Covers |
| --- | --- |
| `tests/record.spec.js` | R2 first-viewport identity, R3 pharmacists, R4/R5 stock counts/dates/filters/search, R6 exact columns/rows/INR/mobile labels/search, R7/R8/R9 poster teaser, phone/hours, disclosures, placeholder contacts, no external images |
| `tests/order.spec.js` | Transcript verbatim against the supplied fixture, provenance notice, localized chrome, print-only sheet, A4 PDF via Chromium + PyMuPDF, no screen chrome in print |
| `tests/poster.spec.js` | A4 dimensions, URL/QR/name/licences/phone, PDF response and page count, 390px transform-fit, print isolation, Hindi poster copy |
| `tests/a11y-responsive.spec.js` | No horizontal overflow at 1440/1280/1024/961/820/768/600/390/360/320 across all six pages; axe (WCAG A/AA + best-practice) at 1440 & 390; mobile menu Escape/link/aria; tablet/desktop header breakpoints; skip link, heading order, visible focus, reduced motion, lazy images, self-hosted font loading |
| `tests/links.spec.js` | Canonical/hreflang/localized metadata, every internal link, anchor, asset and PDF (200 + real content types), third-party request isolation, `.nojekyll`, no forms/tabs/iframes |

### QA evidence (local, pre-deploy)

- `npm test`: **73 passed**.
- `npm run verify:assets`: **all checks passed** — QR decodes to `https://subham460.github.io/design7/` from PNG, rasterised SVG, both poster-page renders, both WebP previews and 150-dpi PDF renders; both PDFs 1 page at 595.0 × 841.9 pt.
- axe: 0 violations at 12 page × viewport combinations.
- Overflow: 10 widths × 6 pages, document `scrollWidth ≤ clientWidth + 1`, no un-ignored element outside the viewport.
- Order print PDF: 2 A4 pages per language, text contains the order and no site chrome.

### Production QA (post-deploy, https://subham460.github.io/design7/)

- All six pages return 200 over HTTPS; `/design7` redirects (301) to `/design7/`; a missing path returns the custom 404 page with the fictional-demo note.
- Live audit at 1440×900 and 390×844 on all six pages: 0 console errors, 0 failed requests, 0 third-party requests, no horizontal overflow, 0 axe violations, one `h1` per page, all images decoded after scrolling. First-fold identity and demo sticker are fully visible on both language home pages at both viewports.
- Live interactions at 390px: mobile menu opens, Escape closes it and restores focus; stock empty state appears and clears back to 28 rows; price search for "Kashi" returns 3 rows; the language switch links `/` → `hi/`.
- Live assets: both PDFs download as `application/pdf`; QR decodes to `https://subham460.github.io/design7/` from the live PNG, the live poster page's rendered QR, and 150-dpi renders of both live PDFs (each 1 page, 595.0 × 841.9 pt).
- `main` and `gh-pages` point at the same commit; Pages source is `gh-pages` `/ (root)`, status `built`, HTTPS enforced.

---

## 8. Deployment (GitHub Pages)

The repository has two long-lived branches that must stay in sync:

- `main` — source of truth (sources, scripts, tests, generated site).
- `gh-pages` — exact mirror of `main`, served by GitHub Pages from the branch root.

There is intentionally **no GitHub Actions workflow** (the original token lacked `workflow` scope, and none is needed for a static site). GitHub Pages is configured as "Deploy from a branch: `gh-pages` / (root)". `.nojekyll` is committed so Jekyll leaves files untouched.

### First deployment / redeploy

```bash
# from the repository root, on main, with a clean working tree
git push origin main
git push origin main:gh-pages

# Enable Pages once (if not already enabled; needs Pages write permission)
gh api -X POST repos/Subham460/design7/pages \
  -f 'source[branch]=gh-pages' -f 'source[path]=/'

# Or choose Settings → Pages → Build and deployment → Deploy from a branch
# → gh-pages → / (root) in the GitHub UI.

# Check the build
gh api repos/Subham460/design7/pages --jq '{status, html_url, source}'
```

Wait for `"status": "built"` (usually under a minute), then verify:

```bash
for p in / /hi/ /order/ /hi/order/ /poster/ /hi/poster/ \
         assets/downloads/awadh-counter-poster-a4.pdf \
         assets/downloads/awadh-counter-poster-hi-a4.pdf; do
  curl -s -o /dev/null -w "%{http_code} $p\n" "https://subham460.github.io/design7$p"
done
```

Production QA is run against the live URL with the same Playwright suite by pointing it at the deployed origin where applicable, plus manual spot checks of both PDFs and the QR target. A custom domain or repository rename requires changing `SITE_URL` in `src/data.mjs` and following §4.

### Post-deploy checklist

- [ ] `/`, `/hi/`, `/order/`, `/hi/order/`, `/poster/`, `/hi/poster/` return 200 over HTTPS.
- [ ] Both PDFs download (200, `application/pdf`, one A4 page) and their QR decodes to the live URL.
- [ ] `.nojekyll` is present on `gh-pages`; Pages status is `built`.
- [ ] `git rev-parse main` and `git rev-parse origin/gh-pages` match.
- [ ] No console errors, no mixed content, no third-party requests on the live pages.
- [ ] Mobile first fold still shows the full identity card and demo sticker (390×844), and desktop at 1440×900.

---

## 9. Credits and licences

- **Excalifont, Assistant, Kalam, Noto Sans Devanagari** — SIL Open Font License 1.1; licence texts in `assets/fonts/licenses/`, summary in `assets/fonts/LICENSES.md`.
- **Pharmacist photographs** — licensed stock images used illustratively in this demonstration; they do not depict the named people. Replace with consented photographs for any real record.
- **QR code** — generated locally with the `qrcode` package; no external QR service is called.
- **Order text** — reproduced as supplied for this project as a reference transcript; it is not an official Government of Uttar Pradesh publication.

If you adapt this for a real pharmacy: replace every sample value in `src/data.mjs`, use real licence and registration numbers exactly as printed, publish only consented photographs, replace the placeholder phone/email/WhatsApp, set the real `SITE_URL`, and have the pharmacy verify all content before publishing.
