const paths = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.2 4.2"/>',
  phone: '<path d="M7.2 3.8 4.4 6.2c-.9.8-.8 2.3.1 3.9a24 24 0 0 0 9.4 9.4c1.6.9 3.1 1 3.9.1l2.4-2.8c.5-.6.4-1.6-.3-2.1l-2.7-1.8c-.6-.4-1.4-.3-1.9.2l-1.4 1.5a17 17 0 0 1-4.5-4.5l1.5-1.4c.5-.5.6-1.3.2-1.9L8.9 4.1c-.5-.7-1.5-.8-1.7-.3Z"/>',
  'arrow-right': '<path d="M4 12h15M13 6l6 6-6 6"/>',
  'arrow-down': '<path d="M12 4v15M6 13l6 6 6-6"/>',
  'arrow-up-right': '<path d="M7 17 17 7M8 7h9v9"/>',
  check: '<path d="m4.5 12.5 5 5L19.5 6.5"/>',
  printer: '<path d="M7 8V4h10v4M7 17H4.5V9.5h15V17H17"/><path d="M7 14h10v6H7z"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4.5 20h15"/>',
  book: '<path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v15H7a2.5 2.5 0 0 0-2.5 2.5v-15ZM4.5 20.5A2.5 2.5 0 0 1 7 18h12.5v3H7a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M8.5 7.5h7M8.5 11h5"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c.4-3.4 2.4-5.3 5.5-5.3s5.1 1.9 5.5 5.3"/><path d="M15.5 5.3a3 3 0 0 1 0 5.7M17 14.9c2 .7 3.2 2.4 3.5 5.1"/>',
  pill: '<path d="M8.2 4.1a4.8 4.8 0 0 1 6.8 0l4.9 4.9a4.8 4.8 0 0 1-6.8 6.8L8.2 10.9a4.8 4.8 0 0 1 0-6.8Z"/><path d="m9.7 13.6 6-6"/>',
  receipt: '<path d="M6 3.5h12v17l-2.2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 20.5v-17Z"/><path d="M9 8h6M9 11.5h6M9 15h4"/>',
  clipboard: '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6"/>',
  shield: '<path d="M12 3 4.8 6v5.7c0 4.3 2.8 7.5 7.2 9.3 4.4-1.8 7.2-5 7.2-9.3V6L12 3Z"/><path d="m8.7 12 2.1 2.1 4.5-4.5"/>',
  pin: '<path d="M12 21s6.5-5.6 6.5-11.2a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z"/><circle cx="12" cy="9.8" r="2.3"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.5 7 7.5 6 7.5-6"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5S9.6 5.8 12 3.5Z"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.4v.2"/>',
  note: '<path d="M5 4.5h14v15H5z"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.3l3.4 2"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.5v2.5H14zM18 18h2v2h-2zM18 14h2M14 18v2M18 20h.01"/>',
  chevron: '<path d="m8 10 4 4 4-4"/>',
  external: '<path d="M13 5h6v6M19 5l-8 8M11 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-5"/>',
  heart: '<path d="M12 20.2S4.5 15.7 4.5 9.8A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8c0 5.9-7.5 10.4-7.5 10.4Z"/>'
};

export function icon(name, className = '') {
  const body = paths[name];
  if (!body) throw new Error(`Unknown icon "${name}"`);
  return `<svg class="icon ${className}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

/** The plus-cross mark: a quiet pharmacy nod to the Excalidraw toolbar tile. */
export function logoMark(className = '') {
  return `<svg class="brand-mark ${className}" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" focusable="false"><rect x="1.2" y="1.2" width="25.6" height="25.6" rx="7.2" fill="currentColor"/><path d="M11.4 6.4h5.2v5H21.6v5.2h-5v5h-5.2v-5H6.4v-5.2h5V6.4Z" fill="#fff"/></svg>`;
}

/**
 * Hand-drawn pencil arrow used beside sketch annotations. Purely decorative.
 * `flip` mirrors it, `up` points upward.
 */
export function sketchArrow({ className = '', variant = 'right' } = {}) {
  const paths = {
    right:
      '<path d="M3 28c9-19 26-25 47-18 11 3.5 19 8 25 14"/><path d="M64 8c4.5 5 8.8 10.5 11 16-5.8-.8-11.2-2.1-16.5-4.2"/>',
    down:
      '<path d="M10 3c9 11 13 24 9 39-2 6-5 11-8 15"/><path d="M3 48c3.5 4 7.2 7 11 9 0-5-.3-9.6-1.2-14"/>',
    left:
      '<path d="M73 28C64 9 47 3 26 10 15 13.5 7 18 1 24"/><path d="M0 8c-4.5 5-8.8 10.5-11 16 5.8-.8 11.2-2.1 16.5-4.2" transform="translate(17 0)"/>'
  };
  return `<svg class="sketch-arrow ${className}" viewBox="0 0 80 52" width="80" height="52" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[variant] || paths.right}</svg>`;
}
