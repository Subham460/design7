/* Scales the A4 poster down to fit the screen; print CSS always restores 100%. */
(function () {
  'use strict';

  var poster = document.getElementById('counter-poster');
  var wrap = document.getElementById('poster-scale');
  if (!poster || !wrap) return;

  var frame = 0;

  function fit() {
    frame = 0;
    var naturalWidth = poster.offsetWidth;
    var naturalHeight = poster.offsetHeight;
    if (!naturalWidth) return;

    // The stage has 24px of total side breathing room on small screens.
    var available = Math.min(window.innerWidth - 24, 920);
    var scale = Math.min(1, Math.max(0.2, available / naturalWidth));

    poster.style.transformOrigin = 'top left';
    poster.style.transform = 'scale(' + scale + ')';
    wrap.style.width = Math.round(naturalWidth * scale) + 'px';
    wrap.style.height = Math.round(naturalHeight * scale) + 'px';
  }

  function schedule() {
    if (!frame) frame = window.requestAnimationFrame(fit);
  }

  window.addEventListener('resize', schedule);
  window.addEventListener('beforeprint', function () {
    poster.style.transform = '';
    wrap.style.width = '';
    wrap.style.height = '';
  });
  window.addEventListener('afterprint', schedule);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(schedule);
  }
  fit();
})();
