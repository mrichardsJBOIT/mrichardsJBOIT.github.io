/* Calculator usage only: never read or send entered costs, margins or token volumes. */
(function () {
  'use strict';
  if (!window.siteAnalytics || !document.getElementById('calculator')) return;
  var started = false, seenPricing = {}, timers = {}, emptyShown = false;
  var lastMode = mode();
  function mode() { return document.getElementById('model-apis').getAttribute('aria-pressed') === 'true' ? 'api' : 'runtime'; }
  function track(name, data) { window.siteAnalytics.track(name, Object.assign({ mode: mode() }, data)); }
  function start() { if (!started) { started = true; track('calculator_start'); } }
  function checkEmpty() {
    var shown = !document.getElementById('empty').hidden;
    if (shown && !emptyShown) track('calculator_empty_results');
    emptyShown = shown;
  }
  function modeChanged() {
    var current = mode();
    if (current !== lastMode) { lastMode = current; start(); track('calculator_mode_change'); checkEmpty(); }
  }
  function section(node) {
    if (node.closest('#hosting-assumptions')) return 'hosting';
    if (node.closest('#wallet-assumptions')) return 'wallet';
    if (node.closest('#token-controls')) return 'tokens';
  }
  function pricing(which) {
    if (!seenPricing[which]) { seenPricing[which] = true; track('calculator_pricing_open', { section: which }); }
  }
  document.addEventListener('click', function (event) {
    var target = event.target.closest && event.target.closest('button, a');
    if (!target) return;
    if (target.matches('#runtime-mode, #model-apis, a[href="#model-apis"]')) modeChanged();
    if (target.hasAttribute('data-row')) { start(); track('calculator_details_open'); }
    if (target.matches('#hosting-pricing-link')) { start(); pricing('hosting'); }
    if (target.matches('[data-brand-contact]')) { start(); track('calculator_enquiry_click'); }
    var href = target.getAttribute('href');
    if (href && /^https?:/i.test(href) && !target.matches('[data-brand-home], [data-brand-contact]')) {
      var area = target.closest('#details') ? 'details' : target.closest('#provider-list') ? 'directory' : 'reference';
      start(); track('calculator_source_click', { section: area });
    }
  });
  document.addEventListener('change', function (event) {
    var node = event.target;
    var controls = { model: 'model', size: 'size', provider: 'provider', ownership: 'ownership', sovereign: 'sovereign', 'quote-provider': 'supplier' };
    if (Object.prototype.hasOwnProperty.call(controls, node.id)) {
      start(); track('calculator_filter_change', { control: controls[node.id] }); checkEmpty();
    }
  });
  document.addEventListener('reset', function (event) {
    if (event.target.id !== 'filters') return;
    start(); track('calculator_filters_reset'); setTimeout(checkEmpty, 0);
  });
  document.addEventListener('focusin', function (event) {
    if (!event.target.closest) return;
    var which = section(event.target);
    if (which) { start(); pricing(which); }
  });
  document.addEventListener('input', function (event) {
    if (!event.target.closest) return;
    var which = section(event.target);
    if (!which || event.target.tagName !== 'INPUT') return;
    start(); clearTimeout(timers[which]);
    timers[which] = setTimeout(function () { track('calculator_assumptions_change', { section: which }); }, 600);
  });
  window.addEventListener('hashchange', modeChanged);
})();
