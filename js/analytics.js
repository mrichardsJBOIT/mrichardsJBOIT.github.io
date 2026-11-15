/* Cookie-free Umami instrumentation. No form values, link text or visitor IDs. */
(function () {
  'use strict';
  if (window.siteAnalytics) return;
  var production = ['gr8ful.dev', 'www.gr8ful.dev', 'trsolutions.dev', 'www.trsolutions.dev'];
  var campaigns = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  function cleanUrl(value, campaign) {
    if (!value) return '';
    try {
      var url = new URL(value, window.location.origin);
      var search = new URLSearchParams();
      if (campaign) campaigns.forEach(function (key) {
        var value = url.searchParams.get(key);
        // Campaign slugs only; never accept email addresses or free-form text.
        if (value && /^[a-z0-9_-]{1,80}$/i.test(value)) search.set(key, value);
      });
      url.search = search.toString();
      url.hash = '';
      return url.origin === window.location.origin ? url.pathname + url.search : url.origin + url.pathname + url.search;
    } catch (_) { return ''; }
  }
  window.siteAnalyticsBeforeSend = function (type, payload) {
    if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return false;
    var result = Object.assign({}, payload);
    if (result.url) result.url = cleanUrl(result.url, true);
    if (result.referrer) result.referrer = cleanUrl(result.referrer, false);
    return result;
  };
  var events = ['navigation_click', 'cta_click', 'outbound_click', 'email_click', 'phone_click', 'download_click', 'checkout_click', 'form_start', 'form_validation_error', 'form_submit_attempt', 'form_submit_success', 'form_submit_error', 'readiness_complete', 'readiness_print', 'readiness_discuss', 'scroll_depth', 'gallery_open', 'calculator_start', 'calculator_mode_change', 'calculator_filter_change', 'calculator_filters_reset', 'calculator_details_open', 'calculator_pricing_open', 'calculator_assumptions_change', 'calculator_source_click', 'calculator_enquiry_click', 'calculator_empty_results'];
  function track(name, data) {
    if (production.indexOf(window.location.hostname) < 0 || navigator.globalPrivacyControl || navigator.doNotTrack === '1' || events.indexOf(name) < 0) return;
    var safe = { page: window.location.pathname };
    ['destination', 'location', 'form', 'plan', 'percent', 'image'].forEach(function (key) {
      var value = data && data[key];
      if (typeof value === 'number' && Number.isFinite(value)) safe[key] = value;
      else if (typeof value === 'string' && /^[a-z0-9_./:-]{1,100}$/i.test(value)) safe[key] = value;
    });
    // Calculator context is fixed UI metadata, never entered values or selected labels.
    var calculatorContext = {
      mode: ['runtime', 'api'],
      control: ['model', 'size', 'provider', 'ownership', 'sovereign', 'supplier'],
      section: ['hosting', 'wallet', 'tokens', 'details', 'directory', 'reference']
    };
    if (name.indexOf('calculator_') === 0) Object.keys(calculatorContext).forEach(function (key) {
      if (data && calculatorContext[key].indexOf(data[key]) >= 0) safe[key] = data[key];
    });
    try {
      var pending = window.umami && window.umami.track(name, safe);
      if (pending && pending.catch) pending.catch(function () {});
    } catch (_) { /* Analytics must never break an interaction. */ }
  }
  window.siteAnalytics = { track: track };
  document.addEventListener('click', function (event) {
    var target = event.target.closest && event.target.closest('a, #download-btn, #gallery-grid figure');
    if (!target) return;
    if (target.matches('#download-btn')) { track('readiness_print'); return; }
    if (target.matches('#gallery-grid figure')) {
      track('gallery_open', { image: Array.prototype.indexOf.call(target.parentNode.querySelectorAll('figure'), target) + 1 }); return;
    }
    var href = target.getAttribute('href');
    if (!href) return;
    var location = target.closest('header') ? 'header' : target.closest('footer') ? 'footer' : 'content';
    if (/^mailto:/i.test(href)) { track('email_click', { location: location }); return; }
    if (/^tel:/i.test(href)) { track('phone_click', { location: location }); return; }
    var url;
    try { url = new URL(href, window.location.href); } catch (_) { return; }
    if (!/^https?:$/.test(url.protocol)) return;
    if (url.hostname === 'buy.stripe.com') {
      var plans = { '4gM9AV77x4hTcwA6ttaMU01': 'core', '4gM3cx1NdcOpgMQ6ttaMU04': 'poc', '7sY6oJ77x29L9koaJJaMU03': 'premium' };
      track('checkout_click', { plan: plans[url.pathname.slice(1)] || 'other', location: location }); return;
    }
    if (target.id === 'send-btn') { track('readiness_discuss'); return; }
    if (target.hasAttribute('download') || /\.(pdf|zip|docx?)$/i.test(url.pathname)) { track('download_click', { location: location }); return; }
    if (url.hostname !== window.location.hostname) { track('outbound_click', { destination: url.hostname, location: location }); return; }
    if (target.matches('.button, .btn, [data-analytics-cta]')) track('cta_click', { destination: url.pathname, location: location });
    else track('navigation_click', { destination: url.pathname, location: location });
  });
  var started = {};
  document.addEventListener('focusin', function (event) {
    var form = event.target.closest && event.target.closest('form');
    if (!form || ['contact-form', 'readiness-questionnaire'].indexOf(form.id) < 0 || started[form.id]) return;
    started[form.id] = true;
    track('form_start', { form: form.id });
  });
  var depths = {};
  window.addEventListener('scroll', function () {
    var height = document.documentElement.scrollHeight - window.innerHeight;
    if (height <= 0) return;
    var percent = Math.min(100, Math.round(window.scrollY / height * 100));
    [25, 50, 75, 100].forEach(function (depth) {
      if (percent >= depth && !depths[depth]) { depths[depth] = true; track('scroll_depth', { percent: depth }); }
    });
  }, { passive: true });
})();
