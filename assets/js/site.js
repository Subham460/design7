/* Shared chrome: mobile menu, language hash preservation, scroll-spy and print. */
(function () {
  'use strict';

  var toggle = document.querySelector('[data-menu-toggle]');
  var menu = document.querySelector('[data-mobile-menu]');
  var header = document.querySelector('[data-header]');
  var desktop = window.matchMedia('(min-width: 1101px)');

  function setMenu(open, restoreFocus) {
    if (!toggle || !menu) return;
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', toggle.getAttribute(open ? 'data-label-close' : 'data-label-open') || '');
    if (!open && restoreFocus) toggle.focus();
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      setMenu(menu.hidden);
    });

    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !menu.hidden) {
        setMenu(false, true);
      }
    });

    document.addEventListener('click', function (event) {
      if (!menu.hidden && header && !header.contains(event.target)) setMenu(false);
    });

    var onBreakpoint = function () {
      if (desktop.matches) setMenu(false);
    };
    if (desktop.addEventListener) desktop.addEventListener('change', onBreakpoint);
    else if (desktop.addListener) desktop.addListener(onBreakpoint);
  }

  // Keep the visitor on the equivalent page and anchor when switching language.
  document.querySelectorAll('a[data-lang-link]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (window.location.hash) link.hash = window.location.hash;
    });
  });

  // Print buttons (order transcript and poster).
  document.querySelectorAll('[data-print]').forEach(function (button) {
    button.addEventListener('click', function () {
      window.print();
    });
  });

  // Scroll-spy for the desktop toolbar on the record page.
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav-link]'));
  if (navLinks.length) {
    var sections = navLinks
      .map(function (link) {
        return document.getElementById(link.getAttribute('data-nav-link'));
      })
      .filter(Boolean);
    var ticking = false;

    function updateActive() {
      ticking = false;
      var marker = 150;
      var current = sections[0];
      sections.forEach(function (section) {
        if (section.getBoundingClientRect().top <= marker) current = section;
      });
      // At the very bottom, highlight the last section represented in the toolbar.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = sections[sections.length - 1];
      }
      navLinks.forEach(function (link) {
        var active = current && link.getAttribute('data-nav-link') === current.id;
        link.classList.toggle('is-active', Boolean(active));
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }

    window.addEventListener(
      'scroll',
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateActive);
        }
      },
      { passive: true }
    );
    updateActive();
  }
})();
