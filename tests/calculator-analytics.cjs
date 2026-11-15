const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const host = process.env.CALCULATOR_SITE_HOST || 'trsolutions.dev';
const root = path.resolve(process.env.CALCULATOR_BUILD_DIR || 'dist');
const tracker = fs.readFileSync(process.env.UMAMI_TRACKER || '/tmp/umami-tracker.js', 'utf8');
(async () => {
 const browser = await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try {
  async function setup(privacy, blocked = false, hostname = host) {
   const ctx = await browser.newContext(), packets = [], errors = [];
   if (privacy) await ctx.addInitScript(kind => Object.defineProperty(navigator, kind, {value:kind === 'doNotTrack' ? '1' : true}), privacy);
   await ctx.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.hostname === 'umi.trsolutions.dev') {
     if (url.pathname === '/script.js') return blocked ? route.abort() : route.fulfill({body:tracker,contentType:'application/javascript'});
     if (url.pathname === '/api/send') { packets.push(req.postDataJSON()); return route.fulfill({json:{}}); }
    }
    if (url.hostname === hostname) {
     let file = path.join(root, decodeURIComponent(url.pathname));
     if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
     if (fs.existsSync(file)) return route.fulfill({path:file,contentType:({'.js':'application/javascript','.html':'text/html','.css':'text/css'})[path.extname(file)]});
    }
    return route.abort();
   });
   const page = await ctx.newPage();page.on('pageerror', e => errors.push(e.message));
   await page.goto('https://' + hostname + '/ai-calculator/?summary=PRIVATE_CALCULATOR&utm_source=calculator-test#private', {waitUntil:'networkidle'});
   await page.waitForFunction(() => window.siteAnalytics && document.querySelector('#results .row-button'), null, {timeout:4000});
   if (!blocked) await page.waitForFunction(() => window.umami, null, {timeout:4000});
   return {ctx,page,packets,errors};
  }
  const f = await setup();
  assert.ok(f.packets.some(p => p.type === 'event' && !p.payload.name),'automatic pageview');
  assert.equal(f.packets.filter(p => p.payload.name === 'calculator_start').length,0,'initial render is not usage');
  const scriptId = await f.page.locator('script[data-website-id]').getAttribute('data-website-id');
  assert.equal(scriptId,host.includes('gr8ful')?'0320ae5e-999d-4c4a-a9ec-afd85ae75951':'e337d84a-140e-4385-b49d-e07b22174023');
  await f.page.locator('#hosting-cost').fill('837216.543');
  await f.page.locator('#hosting-margin').fill('77.89');
  await f.page.waitForTimeout(750);
  await f.page.locator('#provider').selectOption({index:1});
  await f.page.locator('button[type="reset"]').first().click();
  await f.page.locator('#results .row-button').first().click();
  assert.equal(await f.page.locator('#details').evaluate(el=>el.open),true,'calculator details still work');
  const source = f.page.locator('#detail-content a').first();
  await source.evaluate(el=>el.addEventListener('click',e=>e.preventDefault(),{once:true}));
  await source.click();
  await f.page.locator('#details .close-button').click();
  await f.page.locator('#model-apis').click();
  await f.page.locator('#input-tokens').fill('726315.891');
  await f.page.locator('#wallet-margin').fill('66.78');
  await f.page.waitForTimeout(750);
  await f.page.locator('#provider').selectOption('aws');
  await f.page.locator('#sovereign').check();
  assert.equal(await f.page.locator('#empty').isVisible(),true,'empty combination shown');
  await f.page.locator('#sovereign').uncheck();
  await f.page.locator('[data-brand-contact]').first().evaluate(el=>el.addEventListener('click',e=>e.preventDefault(),{once:true}));
  await f.page.locator('[data-brand-contact]').first().click();
  await f.page.waitForTimeout(100);
  const names=f.packets.map(p=>p.payload.name).filter(Boolean);
  for(const event of ['calculator_start','calculator_filter_change','calculator_filters_reset','calculator_details_open','calculator_pricing_open','calculator_assumptions_change','calculator_source_click','calculator_mode_change','calculator_enquiry_click','calculator_empty_results'])assert.ok(names.includes(event),event+' captured');
  assert.equal(names.filter(n=>n==='calculator_start').length,1,'usage start once');
  assert.ok(f.packets.some(p=>p.payload.data?.section==='hosting'&&p.payload.name==='calculator_assumptions_change'));
  assert.ok(f.packets.some(p=>p.payload.data?.section==='tokens'&&p.payload.name==='calculator_assumptions_change'));
  assert.ok(f.packets.some(p=>p.payload.data?.section==='wallet'&&p.payload.name==='calculator_assumptions_change'));
  const serialized=JSON.stringify(f.packets);
  for(const secret of ['PRIVATE_CALCULATOR','837216.543','77.89','726315.891','66.78'])assert.ok(!serialized.includes(secret),'private input excluded: '+secret);
  assert.ok(f.packets.some(p=>p.payload.url.includes('utm_source=calculator-test')),'campaign retained');
  for(const packet of f.packets.filter(p=>p.payload.name?.startsWith('calculator_')))for(const key of Object.keys(packet.payload.data))assert.ok(['page','mode','section','control'].includes(key),'allowlisted context only');
  assert.deepEqual(f.errors,[]);await f.ctx.close();
  for(const privacy of ['globalPrivacyControl','doNotTrack']) {
   const f=await setup(privacy);await f.page.locator('#model-apis').click();await f.page.locator('#input-tokens').fill('726315.891');await f.page.waitForTimeout(750);assert.equal(f.packets.length,0,privacy+' suppresses pageviews and events');assert.deepEqual(f.errors,[]);await f.ctx.close();
  }
  const blocked=await setup(null,true);await blocked.page.locator('#model-apis').click();await blocked.page.locator('#api-results .row-button').first().click();assert.equal(await blocked.page.locator('#details').evaluate(el=>el.open),true);assert.deepEqual(blocked.errors,[]);await blocked.ctx.close();
  const preview=await setup(null,false,'preview.example');await preview.page.locator('#model-apis').click();assert.equal(preview.packets.length,0,'preview host excluded');await preview.ctx.close();
  console.log(JSON.stringify({host,passed:true,events:[...new Set(names)],privacy:'DNT/GPC and numeric/query privacy passed',calculator:'modes, filters, reset, pricing and modal still functional',submissions:'all collector delivery mocked; no enquiry or payment'}));
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
