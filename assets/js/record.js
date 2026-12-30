/* Progressively enhances the static stock and price tables with search and filters. */
(function () {
  'use strict';

  function norm(value) {
    return String(value || '')
      .normalize('NFC')
      .trim()
      .toLowerCase();
  }

  function fill(template, values) {
    return String(template || '').replace(/\{(\w+)\}/g, function (_, key) {
      return values[key] === undefined ? '' : String(values[key]);
    });
  }

  /* ----------------------------- Weekly stock ----------------------------- */
  var stockTable = document.querySelector('[data-stock-table]');
  if (stockTable) {
    var stockInput = document.querySelector('[data-stock-search]');
    var stockCount = document.getElementById('stock-count');
    var stockEmpty = document.getElementById('stock-empty');
    var stockClear = document.querySelector('[data-stock-clear]');
    var stockRows = Array.prototype.slice.call(stockTable.querySelectorAll('[data-stock-row]'));
    var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-stock-filter]'));
    var stockState = { status: 'all', query: '' };

    var applyStock = function () {
      var shown = 0;
      stockRows.forEach(function (row) {
        var matchesStatus = stockState.status === 'all' || row.getAttribute('data-status') === stockState.status;
        var matchesQuery = !stockState.query || norm(row.getAttribute('data-search')).indexOf(stockState.query) !== -1;
        var visible = matchesStatus && matchesQuery;
        row.hidden = !visible;
        if (visible) shown += 1;
      });

      var total = stockRows.length;
      if (stockCount) {
        stockCount.textContent = fill(stockCount.getAttribute('data-template'), { shown: shown, total: total });
      }
      if (stockTable.parentElement) stockTable.parentElement.hidden = shown === 0;
      if (stockEmpty) stockEmpty.hidden = shown !== 0;
    };

    filterButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        stockState.status = button.getAttribute('data-stock-filter') || 'all';
        filterButtons.forEach(function (other) {
          var active = other === button;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', String(active));
        });
        applyStock();
      });
    });

    if (stockInput) {
      var onStockInput = function () {
        stockState.query = norm(stockInput.value);
        applyStock();
      };
      stockInput.addEventListener('input', onStockInput);
      stockInput.addEventListener('search', onStockInput);
    }

    if (stockClear) {
      stockClear.addEventListener('click', function () {
        stockState = { status: 'all', query: '' };
        if (stockInput) stockInput.value = '';
        filterButtons.forEach(function (button, index) {
          var active = (button.getAttribute('data-stock-filter') || 'all') === 'all';
          button.classList.toggle('is-active', active);
          button.setAttribute('aria-pressed', String(active));
        });
        applyStock();
        if (stockInput) stockInput.focus();
      });
    }

    applyStock();
  }

  /* --------------------------- Hospital price list ------------------------ */
  var priceTable = document.querySelector('[data-price-table]');
  if (priceTable) {
    var priceInput = document.querySelector('[data-price-search]');
    var priceCount = document.getElementById('price-count');
    var priceEmpty = document.getElementById('price-empty');
    var priceClear = document.querySelector('[data-price-clear]');
    var priceRows = Array.prototype.slice.call(priceTable.querySelectorAll('[data-price-row]'));

    var applyPrices = function () {
      var query = norm(priceInput ? priceInput.value : '');
      var shown = 0;
      priceRows.forEach(function (row) {
        var visible = !query || norm(row.getAttribute('data-search')).indexOf(query) !== -1;
        row.hidden = !visible;
        if (visible) shown += 1;
      });

      if (priceCount) {
        priceCount.textContent = fill(priceCount.getAttribute('data-template'), { shown: shown, total: priceRows.length });
      }
      if (priceTable.parentElement) priceTable.parentElement.hidden = shown === 0;
      if (priceEmpty) priceEmpty.hidden = shown !== 0;
    };

    if (priceInput) {
      priceInput.addEventListener('input', applyPrices);
      priceInput.addEventListener('search', applyPrices);
    }

    if (priceClear) {
      priceClear.addEventListener('click', function () {
        if (priceInput) priceInput.value = '';
        applyPrices();
        if (priceInput) priceInput.focus();
      });
    }

    applyPrices();
  }
})();
