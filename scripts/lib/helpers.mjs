import { copy } from '../../src/i18n.mjs';

export function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Translate a dictionary key and fill {placeholders}. */
export function t(lang, key, vars = {}) {
  const value = copy[lang]?.[key];
  if (typeof value !== 'string') {
    throw new Error(`Missing copy for "${key}" in "${lang}"`);
  }
  return value.replace(/\{(\w+)\}/g, (_, name) => {
    if (!(name in vars)) throw new Error(`Missing placeholder "${name}" for "${key}"`);
    return String(vars[name]);
  });
}

/** Inline HTML helper for expressions that intentionally include markup. */
export function raw(value) {
  return value;
}

const MONEY = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function money(value) {
  return MONEY.format(value);
}

export function formatDate(iso, lang, style = 'long') {
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const date = new Date(`${iso}T00:00:00Z`);
  const options =
    style === 'long'
      ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }
      : style === 'short'
        ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }
        : { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat(locale, options).format(date);
}

export function listJoin(items, lang) {
  if (items.length < 2) return items.join('');
  const last = items.at(-1);
  const rest = items.slice(0, -1).join(', ');
  return `${rest} ${lang === 'hi' ? 'और' : 'and'} ${last}`;
}

export function indent(text, spaces) {
  const pad = ' '.repeat(spaces);
  return text
    .split('\n')
    .map((line) => (line.trim() ? pad + line : line))
    .join('\n');
}
