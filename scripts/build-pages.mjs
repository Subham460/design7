#!/usr/bin/env node
/**
 * Static-site generator for the Awadh Hospital Pharmacy public record.
 * Reads src/data.mjs, src/i18n.mjs and src/order.mjs, then writes plain HTML.
 * No runtime framework is shipped: the browser only sees HTML, CSS and JS.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, DEMO, pharmacy, order, dates, pharmacists, stock, prices, counts } from '../src/data.mjs';
import { transcript } from '../src/order.mjs';
import { esc, t, raw, money, formatDate, indent } from './lib/helpers.mjs';
import { icon, logoMark, sketchArrow } from './lib/icons.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const PAGES = {
  recordEn: { key: 'record', lang: 'en', prefix: '', file: 'index.html', url: SITE_URL },
  recordHi: { key: 'record', lang: 'hi', prefix: '../', file: 'hi/index.html', url: `${SITE_URL}hi/` },
  orderEn: { key: 'order', lang: 'en', prefix: '../', file: 'order/index.html', url: `${SITE_URL}order/` },
  orderHi: { key: 'order', lang: 'hi', prefix: '../../', file: 'hi/order/index.html', url: `${SITE_URL}hi/order/` },
  posterEn: { key: 'poster', lang: 'en', prefix: '../', file: 'poster/index.html', url: `${SITE_URL}poster/` },
  posterHi: { key: 'poster', lang: 'hi', prefix: '../../', file: 'hi/poster/index.html', url: `${SITE_URL}hi/poster/` }
};

const OTHER = { en: 'hi', hi: 'en' };

function target(page, key, lang = page.lang) {
  const langPrefix = lang === 'hi' ? 'hi/' : '';
  if (key === 'record') return `${page.prefix}${langPrefix}`;
  return `${page.prefix}${langPrefix}${key === 'order' ? 'order/' : 'poster/'}`;
}

function asset(page, path) {
  return `${page.prefix}${path}`;
}

function alternateLinks(page) {
  const pair =
    page.key === 'record'
      ? [PAGES.recordEn, PAGES.recordHi]
      : page.key === 'order'
        ? [PAGES.orderEn, PAGES.orderHi]
        : [PAGES.posterEn, PAGES.posterHi];
  return [
    `<link rel="canonical" href="${page.url}">`,
    `<link rel="alternate" hreflang="en-IN" href="${pair[0].url}">`,
    `<link rel="alternate" hreflang="hi" href="${pair[1].url}">`,
    `<link rel="alternate" hreflang="x-default" href="${pair[0].url}">`
  ].join('\n  ');
}

function fontPreloads(page) {
  const files = ['excalifont-latin.woff2', 'assistant-regular.woff2'];
  if (page.lang === 'hi') files.push('kalam-regular.woff2', 'noto-sans-devanagari.woff2');
  return files
    .map(
      (file) =>
        `<link rel="preload" href="${asset(page, `assets/fonts/${file}`)}" as="font" type="font/woff2" crossorigin>`
    )
    .join('\n  ');
}

function head(page, { title, description, bodyClass, pageCss = [], preload = [] }) {
  const styles = [...pageCss].map((file) => `<link rel="stylesheet" href="${asset(page, `assets/css/${file}`)}">`).join('\n  ');
  const extra = preload.map((file) => `<link rel="preload" href="${asset(page, `assets/fonts/${file}`)}" as="font" type="font/woff2" crossorigin>`).join('\n  ');
  return `<!doctype html>
<html lang="${page.lang === 'hi' ? 'hi' : 'en-IN'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#ffffff">
  <meta name="color-scheme" content="light">
  ${alternateLinks(page)}
  <link rel="icon" href="${asset(page, 'assets/img/favicon.svg')}" type="image/svg+xml">
  ${extra}
  ${fontPreloads(page)}
  <link rel="stylesheet" href="${asset(page, 'assets/css/base.css')}">
  ${styles}
  <script>document.documentElement.classList.add('js');</script>
</head>
<body class="${bodyClass}">
  <a class="skip-link" href="#main">${esc(t(page.lang, page.key === 'order' ? 'skipOrder' : page.key === 'poster' ? 'skipPoster' : 'skipRecord'))}</a>
`;
}

function langSwitch(page, className = 'lang-switch') {
  const other = OTHER[page.lang];
  const href = target(page, page.key, other);
  const currentLabel = page.lang === 'en' ? 'EN' : 'हिंदी';
  const otherLabel = other === 'en' ? 'EN' : 'हिंदी';
  return `<div class="${className}" role="group" aria-label="${page.lang === 'hi' ? 'भाषा' : 'Language'}">
        <span class="lang-switch__item is-active" lang="${page.lang === 'hi' ? 'hi' : 'en'}" aria-current="true" title="${esc(t(page.lang, 'localeName'))}">${currentLabel}</span>
        <a class="lang-switch__item" href="${href}" hreflang="${other === 'hi' ? 'hi' : 'en-IN'}" lang="${other === 'hi' ? 'hi' : 'en'}" title="${esc(t(page.lang, 'switchToOther'))}" data-lang-link>${otherLabel}</a>
      </div>`;
}

function siteHeader(page, { active = 'licence' } = {}) {
  const { lang, prefix } = page;
  const home = target(page, 'record', lang);
  const isRecord = page.key === 'record';
  const items = [
    { id: 'licence', label: t(lang, 'navLicence'), icon: 'note', href: isRecord ? '#licence' : `${home}#licence` },
    { id: 'pharmacists', label: t(lang, 'navPharmacists'), icon: 'users', href: isRecord ? '#pharmacists' : `${home}#pharmacists` },
    { id: 'stock', label: t(lang, 'navStock'), icon: 'pill', href: isRecord ? '#stock' : `${home}#stock` },
    { id: 'price-list', label: t(lang, 'navPrice'), icon: 'receipt', href: isRecord ? '#price-list' : `${home}#price-list` },
    { id: 'poster', label: t(lang, 'navPoster'), icon: 'qr', href: target(page, 'poster', lang) },
    { id: 'order', label: t(lang, 'navOrder'), icon: 'book', href: target(page, 'order', lang) }
  ];

  const desktopLinks = items
    .map((item) => {
      const isActive = item.id === active;
      const current = isActive ? (item.id === 'order' && page.key === 'order' ? ' aria-current="page"' : ' aria-current="location"') : '';
      return `<li><a class="tool tool--nav${isActive ? ' is-active' : ''}" href="${item.href}"${current}${isRecord && item.id !== 'order' ? ` data-nav-link="${item.id}"` : ''}>${esc(item.label)}</a></li>`;
    })
    .join('\n          ');

  const mobileLinks = items
    .map((item) => {
      const isActive = item.id === active;
      return `<a class="mobile-nav__link${isActive ? ' is-active' : ''}" href="${item.href}"${isActive ? ' aria-current="true"' : ''}>${icon(item.icon)}<span>${esc(item.label)}</span>${icon('arrow-right', 'mobile-nav__go')}</a>`;
    })
    .join('\n        ');

  return `<header class="site-header" data-header>
    <div class="toolbar">
      <a class="brand" href="${home}">
        ${logoMark()}
        <span class="brand__text">
          <span class="brand__name brand__name--long">${esc(pharmacy.name)}</span>
          <span class="brand__name brand__name--short">${esc(pharmacy.shortName)}</span>
          <span class="brand__sub">${esc(t(lang, 'brandSub'))}</span>
        </span>
      </a>
      <nav class="toolbar__nav" aria-label="${esc(t(lang, 'navAria'))}">
        <ul class="toolbar__list">
          ${desktopLinks}
        </ul>
      </nav>
      <div class="toolbar__actions">
        ${langSwitch(page)}
        <a class="btn btn--soft btn--sm toolbar__call" href="${pharmacy.phoneHref}">${icon('phone')}<span>${esc(t(lang, 'callCorrections'))}</span></a>
        <button class="icon-btn toolbar__toggle" type="button" aria-controls="mobile-menu" aria-expanded="false" aria-label="${esc(t(lang, 'openMenu'))}" data-menu-toggle data-label-open="${esc(t(lang, 'openMenu'))}" data-label-close="${esc(t(lang, 'closeMenu'))}">
          ${icon('menu', 'icon--menu')}${icon('close', 'icon--close')}
        </button>
      </div>
    </div>
    <div class="mobile-menu" id="mobile-menu" hidden data-mobile-menu>
      <nav class="mobile-nav" aria-label="${esc(t(lang, 'mobileNavAria'))}">
        ${mobileLinks}
      </nav>
      <div class="mobile-menu__foot">
        <a class="btn btn--soft btn--block" href="${pharmacy.phoneHref}">${icon('phone')}<span>${esc(t(lang, 'callCorrections'))} · ${esc(pharmacy.phoneDisplay)}</span></a>
        <p class="mobile-menu__note">${esc(t(lang, 'noLogin'))} · ${esc(t(lang, 'demoShort'))}</p>
      </div>
    </div>
  </header>
`;
}

function sketchNote({ text, arrow = 'right', className = '', tag = 'span' }) {
  return `<div class="sketch-note ${className}" aria-hidden="true">
        <${tag} class="sketch-note__text">${esc(text)}</${tag}>
        ${sketchArrow({ variant: arrow })}
      </div>`;
}

/* ------------------------------------------------------------------ */
/* Record page                                                         */
/* ------------------------------------------------------------------ */

function renderIdentity(page) {
  const { lang } = page;
  const licences = pharmacy.licences
    .map(
      (licence) => `<li><span class="form-chip">${esc(licence.form)}</span><span class="licence-number">${esc(licence.number)}</span></li>`
    )
    .join('\n              ');

  return `<div class="id-card" id="identity" role="group" aria-label="${esc(t(lang, 'licenceCardTitle'))}">
          <div class="id-card__head">
            <span class="id-card__title">${esc(t(lang, 'licenceCardTitle'))}</span>
            <span class="id-card__stamp">${icon('shield')}${esc(t(lang, 'stampLabel'))}</span>
          </div>
          <dl class="id-card__grid">
            <div class="field">
              <dt>${esc(t(lang, 'nameOnLicence'))}</dt>
              <dd class="field__strong">${esc(pharmacy.name)}</dd>
            </div>
            <div class="field">
              <dt>${esc(t(lang, 'licenceHolder'))}</dt>
              <dd class="field__strong">${esc(pharmacy.holder)}</dd>
            </div>
            <div class="field field--full">
              <dt>${esc(t(lang, 'licenceNumbers'))}</dt>
              <dd>
                <ul class="licence-list">
                  ${licences}
                </ul>
              </dd>
            </div>
            <div class="field field--full">
              <dt>${esc(t(lang, 'licensedPremises'))}</dt>
              <dd><address class="premises">${esc(pharmacy.address)}</address></dd>
            </div>
          </dl>
          <p class="id-card__foot">${icon('check')}<span>${esc(t(lang, 'checkedOn', { date: formatDate(dates.stockUpdatedISO, lang, 'long') }))}</span></p>
        </div>`;
}

function renderHero(page) {
  const { lang } = page;
  const stockLong = formatDate(dates.stockUpdatedISO, lang, 'long');
  const quickRows = [
    { icon: 'users', title: t(lang, 'quickPharmacists'), sub: t(lang, 'quickPharmacistsSub', { count: counts.pharmacists }), href: '#pharmacists' },
    { icon: 'pill', title: t(lang, 'quickStock'), sub: t(lang, 'quickStockSub', { date: stockLong }), href: '#stock' },
    { icon: 'receipt', title: t(lang, 'quickPrice'), sub: t(lang, 'quickPriceSub', { count: counts.prices }), href: '#price-list' },
    { icon: 'qr', title: t(lang, 'quickPoster'), sub: t(lang, 'quickPosterSub'), href: '#counter' }
  ]
    .map(
      (row) => `<li><a class="quick-row" href="${row.href}">
            <span class="quick-row__icon">${icon(row.icon)}</span>
            <span class="quick-row__copy"><span class="quick-row__title">${esc(row.title)}</span><span class="quick-row__sub">${esc(row.sub)}</span></span>
            ${icon('arrow-right', 'quick-row__go')}
          </a></li>`
    )
    .join('\n          ');

  const stats = [
    { label: t(lang, 'statPharmacists'), value: String(counts.pharmacists).padStart(2, '0') },
    { label: t(lang, 'statStock'), value: String(counts.stock).padStart(2, '0') },
    { label: t(lang, 'statPrices'), value: String(counts.prices).padStart(2, '0') },
    { label: t(lang, 'statLogin'), value: t(lang, 'statLoginValue'), word: true }
  ]
    .map(
      (stat) => `<div class="stat">
          <dt>${esc(stat.label)}</dt>
          <dd class="${stat.word ? 'stat__value stat__value--word' : 'stat__value'}">${esc(stat.value)}</dd>
        </div>`
    )
    .join('\n        ');

  return `<section class="hero" id="licence" aria-labelledby="pharmacy-name">
      <div class="container hero__grid">
        <div class="hero__primary">
          <div class="hero__meta">
            <span class="sticker sticker--brand"><span class="sticker__dot" aria-hidden="true"></span>${esc(t(lang, 'publicBadge'))}</span>
            <span class="sticker sticker--demo">${icon('info')}${esc(t(lang, 'demoBadge'))}</span>
          </div>
          <div class="hero__title-row">
            <div class="hero__titles">
              <h1 class="wordmark" id="pharmacy-name">${esc(pharmacy.name)}</h1>
              <p class="hero__lede">${esc(t(lang, 'heroLede'))}</p>
            </div>
            ${sketchNote({ text: t(lang, 'heroAnnotation'), arrow: 'left', className: 'sketch-note--hero' })}
          </div>
          ${renderIdentity(page)}
        </div>

        <aside class="quick-card" aria-labelledby="quick-heading">
          <div class="quick-card__head">
            <h2 id="quick-heading">${esc(t(lang, 'quickHeading'))}</h2>
            <span class="quick-card__doodle" aria-hidden="true">${icon('arrow-down')}</span>
          </div>
          <nav aria-label="${esc(t(lang, 'quickAria'))}">
            <ul class="quick-list">
              ${quickRows}
            </ul>
          </nav>
          <div class="quick-help">
            <span class="quick-help__icon">${icon('phone')}</span>
            <div class="quick-help__copy">
              <p class="quick-help__title">${esc(t(lang, 'quickHelp'))}</p>
              <p class="quick-help__note">${esc(t(lang, 'quickHelpNote', { hours: t(lang, 'correctionsHours') }))}</p>
            </div>
            <a class="quick-help__number" href="${pharmacy.phoneHref}">${esc(pharmacy.phoneDisplay)}</a>
          </div>
        </aside>
      </div>

      <div class="container">
        <dl class="stats" aria-label="${esc(t(lang, 'statsAria'))}">
          ${stats}
        </dl>
      </div>
    </section>`;
}

function renderSectionHead({ lang, id, num, eyebrow, title, intro, annotation, arrow = 'down' }) {
  return `<header class="section-head">
        <div class="section-head__copy">
          <p class="eyebrow" id="${id}-eyebrow"><span class="eyebrow__num">${num}</span><span>${esc(eyebrow)}</span></p>
          <h2 id="${id}-title">${esc(title)}</h2>
          <p class="section-head__intro">${esc(intro)}</p>
        </div>
        ${sketchNote({ text: annotation, arrow, className: 'sketch-note--section' })}
      </header>`;
}

function renderPharmacists(page) {
  const { lang } = page;
  const cards = pharmacists
    .map((person) => {
      const role = t(lang, person.roleKey);
      const alt = t(lang, 'pharmacistAlt', { name: person.name, role });
      return `<article class="pharmacist-card">
            <div class="pharmacist-card__photo-wrap">
              <img class="pharmacist-card__photo" src="${asset(page, person.photo)}" width="640" height="800" loading="lazy" decoding="async" alt="${esc(alt)}">
              <span class="photo-tag">${icon('shield')}${esc(t(lang, 'consentLabel'))}</span>
            </div>
            <div class="pharmacist-card__body">
              <p class="role-tag">${esc(role)}</p>
              <h3>${esc(person.name)}</h3>
              <dl class="person-fields">
                <div>
                  <dt>${esc(t(lang, 'registrationLabel'))}</dt>
                  <dd class="licence-number">${esc(person.registration)}</dd>
                </div>
                <div>
                  <dt>${esc(t(lang, 'consentLabel'))}</dt>
                  <dd>${esc(t(lang, 'consentOn', { date: formatDate(person.consentISO, lang, 'medium') }))}</dd>
                </div>
              </dl>
            </div>
          </article>`;
    })
    .join('\n          ');

  return `<section class="section" id="pharmacists" aria-labelledby="pharmacists-title">
      <div class="container">
        ${renderSectionHead({
          lang,
          id: 'pharmacists',
          num: '01',
          eyebrow: t(lang, 'pharmacistsEyebrow').replace(/^01 · /, ''),
          title: t(lang, 'pharmacistsTitle'),
          intro: t(lang, 'pharmacistsIntro'),
          annotation: t(lang, 'pharmacistsAnnotation')
        })}
        <div class="pharmacist-grid">
          ${cards}
        </div>
        <p class="fineprint fineprint--icon">${icon('info')}<span>${esc(t(lang, 'pharmacistPhotoNote'))} ${esc(t(lang, 'pharmacistDemoNote'))}</span></p>
      </div>
    </section>`;
}

function renderStock(page) {
  const { lang } = page;
  const updatedLong = formatDate(dates.stockUpdatedISO, lang, 'long');
  const nextLong = formatDate(dates.stockNextISO, lang, 'long');

  const rows = stock
    .map((item, index) => {
      const statusText = t(lang, `status${item.status[0].toUpperCase()}${item.status.slice(1)}`);
      const statusIcon = item.status === 'in' ? 'check' : item.status === 'low' ? 'info' : 'close';
      const form = item.form[lang];
      const category = item.category[lang];
      return `<tr data-stock-row data-status="${item.status}" data-search="${esc(`${item.name} ${form} ${category} ${statusText}`.toLowerCase())}">
              <th scope="row" class="cell-name"><span class="row-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><span>${esc(item.name)}</span></th>
              <td><span class="m-label">${esc(t(lang, 'stockColForm'))}</span><span>${esc(form)}</span></td>
              <td class="cell-category"><span class="m-label">${esc(t(lang, 'stockColCategory'))}</span><span>${esc(category)}</span></td>
              <td><span class="m-label">${esc(t(lang, 'stockColStatus'))}</span><span class="status status--${item.status}">${icon(statusIcon)}${esc(statusText)}</span></td>
            </tr>`;
    })
    .join('\n            ');

  const filters = [
    { key: 'all', label: t(lang, 'filterAll'), count: counts.stock },
    { key: 'in', label: t(lang, 'statusIn'), count: counts.stockIn },
    { key: 'low', label: t(lang, 'statusLow'), count: counts.stockLow },
    { key: 'out', label: t(lang, 'statusOut'), count: counts.stockOut }
  ]
    .map(
      (filter, index) => `<button class="filter-chip${index === 0 ? ' is-active' : ''}" type="button" data-stock-filter="${filter.key}" aria-pressed="${index === 0}"><span>${esc(filter.label)}</span><span class="filter-chip__count">${filter.count}</span></button>`
    )
    .join('\n            ');

  return `<section class="section" id="stock" aria-labelledby="stock-title">
      <div class="container">
        ${renderSectionHead({
          lang,
          id: 'stock',
          num: '02',
          eyebrow: t(lang, 'stockEyebrow').replace(/^02 · /, ''),
          title: t(lang, 'stockTitle'),
          intro: t(lang, 'stockIntro'),
          annotation: t(lang, 'stockAnnotation')
        })}

        <div class="date-row">
          <div class="date-card">
            <span class="date-card__icon">${icon('clock')}</span>
            <div><span class="date-card__label">${esc(t(lang, 'lastUpdated'))}</span><strong class="date-card__value">${esc(updatedLong)}</strong><span class="date-card__meta">${esc(t(lang, 'weeklyCadence'))}</span></div>
          </div>
          <div class="date-card date-card--lavender">
            <span class="date-card__icon">${icon('arrow-right')}</span>
            <div><span class="date-card__label">${esc(t(lang, 'nextRefresh'))}</span><strong class="date-card__value">${esc(nextLong)}</strong><span class="date-card__meta">${esc(t(lang, 'stockRefreshNote', { date: formatDate(dates.stockNextISO, lang, 'medium') }))}</span></div>
          </div>
        </div>

        <div class="callout callout--brand">
          <div class="callout__body">
            <span class="callout__icon">${icon('info')}</span>
            <div>
              <p class="callout__title">${esc(t(lang, 'indicativeNotice'))}</p>
              <p class="callout__text">${esc(t(lang, 'indicativeHelp', { phone: pharmacy.phoneDisplay }))}</p>
            </div>
          </div>
          <a class="btn btn--brand" href="${pharmacy.phoneHref}">${icon('phone')}<span>${esc(t(lang, 'stockCallButton', { phone: pharmacy.phoneDisplay }))}</span></a>
        </div>

        <div class="controls">
          <div class="search-field">
            <label class="sr-only" for="stock-search">${esc(t(lang, 'stockSearchLabel'))}</label>
            ${icon('search')}
            <input id="stock-search" type="search" placeholder="${esc(t(lang, 'stockSearchPlaceholder'))}" autocomplete="off" spellcheck="false" data-stock-search>
          </div>
          <div class="filter-group" role="group" aria-label="${esc(t(lang, 'stockFilterLabel'))}">
            ${filters}
          </div>
        </div>
        <p class="result-count" id="stock-count" role="status" aria-live="polite" data-template="${esc(t(lang, 'stockCount', { shown: '{shown}', total: '{total}' }))}">${esc(t(lang, 'stockCount', { shown: counts.stock, total: counts.stock }))}</p>

        <div class="table-shell">
          <table class="data-table stock-table" data-stock-table>
            <caption class="sr-only">${esc(t(lang, 'stockTableCaption', { date: updatedLong }))}</caption>
            <thead>
              <tr>
                <th scope="col">${esc(t(lang, 'stockColMedicine'))}</th>
                <th scope="col">${esc(t(lang, 'stockColForm'))}</th>
                <th scope="col">${esc(t(lang, 'stockColCategory'))}</th>
                <th scope="col">${esc(t(lang, 'stockColStatus'))}</th>
              </tr>
            </thead>
            <tbody>
            ${rows}
            </tbody>
          </table>
        </div>

        <div class="empty-state" id="stock-empty" hidden>
          <span class="empty-state__icon">${icon('search')}</span>
          <h3>${esc(t(lang, 'stockEmptyTitle'))}</h3>
          <p>${esc(t(lang, 'stockEmptyBody', { total: counts.stock }))}</p>
          <button class="btn btn--outline" type="button" data-stock-clear>${esc(t(lang, 'clearFilters'))}</button>
        </div>

        <p class="fineprint fineprint--icon">${icon('info')}<span>${esc(t(lang, 'stockDemoNote'))}</span></p>
      </div>
    </section>`;
}

function renderPrices(page) {
  const { lang } = page;
  const effectiveLong = formatDate(dates.priceEffectiveISO, lang, 'long');
  const labels = {
    manufacturer: t(lang, 'priceColManufacturer'),
    brand: t(lang, 'priceColBrand'),
    generic: t(lang, 'priceColGeneric'),
    ptr: t(lang, 'priceColPtr'),
    ptc: t(lang, 'priceColPtc')
  };

  const rows = prices
    .map((row) => {
      const search = `${row.manufacturer} ${row.brand} ${row.generic}`.toLowerCase();
      const cell = (label, value, cls = '') =>
        `<td${cls ? ` class="${cls}"` : ''}><span class="m-label">${esc(label)}</span><span class="m-value">${esc(value)}</span></td>`;
      return `<tr data-price-row data-search="${esc(search)}">
              ${cell(labels.manufacturer, row.manufacturer, 'price-col-manufacturer')}
              ${cell(labels.brand, row.brand, 'price-col-brand')}
              ${cell(labels.generic, row.generic, 'price-col-generic')}
              <td class="price-col-price price-col-ptr"><span class="m-label">${esc(labels.ptr)}</span><span class="m-value price-value">${money(row.ptr)}</span></td>
              <td class="price-col-price price-col-ptc"><span class="m-label">${esc(labels.ptc)}</span><span class="m-value price-value">${money(row.ptc)}</span></td>
            </tr>`;
    })
    .join('\n            ');

  return `<section class="section" id="price-list" aria-labelledby="price-list-title">
      <div class="container">
        ${renderSectionHead({
          lang,
          id: 'price-list',
          num: '03',
          eyebrow: t(lang, 'priceEyebrow').replace(/^03 · /, ''),
          title: t(lang, 'priceTitle'),
          intro: t(lang, 'priceIntro'),
          annotation: t(lang, 'priceAnnotation')
        })}

        <div class="date-row date-row--single">
          <div class="date-card">
            <span class="date-card__icon">${icon('receipt')}</span>
            <div><span class="date-card__label">${esc(t(lang, 'effectiveDate'))}</span><strong class="date-card__value">${esc(effectiveLong)}</strong><span class="date-card__meta">${esc(t(lang, 'priceFormatNote'))}</span></div>
          </div>
        </div>

        <div class="def-grid">
          <article class="def-card">
            <div class="def-card__head"><span class="def-card__code">PTR</span><h3>${esc(t(lang, 'ptrTitle'))}</h3></div>
            <p>${esc(t(lang, 'ptrDefinition'))}</p>
          </article>
          <article class="def-card def-card--soft">
            <div class="def-card__head"><span class="def-card__code">PTC</span><h3>${esc(t(lang, 'ptcTitle'))}</h3></div>
            <p>${esc(t(lang, 'ptcDefinition'))}</p>
          </article>
        </div>

        <div class="controls controls--price">
          <div class="search-field">
            <label class="sr-only" for="price-search">${esc(t(lang, 'priceSearchLabel'))}</label>
            ${icon('search')}
            <input id="price-search" type="search" placeholder="${esc(t(lang, 'priceSearchPlaceholder'))}" autocomplete="off" spellcheck="false" data-price-search>
          </div>
          <p class="result-count result-count--inline" id="price-count" role="status" aria-live="polite" data-template="${esc(t(lang, 'priceCount', { shown: '{shown}', total: '{total}' }))}">${esc(t(lang, 'priceCount', { shown: counts.prices, total: counts.prices }))}</p>
        </div>

        <div class="table-shell table-shell--prices">
          <table class="data-table price-table" data-price-table>
            <caption class="sr-only">${esc(t(lang, 'priceTableCaption', { date: effectiveLong }))}</caption>
            <thead>
              <tr>
                <th scope="col" class="price-col-manufacturer">${esc(labels.manufacturer)}</th>
                <th scope="col" class="price-col-brand">${esc(labels.brand)}</th>
                <th scope="col" class="price-col-generic">${esc(labels.generic)}</th>
                <th scope="col" class="price-col-price price-col-ptr">${esc(labels.ptr)}</th>
                <th scope="col" class="price-col-price price-col-ptc">${esc(labels.ptc)}</th>
              </tr>
            </thead>
            <tbody>
            ${rows}
            </tbody>
          </table>
        </div>

        <div class="empty-state" id="price-empty" hidden>
          <span class="empty-state__icon">${icon('search')}</span>
          <h3>${esc(t(lang, 'priceEmptyTitle'))}</h3>
          <p>${esc(t(lang, 'priceEmptyBody', { total: counts.prices }))}</p>
          <button class="btn btn--outline" type="button" data-price-clear>${esc(t(lang, 'clearPriceSearch'))}</button>
        </div>

        <p class="fineprint fineprint--icon">${icon('info')}<span>${esc(t(lang, 'priceDemoNote'))}</span></p>
      </div>
    </section>`;
}

function renderPosterTeaser(page) {
  const { lang } = page;
  const posterView = target(page, 'poster', lang);
  const other = OTHER[lang];
  const otherPdf = asset(page, `assets/downloads/awadh-counter-poster-${other === 'hi' ? 'hi-' : ''}a4.pdf`);
  const ownPreview = asset(page, `assets/img/poster-preview-${lang}.webp`);

  return `<section class="section" id="counter" aria-labelledby="counter-title">
      <div class="container">
        ${renderSectionHead({
          lang,
          id: 'counter',
          num: '04',
          eyebrow: t(lang, 'posterEyebrow').replace(/^04 · /, ''),
          title: t(lang, 'posterTitle'),
          intro: t(lang, 'posterIntro'),
          annotation: t(lang, 'qrCaption'),
          arrow: 'left'
        })}
        <div class="poster-teaser">
          <a class="poster-teaser__preview" href="${posterView}" aria-label="${esc(t(lang, 'openPoster'))}">
            <span class="paper-offset" aria-hidden="true"></span>
            <img src="${ownPreview}" width="840" height="1188" loading="lazy" decoding="async" alt="${esc(t(lang, 'posterPreviewAlt'))}">
          </a>
          <div class="poster-teaser__body">
            <div class="qr-card">
              <div class="qr-card__code">
                <img src="${asset(page, 'assets/img/qr-pharmacy.svg')}" width="148" height="148" loading="lazy" decoding="async" alt="${esc(t(lang, 'posterQrAlt'))}">
              </div>
              <div class="qr-card__copy">
                <span class="qr-card__label">${esc(t(lang, 'qrUrlLabel'))}</span>
                <a class="qr-card__url" href="${SITE_URL}">${esc(SITE_URL)}</a>
                <span class="qr-card__caption">${icon('qr')}${esc(t(lang, 'qrCaption'))}</span>
              </div>
            </div>
            <div class="button-row">
              <a class="btn btn--brand" href="${posterView}">${icon('printer')}<span>${esc(t(lang, 'openPoster'))}</span></a>
              <a class="btn btn--soft" href="${asset(page, `assets/downloads/awadh-counter-poster-${lang === 'hi' ? 'hi-' : ''}a4.pdf`)}" download>${icon('download')}<span>${esc(t(lang, 'downloadPdf'))}</span></a>
            </div>
            <p class="poster-teaser__hint">${icon('info')}<span>${esc(t(lang, 'posterNote'))} · <a class="text-link" href="${otherPdf}" download>${esc(t(lang, 'otherPosterLink'))}</a></span></p>
            <p class="poster-teaser__note">${esc(t(lang, 'posterChecklist'))}</p>
          </div>
        </div>
      </div>
    </section>`;
}

function renderCorrections(page) {
  const { lang } = page;
  return `<section class="section section--last" id="corrections" aria-labelledby="corrections-title">
      <div class="container">
        <div class="corrections-card">
          <div class="corrections-card__copy">
            <p class="eyebrow"><span class="eyebrow__num">05</span><span>${esc(t(lang, 'correctionsEyebrow').replace(/^05 · /, ''))}</span></p>
            <h2 id="corrections-title">${esc(t(lang, 'correctionsTitle'))}</h2>
            <p class="corrections-card__body">${esc(t(lang, 'correctionsBody'))}</p>
            <div class="hours-line">
              <span class="hours-line__icon">${icon('clock')}</span>
              <div><span class="hours-line__label">${esc(t(lang, 'correctionsHoursLabel'))}</span><strong>${esc(t(lang, 'correctionsHours'))}</strong></div>
            </div>
            <p class="fineprint fineprint--icon">${icon('info')}<span>${esc(t(lang, 'correctionsPlaceholder'))}</span></p>
          </div>
          <div class="corrections-card__action">
            <div class="phone-block">
              <span class="phone-block__label">${icon('phone')}${esc(t(lang, 'correctionsCall'))}</span>
              <a class="phone-block__number" href="${pharmacy.phoneHref}">${esc(pharmacy.phoneDisplay)}</a>
              <a class="btn btn--brand btn--block" href="${pharmacy.phoneHref}">${icon('phone')}<span>${esc(t(lang, 'callNow', { phone: pharmacy.phoneDisplay }))}</span></a>
            </div>
            <div class="email-line">
              <span class="email-line__label">${esc(t(lang, 'correctionsEmailLabel'))}</span>
              <a href="mailto:${pharmacy.email}">${esc(pharmacy.email)}</a>
              <small>${esc(t(lang, 'correctionsEmailNote'))}</small>
            </div>
            ${sketchNote({ text: t(lang, 'correctionsAnnotation'), arrow: 'right', className: 'sketch-note--corrections' })}
          </div>
        </div>
      </div>
    </section>`;
}

function footerColumn(title, links) {
  return `<div class="footer-col">
        <h2 class="footer-col__title">${esc(title)}</h2>
        <ul class="footer-col__list">
          ${links.map((link) => `<li>${link}</li>`).join('\n          ')}
        </ul>
      </div>`;
}

function siteFooter(page) {
  const { lang } = page;
  const home = target(page, 'record', lang);
  const poster = target(page, 'poster', lang);
  const orderPage = target(page, 'order', lang);
  const other = OTHER[lang];
  const otherPage = target(page, page.key, other);
  const hash = '#licence';

  const recordLinks = [
    `<a href="${home}${hash}">${esc(t(lang, 'navLicence'))}</a>`,
    `<a href="${home}#pharmacists">${esc(t(lang, 'navPharmacists'))}</a>`,
    `<a href="${home}#stock">${esc(t(lang, 'footerStock'))}</a>`,
    `<a href="${home}#price-list">${esc(t(lang, 'footerPrice'))}</a>`
  ];
  const resourceLinks = [
    `<a href="${poster}">${esc(t(lang, 'footerPoster'))}</a>`,
    `<a href="${asset(page, `assets/downloads/awadh-counter-poster-${lang === 'hi' ? 'hi-' : ''}a4.pdf`)}" download>${esc(t(lang, 'downloadPdf'))}</a>`,
    `<a href="${orderPage}">${esc(t(lang, 'footerOrder'))}</a>`,
    `<a href="${target(page, 'order', other)}" hreflang="${other === 'hi' ? 'hi' : 'en-IN'}" lang="${other === 'hi' ? 'hi' : 'en'}">${esc(t(lang, 'footerOrder'))} · ${other === 'hi' ? 'हिंदी' : 'English'}</a>`
  ];
  const contactLinks = [
    `<a class="footer-phone" href="${pharmacy.phoneHref}">${icon('phone')}${esc(pharmacy.phoneDisplay)}</a>`,
    `<a href="mailto:${pharmacy.email}">${esc(pharmacy.email)}</a>`,
    `<span>${esc(t(lang, 'correctionsHours'))}</span>`
  ];

  return `<footer class="site-footer">
      <div class="container">
        <div class="footer-top">
          <div class="footer-brand">
            <a class="brand brand--footer" href="${home}">
              ${logoMark()}
              <span class="brand__text">
                <span class="brand__name">${esc(pharmacy.name)}</span>
                <span class="brand__sub">${esc(t(lang, 'brandSub'))}</span>
              </span>
            </a>
            <p class="footer-demo"><span class="sticker sticker--demo">${icon('info')}${esc(t(lang, 'demoBadge'))}</span></p>
            <p class="footer-disclosure">${esc(t(lang, 'footerDisclosure'))}</p>
            <p class="footer-fine">${esc(t(lang, 'footerPlaceholders'))}</p>
            <p class="footer-fine">${esc(t(lang, 'footerPhotos'))}</p>
          </div>
          <div class="footer-cols">
            ${footerColumn(t(lang, 'footerRecord'), recordLinks)}
            ${footerColumn(t(lang, 'footerResources'), resourceLinks)}
            ${footerColumn(t(lang, 'footerContact'), contactLinks)}
            <div class="footer-col">
              <h2 class="footer-col__title">${esc(t(lang, 'footerLanguage'))}</h2>
              <ul class="footer-col__list">
                <li><span class="footer-lang is-active" lang="${lang === 'hi' ? 'hi' : 'en'}">${esc(t(lang, 'localeName'))} · ${esc(t(lang, 'navLicence') === 'लाइसेंस' ? 'सक्रिय' : 'active')}</span></li>
                <li><a href="${otherPage}" hreflang="${other === 'hi' ? 'hi' : 'en-IN'}" lang="${other === 'hi' ? 'hi' : 'en'}" data-lang-link>${esc(t(lang, 'switchToOther'))}</a></li>
              </ul>
              <a class="footer-posterswap" href="${asset(page, `assets/downloads/awadh-counter-poster-${other === 'hi' ? 'hi-' : ''}a4.pdf`)}" download>${esc(t(lang, 'otherPosterLink'))} ${icon('download')}</a>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <p>${esc(t(lang, 'footerNoAffiliation'))}</p>
          <p class="footer-copy">© 2026 ${esc(t(lang, 'footerCopyright'))} · <a href="#top">${esc(t(lang, 'footerTop'))}</a></p>
        </div>
      </div>
    </footer>`;
}

function renderRecord(page) {
  const { lang } = page;
  const title =
    lang === 'hi'
      ? 'अवध हॉस्पिटल फार्मेसी — सार्वजनिक फार्मेसी रिकॉर्ड, लखनऊ'
      : 'Awadh Hospital Pharmacy — Public pharmacy record, Lucknow';
  const description =
    lang === 'hi'
      ? 'अवध हॉस्पिटल फार्मेसी, लखनऊ का सार्वजनिक, लॉगिन-मुक्त रिकॉर्ड: लाइसेंस विवरण, फार्मासिस्ट, साप्ताहिक स्टॉक और PTR व PTC सहित तिथि-युक्त अस्पताल मूल्य सूची।'
      : 'Public, login-free record of Awadh Hospital Pharmacy, Lucknow: licence details, pharmacists, weekly stock and the dated hospital price list showing PTR and PTC.';

  return `${head(page, { title, description, bodyClass: `page-record page-${lang}`, pageCss: ['record.css'] })}
  <div id="top"></div>
  ${siteHeader(page, { active: 'licence' })}
  <main id="main">
    ${renderHero(page)}
    ${renderPharmacists(page)}
    ${renderStock(page)}
    ${renderPrices(page)}
    ${renderPosterTeaser(page)}
    ${renderCorrections(page)}
  </main>
  ${siteFooter(page)}
  <script src="${asset(page, 'assets/js/record.js')}" defer></script>
  <script src="${asset(page, 'assets/js/site.js')}" defer></script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* Order transcript page                                               */
/* ------------------------------------------------------------------ */

function orderTranscriptSheet() {
  const t0 = transcript;
  const defs = t0.direction3Defs
    .map((def) => `<p class="order-def"><strong>${esc(def.term)}</strong> ${esc(def.text)}</p>`)
    .join('\n            ');

  return `<article class="order-sheet" id="order-text" aria-labelledby="sheet-title" lang="en">
          <div class="order-sheet__top">
            <p class="order-sheet__office">${esc(t0.office)}</p>
            <div class="order-sheet__ref">
              <span>Letter No.: <span class="num">${esc(t0.letterNo)}</span> <small>(${esc(t0.letterNote)})</small></span>
              <span>Date: <span class="num">${esc(t0.date)}</span></span>
            </div>
          </div>

          <h3 class="order-sheet__title" id="sheet-title">${esc(t0.title)}</h3>

          <p>${esc(t0.dpcoLead)}</p>

          <figure class="order-quote" id="dpco-25">
            <blockquote>${esc(t0.dpcoQuote)}</blockquote>
            <figcaption>${esc(t0.dpcoSource)}</figcaption>
          </figure>

          ${t0.beforeDirections.map((p) => `<p>${esc(p)}</p>`).join('\n          ')}

          <ol class="order-list">
            <li>
              <p>${esc(t0.direction1Lead)}</p>
              <ul class="order-sublist">
                ${t0.direction1Items.map((item) => `<li>${esc(item)}</li>`).join('\n                ')}
              </ul>
            </li>
            <li><p>${esc(t0.direction2)}</p></li>
            <li>
              <p>${esc(t0.direction3Lead)}</p>
              <div class="format-scroll" tabindex="0" role="region" aria-label="Prescribed price-list format: five columns">
                <table class="format-table">
                  <thead>
                    <tr>
                      ${t0.formatColumns.map((col) => `<th scope="col">${esc(col)}</th>`).join('\n                      ')}
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
                  </tbody>
                </table>
              </div>
              <div class="order-defs">
                ${defs}
              </div>
            </li>
            <li><p>${esc(t0.direction4)}</p></li>
          </ol>

          ${t0.closing.map((p) => `<p>${esc(p)}</p>`).join('\n          ')}

          <div class="order-sign">
            <p class="order-sign__mark">(Signature mark)</p>
            <p class="order-sign__name">(Dr. Roshan Jacob)</p>
            <p class="order-sign__role">Commissioner</p>
          </div>

          <div class="order-forward">
            <p>${esc(t0.letterLine)}</p>
            <p><strong>${esc(t0.forwardedLabel)}</strong></p>
            <ol class="order-forward__list">
              ${t0.forwarded.map((item) => `<li>${esc(item)}</li>`).join('\n              ')}
            </ol>
            <div class="order-sign order-sign--end">
              <p class="order-sign__mark">(Signature mark)</p>
              <p class="order-sign__name">(Dr. Roshan Jacob)</p>
              <p class="order-sign__role">Commissioner</p>
            </div>
          </div>
        </article>`;
}

function renderOrder(page) {
  const { lang } = page;
  const recordHome = target(page, 'record', lang);
  const posterPage = target(page, 'poster', lang);
  const issuedLong = formatDate(order.dateISO, lang, 'medium');
  const issuedShort = formatDate(order.dateISO, lang, 'short');

  const mapping = [
    { numeral: '1(a)', direction: t(lang, 'orderMapLicenceDirection'), where: t(lang, 'orderMapLicenceWhere'), href: `${recordHome}#licence` },
    { numeral: '1(b)', direction: t(lang, 'orderMapPharmacistDirection'), where: t(lang, 'orderMapPharmacistWhere'), href: `${recordHome}#pharmacists` },
    { numeral: '1(c)', direction: t(lang, 'orderMapStockDirection'), where: t(lang, 'orderMapStockWhere'), href: `${recordHome}#stock` },
    { numeral: '2', direction: t(lang, 'orderMapUpdatesDirection'), where: t(lang, 'orderMapUpdatesWhere'), href: `${recordHome}#price-list` },
    { numeral: '3', direction: t(lang, 'orderMapPriceDirection'), where: t(lang, 'orderMapPriceWhere'), href: `${recordHome}#price-list` },
    { numeral: '4', direction: t(lang, 'orderMapCounterDirection'), where: t(lang, 'orderMapCounterWhere'), href: `${recordHome}#counter` }
  ]
    .map(
      (row) => `<tr>
              <th scope="row" class="map-num">${esc(row.numeral)}</th>
              <td>${esc(row.direction)}</td>
              <td><a class="map-link" href="${row.href}">${esc(row.where)} ${icon('arrow-right')}</a></td>
            </tr>`
    )
    .join('\n            ');

  return `${head(page, { title: t(lang, 'orderMetaTitle'), description: t(lang, 'orderMetaDescription'), bodyClass: `page-order page-${lang}`, pageCss: ['order.css'] })}
  <div id="top"></div>
  ${siteHeader(page, { active: 'order' })}
  <main id="main">
    <section class="order-hero" aria-labelledby="order-title">
      <div class="container">
        <nav class="breadcrumb" aria-label="${lang === 'hi' ? 'ब्रेडक्रंब' : 'Breadcrumb'}">
          <a href="${recordHome}">${esc(t(lang, 'orderBreadcrumbRecord'))}</a>
          ${icon('arrow-right')}
          <span aria-current="page">${esc(t(lang, 'orderBreadcrumbCurrent'))}</span>
        </nav>
        <div class="order-hero__grid">
          <div class="order-hero__copy">
            <p class="eyebrow"><span class="eyebrow__num">§</span><span>${esc(t(lang, 'orderEyebrow'))}</span></p>
            <h1 id="order-title">${esc(t(lang, 'orderTitle'))}</h1>
            <p class="order-hero__lede">${esc(t(lang, 'orderLede'))}</p>
            <div class="button-row">
              <button class="btn btn--brand" type="button" data-print>${icon('printer')}<span>${esc(t(lang, 'orderPrint'))}</span></button>
              <a class="btn btn--soft" href="${recordHome}">${icon('arrow-right')}<span>${esc(t(lang, 'orderBackToRecord'))}</span></a>
              <a class="text-link" href="${posterPage}">${esc(t(lang, 'orderPosterLink'))}</a>
            </div>
            <div class="notice-card" role="note">
              <span class="notice-card__icon">${icon('info')}</span>
              <div>
                <p class="notice-card__title">${esc(t(lang, 'orderNoticeTitle'))}</p>
                <p>${esc(t(lang, 'orderNotice'))}</p>
                ${lang === 'hi' ? `<p class="notice-card__extra" lang="hi">${esc(t(lang, 'orderHindiNotice'))}</p>` : ''}
              </div>
            </div>
          </div>
          <aside class="order-meta-card" aria-labelledby="order-meta-heading">
            <div class="order-meta-card__head">
              <h2 id="order-meta-heading">${esc(t(lang, 'orderMetaHeading'))}</h2>
              <span class="form-chip">${esc(issuedShort)}</span>
            </div>
            <dl>
              <div><dt>${esc(t(lang, 'orderIssuedBy'))}</dt><dd>${esc(t(lang, 'orderIssuedByValue'))}</dd></div>
              <div><dt>${esc(t(lang, 'orderLetterNo'))}</dt><dd><span class="licence-number">${esc(order.letterNo)}</span><small>${esc(t(lang, 'orderLetterNote'))}</small></dd></div>
              <div><dt>${esc(t(lang, 'orderDate'))}</dt><dd>${esc(issuedLong)}</dd></div>
              <div><dt>${esc(t(lang, 'orderSignedBy'))}</dt><dd>${esc(order.signedBy)}<small>${esc(t(lang, 'orderSignedRole'))}</small></dd></div>
              <div><dt>${esc(t(lang, 'orderAddressedTo'))}</dt><dd>${esc(t(lang, 'orderAddressedToValue'))}</dd></div>
              <div><dt>${esc(t(lang, 'orderQuoted'))}</dt><dd>${esc(t(lang, 'orderQuotedValue'))}</dd></div>
            </dl>
            <p class="order-meta-card__foot">${esc(t(lang, 'orderPowers'))}</p>
          </aside>
        </div>
      </div>
    </section>

    <section class="order-body" aria-label="${esc(t(lang, 'orderTranscriptKicker'))}">
      <div class="container order-layout">
        <aside class="order-toc" aria-label="${lang === 'hi' ? 'इस पृष्ठ पर' : 'On this page'}">
          <p class="order-toc__title">${esc(t(lang, 'orderTranscriptKicker'))}</p>
          <a href="#dpco-25"><span>01</span>${lang === 'hi' ? 'DPCO अनुच्छेद 25' : 'DPCO paragraph 25'}</a>
          <a href="#order-text"><span>02</span>${lang === 'hi' ? 'आदेश का पाठ' : 'The order'}</a>
          <a href="#price-format"><span>03</span>${lang === 'hi' ? 'मूल्य सूची प्रारूप' : 'Price-list format'}</a>
          <a href="#mapping"><span>04</span>${lang === 'hi' ? 'रिकॉर्ड पर जगह' : 'On the record'}</a>
        </aside>

        <div class="order-main">
          <div class="print-head">
            <p class="print-head__label">${esc(t(lang, 'orderPrintHead'))}</p>
            <p>${esc(t(lang, 'orderOffice'))}</p>
            <p class="print-head__note">${esc(t(lang, 'orderNotice'))}</p>
          </div>

          <div class="order-sheet-head">
            <div>
              <p class="eyebrow"><span class="eyebrow__num">01</span><span>${esc(t(lang, 'orderDpcoLabel'))}</span></p>
              <h2>${esc(t(lang, 'orderTranscriptKicker'))}</h2>
            </div>
            <span class="sticker sticker--demo">${icon('info')}${esc(t(lang, 'orderTranscriptLangNote'))}</span>
          </div>

          ${orderTranscriptSheet()}

          <section class="format-summary" id="price-format" aria-labelledby="price-format-title">
            <p class="eyebrow"><span class="eyebrow__num">03</span><span>${esc(t(lang, 'orderDirectionsLabel'))}</span></p>
            <h2 id="price-format-title">${lang === 'hi' ? 'पाँच स्तंभ, दो परिभाषाएँ' : 'Five columns, two definitions'}</h2>
            <div class="format-summary__grid">
              <div class="def-card">
                <div class="def-card__head"><span class="def-card__code">PTR</span><h3>${esc(t(lang, 'ptrTitle'))}</h3></div>
                <p>${esc(t(lang, 'ptrDefinition'))}</p>
              </div>
              <div class="def-card def-card--soft">
                <div class="def-card__head"><span class="def-card__code">PTC</span><h3>${esc(t(lang, 'ptcTitle'))}</h3></div>
                <p>${esc(t(lang, 'ptcDefinition'))}</p>
              </div>
            </div>
            <p class="format-summary__note">${esc(t(lang, 'orderNotice'))}</p>
          </section>
        </div>
      </div>
    </section>

    <section class="section order-mapping" id="mapping" aria-labelledby="mapping-title">
      <div class="container">
        <header class="section-head">
          <div class="section-head__copy">
            <p class="eyebrow"><span class="eyebrow__num">04</span><span>${lang === 'hi' ? 'रिकॉर्ड पर जगह' : 'On the record'}</span></p>
            <h2 id="mapping-title">${esc(t(lang, 'orderMappingHeading'))}</h2>
            <p class="section-head__intro">${esc(t(lang, 'orderMappingLede'))}</p>
          </div>
          ${sketchNote({ text: t(lang, 'orderBackToRecord'), arrow: 'down', className: 'sketch-note--section' })}
        </header>
        <div class="table-shell mapping-shell">
          <table class="data-table mapping-table">
            <caption class="sr-only">${esc(t(lang, 'orderMappingHeading'))}</caption>
            <thead>
              <tr>
                <th scope="col">${lang === 'hi' ? 'क्र.' : 'No.'}</th>
                <th scope="col">${esc(t(lang, 'orderMapDirection'))}</th>
                <th scope="col">${esc(t(lang, 'orderMapWhere'))}</th>
              </tr>
            </thead>
            <tbody>
            ${mapping}
            </tbody>
          </table>
        </div>
        <div class="button-row order-mapping__actions">
          <a class="btn btn--brand" href="${recordHome}">${icon('arrow-right')}<span>${esc(t(lang, 'orderBackToRecord'))}</span></a>
          <a class="btn btn--soft" href="${posterPage}">${icon('qr')}<span>${esc(t(lang, 'orderPosterLink'))}</span></a>
        </div>
      </div>
    </section>
  </main>
  ${siteFooter(page)}
  <script src="${asset(page, 'assets/js/site.js')}" defer></script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* Poster pages                                                        */
/* ------------------------------------------------------------------ */

function renderPoster(page) {
  const { lang } = page;
  const other = OTHER[lang];
  const otherPoster = target(page, 'poster', other);
  const stockShort = formatDate(dates.stockUpdatedISO, lang, 'short');
  const priceShort = formatDate(dates.priceEffectiveISO, lang, 'short');
  const home = target(page, 'record', lang);
  const pdf = asset(page, `assets/downloads/awadh-counter-poster-${lang === 'hi' ? 'hi-' : ''}a4.pdf`);
  const otherPdf = asset(page, `assets/downloads/awadh-counter-poster-${other === 'hi' ? 'hi-' : ''}a4.pdf`);

  const checks = [
    t(lang, 'posterCheckLicence'),
    t(lang, 'posterCheckPharmacists'),
    t(lang, 'posterCheckStock'),
    t(lang, 'posterCheckPrice')
  ]
    .map((item) => `<li>${icon('check')}<span>${esc(item)}</span></li>`)
    .join('\n            ');

  const licences = pharmacy.licences
    .map(
      (licence) => `<p><span>${esc(licence.form)}</span> <strong class="licence-number">${esc(licence.number)}</strong></p>`
    )
    .join('\n            ');

  return `${head(page, {
    title: t(lang, 'posterPageTitle'),
    description: t(lang, 'posterMetaDescription'),
    bodyClass: `page-poster page-poster--${lang}`,
    pageCss: ['poster.css'],
    preload: lang === 'hi' ? ['kalam-bold.woff2', 'noto-sans-devanagari.woff2'] : []
  })}
  <div id="top"></div>
  <header class="poster-toolbar no-print">
    <div class="poster-toolbar__inner">
      <a class="poster-toolbar__back" href="${home}#counter">${icon('arrow-right', 'icon--back')}<span>${esc(t(lang, 'backToRecord'))}</span></a>
      <span class="poster-toolbar__title">${esc(t(lang, 'posterToolbarTitle'))}</span>
      <div class="poster-toolbar__actions">
        <a class="btn btn--ghost btn--sm" href="${otherPoster}" hreflang="${other === 'hi' ? 'hi' : 'en-IN'}" lang="${other === 'hi' ? 'hi' : 'en'}">${esc(t(lang, 'otherPosterPrint'))}</a>
        <a class="btn btn--soft btn--sm" href="${pdf}" download>${icon('download')}<span>${esc(t(lang, 'downloadPdf'))}</span></a>
        <button class="btn btn--brand btn--sm" type="button" data-print>${icon('printer')}<span>${esc(t(lang, 'printPoster'))}</span></button>
      </div>
    </div>
  </header>

  <main class="poster-stage" id="main">
    <div class="poster-scale" id="poster-scale">
      <article class="poster poster--${lang}" id="counter-poster" aria-label="${esc(t(lang, 'posterPageTitle'))}">
        <header class="poster__masthead">
          <div class="poster__brand">
            ${logoMark('poster__mark')}
            <div>
              <p class="poster__pharmacy">${esc(pharmacy.name)}</p>
              <p class="poster__location">${esc(t(lang, 'posterLabelRecord'))} · ${esc(t(lang, 'posterFooterAddressLabel'))}</p>
            </div>
          </div>
          <div class="poster__masthead-right">
            <span class="poster__tag">${esc(t(lang, 'publicBadge'))}</span>
            <span class="poster__tag poster__tag--demo">${esc(t(lang, 'demoShort'))}</span>
          </div>
        </header>

        <div class="poster__rule" aria-hidden="true"></div>

        <section class="poster__lead">
          <p class="poster__kicker">${esc(t(lang, 'posterKicker'))}</p>
          <h1 class="poster__headline">${esc(t(lang, 'posterHeadline'))}<span class="poster__scribble" aria-hidden="true"></span></h1>
          <p class="poster__intro">${esc(t(lang, 'posterIntro'))}</p>
        </section>

        <section class="poster__scan" aria-label="${esc(t(lang, 'posterScanLabel'))}">
          <div class="poster__scan-copy">
            <p class="poster__scan-label">${esc(t(lang, 'posterScanLabel'))}</p>
            <a class="poster__url" href="${SITE_URL}"><span>${esc(t(lang, 'posterUrlLine1'))}</span><span>${esc(t(lang, 'posterUrlLine2'))}</span></a>
            <p class="poster__nologin">${icon('check')}${esc(t(lang, 'posterNoLogin'))}</p>
            <div class="poster__mini-checks">
              <span>${esc(t(lang, 'lastUpdated'))}: ${esc(stockShort)}</span>
              <span>${esc(t(lang, 'effectiveDate'))}: ${esc(priceShort)}</span>
            </div>
          </div>
          <figure class="poster__qr">
            <img src="${asset(page, 'assets/img/qr-pharmacy.svg')}" width="168" height="168" alt="${esc(t(lang, 'posterQrAlt'))}">
            <figcaption>${esc(t(lang, 'posterQrCaption'))}</figcaption>
          </figure>
        </section>

        <section class="poster__details" aria-label="${esc(t(lang, 'posterChecksHeading'))}">
          <div class="poster__detail">
            <h2>${esc(t(lang, 'posterChecksHeading'))}</h2>
            <ul class="poster__checks">
            ${checks}
            </ul>
          </div>
          <div class="poster__detail poster__detail--help">
            <h2>${esc(t(lang, 'posterCorrectionsHeading'))}</h2>
            <a class="poster__phone" href="${pharmacy.phoneHref}">${esc(pharmacy.phoneDisplay)}</a>
            <p class="poster__hours">${esc(t(lang, 'posterHours'))}</p>
            <p class="poster__ask">${esc(t(lang, 'posterCorrectionsAsk'))}</p>
          </div>
        </section>

        <p class="poster__escalation">${icon('info')}<span>${esc(t(lang, 'posterCorrectionsEscalation'))}</span></p>

        <footer class="poster__end">
          <div class="poster__end-grid">
            <div>
              <p class="poster__end-label">${esc(t(lang, 'posterPremisesLabel'))}</p>
              <p class="poster__address">${esc(pharmacy.address)}</p>
            </div>
            <div>
              <p class="poster__end-label">${esc(t(lang, 'posterLicencesLabel'))}</p>
              <div class="poster__licences">
              ${licences}
              </div>
            </div>
          </div>
          <p class="poster__legal">${esc(t(lang, 'posterLegal'))}</p>
        </footer>
      </article>
    </div>
    <p class="poster-hint no-print">${esc(t(lang, 'posterScreenHint'))}</p>
  </main>
  <script src="${asset(page, 'assets/js/poster.js')}" defer></script>
  <script src="${asset(page, 'assets/js/site.js')}" defer></script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* Build                                                               */
/* ------------------------------------------------------------------ */

const outputs = [
  [PAGES.recordEn, renderRecord(PAGES.recordEn)],
  [PAGES.recordHi, renderRecord(PAGES.recordHi)],
  [PAGES.orderEn, renderOrder(PAGES.orderEn)],
  [PAGES.orderHi, renderOrder(PAGES.orderHi)],
  [PAGES.posterEn, renderPoster(PAGES.posterEn)],
  [PAGES.posterHi, renderPoster(PAGES.posterHi)]
];

for (const [page, html] of outputs) {
  const destination = join(ROOT, page.file);
  await mkdir(dirname(destination), { recursive: true });
  // Remove accidental triple blank lines from optional template branches.
  const cleaned = html.replace(/\n{3,}/g, '\n\n');
  await writeFile(destination, cleaned, 'utf8');
  console.log(`built ${page.file}`);
}

// A tiny root 404 for GitHub Pages: keeps visitors inside the record.
const notFound = `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page not found — Awadh Hospital Pharmacy public record</title>
  <link rel="icon" href="/design7/assets/img/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/design7/assets/css/base.css">
</head>
<body class="page-404">
  <main id="main" class="not-found">
    <span class="not-found__code">404</span>
    <h1>This page has wandered off the canvas.</h1>
    <p>The public record for Awadh Hospital Pharmacy is still open — no login needed.</p>
    <p class="not-found__note">Demonstration record — Awadh Hospital Pharmacy is a fictional pharmacy and all details are sample data.</p>
    <a class="btn btn--brand" href="/design7/">Open the public record</a>
  </main>
</body>
</html>
`;
await writeFile(join(ROOT, '404.html'), notFound, 'utf8');
console.log('built 404.html');

if (DEMO) {
  console.log(
    `demo checks: ${counts.stock} stock (${counts.stockIn} in, ${counts.stockLow} low, ${counts.stockOut} out), ${counts.prices} prices, ${counts.pharmacists} pharmacists`
  );
}
