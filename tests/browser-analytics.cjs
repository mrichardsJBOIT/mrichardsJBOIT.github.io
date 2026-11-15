const {chromium}=require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const host=process.env.SITE_HOST||'trsolutions.dev',dir=process.env.BUILT_DIR||'dist';
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try {
 const context=await browser.newContext();
 const packets=[];let postieCalls=0;
 await context.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.hostname==='umi.trsolutions.dev'&&u.pathname==='/script.js')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(process.env.UMAMI_TRACKER||'/tmp/umami-tracker.js','utf8')});
  if(u.hostname==='umi.trsolutions.dev'&&u.pathname==='/api/send'){packets.push(req.postDataJSON());return route.fulfill({json:{}});}
  if(u.hostname==='postie.duncanclaw.ai'){postieCalls++;return route.fulfill({json:{ok:true},headers:{'Access-Control-Allow-Origin':'*'}});}
  if(u.hostname===host){
   let file=path.join(dir,decodeURIComponent(u.pathname));
   if(!path.extname(file))file=path.join(file,'index.html');
   if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
   if(fs.existsSync(file))return route.fulfill({path:file,contentType:({'.html':'text/html','.js':'application/javascript','.css':'text/css'})[path.extname(file)]});
   return route.fulfill({status:404,body:'Not found'});
  }
  return route.abort();
 });
 const page=await context.newPage();
 await page.goto('https://'+host+'/contact/?summary=PRIVATE_SECRET&utm_source=newsletter#private');
 await page.waitForFunction(()=>window.umami&&window.siteAnalytics);
 await page.waitForTimeout(150);
 assert.ok(packets.some(p=>p.type==='event'&&!p.payload.name),'pageview emitted');
 assert.ok(!JSON.stringify(packets).includes('PRIVATE_SECRET'),'no summary in automatic pageview');
 assert.ok(packets.some(p=>p.payload.url.includes('utm_source=newsletter')),'campaign kept');
 if(host==='trsolutions.dev'){
  await page.locator('input[name="name"]').fill('PRIVATE_NAME');
  await page.locator('input[name="email"]').fill('private@example.invalid');
  await page.locator('textarea[name="message"]').fill('PRIVATE_MESSAGE');
  await page.locator('button[type="submit"]').click();
  await page.locator('#enquiry-next, #qualify-step').waitFor({state:'visible'});
  await page.waitForTimeout(150);
  assert.equal(postieCalls,1);
  for(const name of ['form_start','form_submit_attempt','form_submit_success'])assert.ok(packets.some(p=>p.payload.name===name),name+' emitted');
  assert.ok(!/PRIVATE_NAME|PRIVATE_MESSAGE|private@example/.test(JSON.stringify(packets)),'no contact contents collected');
  await page.goto('https://'+host+'/readiness/');
  for(const name of ['two-weeks-off','knowledge-spread','manual-workflows','automate-first'])await page.locator('[name="'+name+'"]').fill('PRIVATE_READINESS');
  await page.locator('[name="owner"]').first().check();
  await page.locator('button[type="submit"]').click();
  await page.locator('#results-card').waitFor({state:'visible'});
  await page.locator('#send-btn').click();
  await page.waitForFunction(()=>window.umami&&window.siteAnalytics);
  await page.waitForTimeout(200);
  assert.ok(packets.some(p=>p.payload.name==='readiness_complete'));
  assert.ok(packets.some(p=>p.payload.name==='readiness_discuss'));
  assert.ok(!JSON.stringify(packets).includes('PRIVATE_READINESS'),'no answers in handoff pageview or referrer');
 }
 const privacy=await context.newPage();
 await privacy.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true}));
 const before=packets.length;
 await privacy.goto('https://'+host+'/');
 await privacy.waitForFunction(()=>window.umami&&window.siteAnalytics);
 await privacy.evaluate(()=>window.siteAnalytics.track('email_click'));
 await privacy.waitForTimeout(200);
 assert.equal(packets.length,before,'GPC suppresses all payloads');
 await context.close();
 console.log(JSON.stringify({host,passed:true,capturedPayloads:packets.length,postie:'mocked; no real enquiry sent'}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
