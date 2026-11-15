const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(process.env.ANALYTICS_SCRIPT || 'js/analytics.js','utf8');
function fixture(host='trsolutions.dev',privacy={}) {
 const sent=[], handlers={}, wh={};
 const window={location:new URL('https://'+host+'/contact?summary=SECRET&utm_source=newsletter#secret'),addEventListener:(n,f)=>wh[n]=f,umami:{track:(n,d)=>{sent.push([n,d]);return Promise.resolve();}},innerHeight:100,scrollY:900};
 const document={addEventListener:(n,f)=>handlers[n]=f,documentElement:{scrollHeight:1000}};
 const context={window,document,navigator:privacy,URL,URLSearchParams};
 vm.runInNewContext(source,context);
 return {window,sent,handlers,wh};
}
test('sanitizes page URLs and all referrers while retaining only campaign slugs',()=>{
 const f=fixture();
 const p=f.window.siteAnalyticsBeforeSend('event',{url:'/contact?summary=SECRET&email=person@example.com&utm_source=newsletter&utm_term=private%20text#secret',referrer:'https://other.test/readiness?summary=SECRET#private'});
 assert.equal(p.url,'/contact?utm_source=newsletter');assert.equal(p.referrer,'https://other.test/readiness');
 assert.equal(f.window.siteAnalyticsBeforeSend('event',{url:'/contact?utm_campaign=person%40example.com'}).url,'/contact');
});
test('DNT and GPC suppress both automatic payloads and custom events',()=>{
 for(const privacy of [{doNotTrack:'1'},{globalPrivacyControl:true}]){
 const f=fixture('trsolutions.dev',privacy);assert.equal(f.window.siteAnalyticsBeforeSend('event',{}),false);f.window.siteAnalytics.track('email_click');assert.equal(f.sent.length,0);
 }
});
test('development hosts and unknown event names do not emit custom events',()=>{
 const f=fixture('localhost');f.window.siteAnalytics.track('email_click');assert.equal(f.sent.length,0);
 const p=fixture();p.window.siteAnalytics.track('secret-message');assert.equal(p.sent.length,0);
});
test('event data ignores arbitrary properties and unsafe free text',()=>{
 const f=fixture();f.window.siteAnalytics.track('form_submit_success',{form:'contact-form',email:'private@example.com',message:'SECRET',destination:'/?summary=SECRET'});
 assert.equal(JSON.stringify(f.sent),JSON.stringify([['form_submit_success',{page:'/contact',form:'contact-form'}]]));
});
function anchor(href,options={}) {return {id:options.id,getAttribute:()=>href,closest:q=>q==='header'&&options.header?{}:null,matches:q=>q==='.button, .btn, [data-analytics-cta]'&&options.button,hasAttribute:()=>false};}
function click(f,href,opts={}) {
 const a=anchor(href,opts);f.handlers.click({target:{closest:()=>a}});return f.sent.at(-1);
}
test('checkout is a click, not revenue, with fixed plan and location',()=>{
 const f=fixture();const e=click(f,'https://buy.stripe.com/4gM3cx1NdcOpgMQ6ttaMU04');assert.equal(e[0],'checkout_click');assert.equal(e[1].plan,'poc');assert.ok(!('revenue' in e[1]));
});
test('email and external links never collect recipients, text, query or path',()=>{
 const f=fixture();click(f,'mailto:private@example.com?body=SECRET');assert.equal(f.sent[0][0],'email_click');assert.ok(!JSON.stringify(f.sent).includes('private'));
 const e=click(f,'https://external.test/private?summary=SECRET');assert.equal(e[0],'outbound_click');assert.equal(e[1].destination,'external.test');
});
test('readiness handoff does not capture summary',()=>{
 const f=fixture();assert.equal(click(f,'/contact?summary=SECRET',{id:'send-btn'})[0],'readiness_discuss');assert.ok(!JSON.stringify(f.sent).includes('SECRET'));
});
test('navigation and CTA classification does not interfere with navigation',()=>{
 const f=fixture();assert.equal(click(f,'/contact?summary=SECRET',{button:true})[0],'cta_click');assert.equal(f.sent[0][1].destination,'/contact');assert.equal(click(f,'/blog')[0],'navigation_click');
});
test('form starts and scroll thresholds emit once per page',()=>{
 const f=fixture();const event={target:{closest:()=>({id:'contact-form'})}};f.handlers.focusin(event);f.handlers.focusin(event);assert.equal(f.sent.length,1);
 f.wh.scroll();f.wh.scroll();assert.equal(f.sent.filter(e=>e[0]==='scroll_depth').length,4);
});
test('blocked or failed tracker never breaks interactions',()=>{
 const f=fixture();delete f.window.umami;assert.doesNotThrow(()=>f.window.siteAnalytics.track('email_click'));f.window.umami={track:()=>{throw Error('blocked')}};assert.doesNotThrow(()=>f.window.siteAnalytics.track('email_click'));
});
