const filterForm = document.querySelector('#filters');
const { model, size, provider, ownership } = filterForm.elements;
const sovereign = document.querySelector('#sovereign');
const results = document.querySelector('#results');
const apiResults = document.querySelector('#api-results');
const runtimeMode = document.querySelector('#runtime-mode');
const apiMode = document.querySelector('#model-apis');
const inputTokens = document.querySelector('#input-tokens');
const outputTokens = document.querySelector('#output-tokens');
const resultCount = document.querySelector('#result-count');
const region = document.querySelector('#table-region');
const empty = document.querySelector('#empty');
const scrollHint = document.querySelector('#scroll-hint');
const dialog = document.querySelector('#details');
const detailContent = document.querySelector('#detail-content');

const runtimeProviders = Object.keys(providers).filter(key => providers[key].country === 'AU');
const quoteProvider = document.querySelector('#quote-provider');
const hostingCost = document.querySelector('#hosting-cost');
const hostingPlanNote = document.querySelector('#hosting-plan-note');
const hostingEstimate = document.querySelector('#hosting-estimate');
const hostingAssumptions = document.querySelector('#hosting-assumptions');
const walletAssumptions = document.querySelector('#wallet-assumptions');
const [walletFx, walletOverhead, walletFee, walletMargin] = walletAssumptions.querySelectorAll('input');
const [, hostingOverhead, hostingUtilisation, hostingMargin] = hostingAssumptions.querySelectorAll('input');
let runtimeChoice = { model: 'GLM-5.3', size: '753B' };
let visibleRows = [];
let quotePlanKey;

const australianApis = tokenCatalogue.filter(row => row.country === 'AU' && providers[row.provider]?.country === 'AU');
let showApis;
const durations = [
  { label: '1 minute', minutes: 1 }, { label: '1 hour', minutes: 60 },
  { label: '1 day', minutes: 1440 }, { label: '5 days', minutes: 7200 },
  { label: '7 days', minutes: 10080 }, { label: '20 days', minutes: 28800 },
  { label: '30 days', minutes: 43200 },
];
const ownershipLabels = {
  au: 'Sovereign Australian',
  foreign: 'Australian data resident — foreign owned',
  pending: 'Australian hosted — ownership unverified',
};
const billingClasses = { 'Reserved': 'reserved', 'On-demand': 'on-demand', 'Quote only': 'quote' };
const aud = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 0 });
const audCents = new Intl.NumberFormat('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const usd = new Intl.NumberFormat('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

function usdPrice(value) {
  return value > 0 && value < 0.0001 ? '&lt; US$0.0001' : 'US$' + usd.format(value);
}

function dollars(amount, withCents = false) {
  return 'A$' + (withCents ? audCents : aud).format(amount);
}

function runtimePrice(rate, minutes) {
  return dollars(rate.amount * minutes / rate.minutes, minutes <= 60);
}

function icon(name) {
  return `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function setOptions(select, options) {
  const value = select.value;
  select.replaceChildren(select.options[0], ...options.map(([key, label]) => new Option(label, key)));
  select.value = options.some(([key]) => value === key) ? value : '';
}

function updateSizes() {
  const variants = runtimeModels.filter(row => row.model === model.value);
  setOptions(size, variants.map(row => [row.size, row.size]));
  if (!size.value) size.value = variants[0]?.size ?? '';
}

function monthlyCost(rate) {
  return rate.amount * durations.at(-1).minutes / rate.minutes;
}

function runtimeRows() {
  const selected = runtimeModels.find(row => row.model === model.value && row.size === size.value);
  if (!selected) return [];
  return runtimeProviders.map(key => {
    const plan = runtimePlans
      .filter(item => item.provider === key && item.memoryGB >= selected.memoryGB)
      .sort((a, b) => monthlyCost(a.rate) - monthlyCost(b.rate))[0];
    return {
      ...selected, ...plan, id: key, provider: key, modelMemoryGB: selected.memoryGB,
      billing: plan?.billing ?? 'Quote only',
    };
  }).sort((a, b) => (a.rate ? monthlyCost(a.rate) : Infinity) - (b.rate ? monthlyCost(b.rate) : Infinity)
    || providers[a.provider].name.localeCompare(providers[b.provider].name));
}

function targetPrice(cost, margin, fee = 0) {
  const remaining = 1 - (margin + fee) / 100;
  return remaining > 0 ? cost / remaining : NaN;
}

function customerPrice(amount) {
  return dollars(Math.ceil((amount - 1e-9) * 100) / 100, true);
}

function renderHostingQuote() {
  const row = visibleRows.find(item => item.provider === quoteProvider.value);
  if (!row) return;
  const key = `${row.provider}:${row.rate?.amount ?? 'quote'}:${row.rate?.minutes ?? ''}`;
  if (quotePlanKey !== key) {
    hostingCost.value = row.rate ? monthlyCost(row.rate).toFixed(2) : '';
    quotePlanKey = key;
  }
  const valid = [...hostingAssumptions.querySelectorAll('input')].every(input => input.validity.valid);
  const allIn = hostingCost.valueAsNumber + hostingOverhead.valueAsNumber;
  const utilisation = hostingUtilisation.valueAsNumber / 100;
  const margin = hostingMargin.valueAsNumber;
  const billableHours = durations.at(-1).minutes / 60 * utilisation;
  hostingEstimate.innerHTML = valid ? `
    <div><dt>Monthly operating cost</dt><dd>${dollars(allIn, true)}</dd></div>
    <div><dt>Target monthly revenue</dt><dd>${customerPrice(targetPrice(allIn, margin))}</dd></div>
    <div><dt>Break-even per billed hour</dt><dd>${customerPrice(allIn / billableHours)}</dd></div>
    <div><dt>Target price per billed hour</dt><dd>${customerPrice(targetPrice(allIn / billableHours, margin))}</dd></div>` : '';
  const basis = row.commitment ? ` Supplier commitment ${minimum(row)}.` : '';
  hostingPlanNote.textContent = valid
    ? `Monthly revenue covers the entered supplier and operating costs at the target margin. Hourly pricing spreads that revenue across ${audCents.format(billableHours)} billable hours.${basis}`
    : `Enter a valid supplier cost and assumptions. For an hourly quote, multiply by expected paid hours to get monthly supplier cost.${basis}`;
}

function minimum(row) {
  return row.commitment === undefined ? (row.rate && row.billing === 'On-demand' ? 'Usage billed' : 'Confirm terms') : `${dollars(row.commitment)} · ${row.term}`;
}

function renderRow(row) {
  // Templates use editorial catalogue data only. Filter input values never become HTML.
  const host = providers[row.provider];
  const priced = Boolean(row.rate);
  const ownershipTag = {
    au: `${icon('shield')} Sovereign Australian`,
    foreign: 'Foreign owned',
    pending: 'Ownership unverified',
  }[host.ownership];
  const prices = priced
    ? durations.map(({ minutes }, index) => `<td class="numeric price${index === durations.length - 1 ? ' month' : ''}">${runtimePrice(row.rate, minutes)}</td>`).join('')
    : '<td colspan="7" class="quote-cell"><span class="quote-label">Quote required</span></td>';
  return `<tr data-rate="${priced ? 'priced' : 'quote'}">
    <th scope="row"><button type="button" class="row-button" data-row="${row.id}" aria-haspopup="dialog" aria-label="View ${row.variant} at ${host.name}">${row.variant} ${icon('arrow')}</button>${priced ? '<span class="minor">Estimated fit</span>' : ''}</th>
    <td class="size">${row.size}${row.sizeNote ? `<span class="minor">${row.sizeNote}</span>` : ''}</td>
    <td class="provider-name">${host.name}</td>
    <td><span class="tag ${host.ownership}">${ownershipTag}</span>${host.ownership === 'foreign' ? '<span class="minor">Australian data resident</span>' : ''}</td>
    <td class="location">${host.location}</td>
    <td><span class="tag ${billingClasses[row.billing]}">${row.billing}</span>${row.commitment ? `<span class="minor">Min. ${minimum(row)}</span>` : ''}</td>
    ${prices}
  </tr>`;
}

function renderApiRow(row) {
  const host = providers[row.provider];
  const quoted = row.input === undefined || row.output === undefined;
  const valid = inputTokens.validity.valid && outputTokens.validity.valid;
  const estimated = row.input * (inputTokens.valueAsNumber || 0) + row.output * (outputTokens.valueAsNumber || 0);
  const inAud = row.currency === 'AUD';
  const upstream = value => inAud ? dollars(value, true) : usdPrice(value);
  const total = quoted ? 'Check pricing' : valid ? upstream(estimated) : 'Enter valid volumes';
  const walletValid = [...walletAssumptions.querySelectorAll('input')].every(input => input.validity.valid);
  const cost = estimated * (inAud ? 1 : walletFx.valueAsNumber) + walletOverhead.valueAsNumber;
  const price = targetPrice(cost, walletMargin.valueAsNumber, walletFee.valueAsNumber);
  const topUp = quoted ? 'Check pricing' : (valid && walletValid && Number.isFinite(price) ? customerPrice(price) : 'Check assumptions');
  return `<tr>
    <th scope="row"><button type="button" class="row-button" data-row="${row.id}" aria-haspopup="dialog">${row.variant} ${icon('arrow')}</button>${row.rateNote ? `<span class="minor">${row.rateNote}</span>` : ''}</th>
    <td class="provider-name">${row.service}</td>
    <td><span class="tag ${host.ownership}">${host.ownership === 'au' ? 'Sovereign Australian' : host.ownership === 'pending' ? 'Ownership unverified' : 'Foreign owned'}</span><span class="minor">Australian inference</span></td>
    <td>${row.location}<span class="minor">${row.route}</span></td>
    <td><span class="tag on-demand">Pay per token</span></td>
    <td class="numeric price">${row.input === undefined ? '—' : upstream(row.input)}</td>
    <td class="numeric price">${row.output === undefined ? '—' : upstream(row.output)}</td>
    <td class="numeric price">${total}</td>
    <td class="numeric month price">${topUp}</td>
  </tr>`;
}

function render() {
  const rows = showApis ? australianApis : runtimeRows();
  const matching = rows.filter(row => {
    const host = providers[row.provider];
    return (!model.value || row.model === model.value)
      && (showApis || !size.value || row.size === size.value)
      && (!provider.value || row.provider === provider.value)
      && (!ownership.value || host.ownership === ownership.value)
      && (!sovereign.checked || host.ownership === 'au');
  });

  visibleRows = matching;
  const noMatches = matching.length === 0;
  if (showApis) {
    apiResults.innerHTML = matching.map(renderApiRow).join('');
    document.querySelector('#api-count').textContent = optionCount(matching.length);
    document.querySelector('#token-controls').hidden = noMatches;
    document.querySelector('#prepaid-pricing').hidden = noMatches;
    document.querySelector('#api-table-region').hidden = noMatches;
    document.querySelector('#api-scroll-hint').hidden = noMatches;
  } else {
    results.innerHTML = matching.map(renderRow).join('');
    resultCount.textContent = optionCount(matching.length);
    region.hidden = noMatches;
    scrollHint.hidden = noMatches;
    region.scrollLeft = 0;
    runtimeChoice = { model: model.value, size: size.value };
    document.querySelector('#runtime-pricing').hidden = noMatches;
    document.querySelector('#hosting-pricing-link').hidden = noMatches;
    const previous = quoteProvider.value;
    quoteProvider.replaceChildren(...matching.map(row => new Option(providers[row.provider].name, row.provider)));
    quoteProvider.value = matching.some(row => row.provider === previous) ? previous : (matching[0]?.provider ?? '');
    renderHostingQuote();
  }
  empty.hidden = !noMatches;
  empty.querySelector('p').textContent = showApis && sovereign.checked
    ? 'The listed APIs matching these filters have no verified Australian ownership or control.'
    : 'Try a different filter combination or start with all options.';
}

function optionCount(count) {
  return `${count} ${count === 1 ? 'option' : 'options'}`;
}

function selectMode(api) {
  const modeChanged = api !== showApis;
  showApis = api;
  runtimeMode.setAttribute('aria-pressed', String(!api));
  apiMode.setAttribute('aria-pressed', String(api));
  document.querySelector('#runtime-comparison').hidden = api;
  document.querySelector('#runtime-foot').hidden = api;
  document.querySelector('#api-comparison').hidden = !api;
  const modelRows = api ? australianApis : runtimeModels;
  const models = [...new Set(modelRows.map(row => row.model))].sort();
  const keys = api ? [...new Set(australianApis.map(row => row.provider))] : [...runtimeProviders];
  keys.sort((a, b) => providers[a].name.localeCompare(providers[b].name));
  model.options[0].hidden = !api;
  setOptions(model, models.map(value => [value, value]));
  setOptions(provider, keys.map(key => [key, providers[key].name]));
  size.disabled = api;
  size.options[0].textContent = api ? 'Sizes undisclosed' : 'Choose size';
  size.options[0].hidden = !api;
  if (api) {
    if (modeChanged) model.value = '';
    size.value = '';
  } else {
    model.value = runtimeChoice.model;
    updateSizes();
    size.value = runtimeChoice.size;
  }
  render();
}

runtimeMode.addEventListener('click', () => selectMode(false));
apiMode.addEventListener('click', () => selectMode(true));
window.addEventListener('hashchange', () => {
  if (location.hash === '#model-apis') selectMode(true);
});
document.querySelector('a[href="#model-apis"]').addEventListener('click', () => selectMode(true));
inputTokens.addEventListener('input', render);
outputTokens.addEventListener('input', render);
walletAssumptions.addEventListener('input', render);
hostingAssumptions.addEventListener('input', renderHostingQuote);
quoteProvider.addEventListener('change', renderHostingQuote);

model.addEventListener('change', () => { if (!showApis) updateSizes(); });
filterForm.addEventListener('change', render);
sovereign.addEventListener('change', () => {
  if (sovereign.checked && ownership.value !== 'au') ownership.value = '';
  ownership.disabled = sovereign.checked;
  render();
});
filterForm.addEventListener('reset', () => {
  const fromEmpty = empty.contains(document.activeElement);
  // Native reset applies values after firing the reset event.
  setTimeout(() => {
    ownership.disabled = sovereign.checked;
    if (!showApis) {
      model.value = 'GLM-5.3';
      updateSizes();
    }
    render();
    if (fromEmpty) model.focus();
  }, 0);
});

document.querySelector('#calculator').addEventListener('click', event => {
  const button = event.target.closest('[data-row]');
  if (!button) return;
  const row = visibleRows.find(item => item.id === button.dataset.row);
  if (!row) return;
  const host = providers[row.provider];
  if (showApis) {
    detailContent.innerHTML = `
      <h2 id="detail-title">${row.variant}</h2>
      <p class="detail-sub">${row.service} · ${row.location}</p>
      <dl class="detail-list">
        <dt>Ownership</dt><dd>${ownershipLabels[host.ownership]}</dd>
        <dt>Billing type</dt><dd>Pay per token</dd>
        <dt>Inference route</dt><dd>${row.route}</dd>
        <dt>Deployment</dt><dd class="deployment-name">${row.deployment}</dd>
        <dt>Price basis</dt><dd>${row.priceBasis ?? 'Check provider pricing'}</dd>
      </dl>
      <p class="detail-copy">${row.note}</p>
      ${row.rateNote ? `<p class="detail-copy">${row.rateNote}. Longer prompts can use a higher rate.</p>` : ''}
      <a class="detail-source" href="${row.source}" target="_blank" rel="noopener">Inference availability ${icon('arrow')}</a>
      <a class="detail-source" href="${row.pricingSource}" target="_blank" rel="noopener">Provider pricing ${icon('arrow')}</a>
      ${row.basisSource ? `<a class="detail-source" href="${row.basisSource}" target="_blank" rel="noopener">Estimate basis ${icon('arrow')}</a>` : ''}`;
    button.focus({ preventScroll: true });
    dialog.showModal();
    return;
  }
  const note = row.rate
    ? 'The plan clears the catalogue’s memory screen. Confirm software support, throughput, availability and total costs with the provider.'
    : 'Ask the provider to size and quote the publisher checkpoint for the expected context length and simultaneous requests.';
  detailContent.innerHTML = `
    <h2 id="detail-title">${row.variant ?? `${row.model} · ${row.size}`}</h2>
    <p class="detail-sub">${host.name} · ${host.location}</p>
    <dl class="detail-list">
      <dt>Ownership</dt><dd>${ownershipLabels[host.ownership]}</dd>
      <dt>Billing type</dt><dd>${row.billing}</dd>
      <dt>Minimum commitment</dt><dd>${minimum(row)}</dd>
      <dt>Price basis</dt><dd>${row.rate ? 'Published plan · estimated model fit' : 'Quote required'}</dd>
    </dl>
    ${row.rate ? `<h3 class="runtime-title">Runtime equivalents · ex GST</h3>
      <dl class="runtime-grid">${durations.map(({ label, minutes }) =>
        `<div><dt>${label}</dt><dd>${runtimePrice(row.rate, minutes)}</dd></div>`).join('')}</dl>` : ''}
    <p class="detail-copy">${note}</p>
    <p class="detail-copy">${host.ownershipNote ?? ''}</p>
    <details class="technical"><summary>Technical details</summary><p>${row.stock} Estimated memory floor including headroom is ${row.modelMemoryGB} GB. ${row.technical ?? 'Confirm capacity with the provider.'}</p></details>
    <a class="detail-source" href="${row.source ?? host.source}" target="_blank" rel="noopener">View provider source ${icon('arrow')}</a>
    ${row.modelSource ? `<a class="detail-source" href="${row.modelSource}" target="_blank" rel="noopener">Model card ${icon('arrow')}</a>` : ''}`;
  button.focus({ preventScroll: true });
  dialog.showModal();
});

const directoryHosts = Object.values(providers)
  .filter(host => host.country === 'AU')
  .sort((a, b) => a.name.localeCompare(b.name));
document.querySelector('#provider-list').innerHTML = directoryHosts.map(host => `
  <li class="provider-card">
    <div class="provider-heading"><h3>${host.name}</h3><span class="provider-location">${host.location}</span></div>
    <span class="tag ${host.ownership}">${ownershipLabels[host.ownership]}</span>
    <p>${host.offering}</p>
    <div class="provider-links">
      <a href="${host.source}">Provider source ${icon('arrow')}</a>
      ${host.ownershipSource ? `<a href="${host.ownershipSource}">Ownership source ${icon('arrow')}</a>` : ''}
    </div>
  </li>`).join('');

selectMode(location.hash === '#model-apis');
