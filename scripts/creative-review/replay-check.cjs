const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE='http://localhost:3302';
const res=[]; const ok=(n,c,d='')=>{res.push([n,c]); console.log((c?'PASS ':'FAIL ')+n+(d?' '+d:''));};
async function loaderState(p){ return p.evaluate(()=>{const l=document.querySelector('#loader'); return {has:!!l, visible: !!l && getComputedStyle(l).display!=='none' && getComputedStyle(l).visibility!=='hidden' && getComputedStyle(l).opacity!=='0' && l.getBoundingClientRect().height>0};}); }
async function playing(p,wait=700){ await p.waitForTimeout(wait); return (await loaderState(p)).visible; }
async function skipAndCheck(p,label){
  const sk=p.locator('[data-skip]').first();
  const had=await sk.count();
  if(had){ await sk.click({timeout:4000}).catch(()=>{}); }
  await p.waitForTimeout(1500);
  const st=await loaderState(p);
  const lock=await p.evaluate(()=>({o:getComputedStyle(document.documentElement).overflow+'/'+getComputedStyle(document.body).overflow}));
  await p.evaluate(()=>window.scrollTo(0,600)); await p.waitForTimeout(300);
  const sy=await p.evaluate(()=>scrollY);
  ok(label+': skip removes loader', !st.visible, JSON.stringify(st));
  ok(label+': scroll not trapped', sy>300, 'scrollY='+sy+' overflow '+lock.o);
  await p.evaluate(()=>window.scrollTo(0,0)); await p.waitForTimeout(200);
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const mk=async(w,h,extra={})=>{const c=await b.newContext({viewport:{width:w,height:h},...extra}); await c.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});}); return c;};
 const c=await mk(1440,900); const p=await c.newPage();
 let errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(BASE+'/',{waitUntil:'domcontentloaded'});
 ok('first arrival plays', await playing(p,900));
 await skipAndCheck(p,'first arrival');
 await p.reload({waitUntil:'domcontentloaded'});
 ok('refresh plays', await playing(p,900)); await skipAndCheck(p,'refresh');
 const cdp=await c.newCDPSession(p); await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 await p.reload({waitUntil:'domcontentloaded'});
 ok('hard refresh (cache disabled) plays', await playing(p,900)); await skipAndCheck(p,'hard refresh');
 for (const [name,path] of [['Analysis','/pillars/analysis'],['Academy','/pillars/academy'],['Pricing','/pricing']]) {
   await p.goto(BASE+path,{waitUntil:'networkidle'});
   const notHome=!(await loaderState(p)).visible; ok(name+' page has no homepage loader', notHome);
   await p.goBack({waitUntil:'domcontentloaded'});
   ok('Back from '+name+' to home plays', await playing(p,900)); await skipAndCheck(p,'back from '+name);
   await p.goForward({waitUntil:'domcontentloaded'}); await p.waitForTimeout(800);
   await p.goBack({waitUntil:'domcontentloaded'});
   ok('Forward then Back to home plays ('+name+')', await playing(p,900)); await skipAndCheck(p,'fwd-back '+name);
 }
 // logo click from another page (client-side nav)
 await p.goto(BASE+'/pricing',{waitUntil:'networkidle'});
 await p.locator('header a[href="/"], nav a[href="/"]').first().click();
 await p.waitForURL(BASE+'/'); 
 ok('logo click from Pricing plays', await playing(p,900)); await skipAndCheck(p,'logo click');
 // home link in nav from analysis
 await p.goto(BASE+'/pillars/analysis',{waitUntil:'networkidle'});
 const homeLink=p.locator('a[href="/"]'); 
 await homeLink.first().click(); await p.waitForURL(BASE+'/');
 ok('home link from Analysis plays', await playing(p,900)); await skipAndCheck(p,'home link');
 // five consecutive entries
 let five=[];
 for(let i=0;i<5;i++){ await p.goto(BASE+'/faq',{waitUntil:'networkidle'}); await p.goto(BASE+'/',{waitUntil:'domcontentloaded'}); const pl=await playing(p,900); five.push(pl); const sk=p.locator('[data-skip]').first(); if(await sk.count()) await sk.click().catch(()=>{}); await p.waitForTimeout(1200); }
 ok('five consecutive returns all play', five.every(Boolean), JSON.stringify(five));
 // no replay on resize/scroll/anchor/tab
 await p.setViewportSize({width:1200,height:800}); await p.waitForTimeout(600); await p.setViewportSize({width:1440,height:900}); await p.waitForTimeout(600);
 ok('no replay on resize', !(await loaderState(p)).visible);
 await p.evaluate(()=>window.scrollTo(0,2500)); await p.waitForTimeout(400); await p.evaluate(()=>window.scrollTo(0,0)); await p.waitForTimeout(600);
 ok('no replay on scroll', !(await loaderState(p)).visible);
 const anchor=p.locator('a[href^="#"]').first(); if(await anchor.count()){ await anchor.click().catch(()=>{}); await p.waitForTimeout(800); ok('no replay on anchor click', !(await loaderState(p)).visible);} else console.log('NOTE no in-page anchor found on home');
 await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));}); await p.waitForTimeout(500);
 ok('no replay on visibilitychange', !(await loaderState(p)).visible);
 // duplicate loaders
 await p.goto(BASE+'/',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(900);
 const nl=await p.evaluate(()=>document.querySelectorAll('#loader').length); ok('exactly one loader in DOM per entry', nl===1, 'count='+nl);
 await skipAndCheck(p,'dup check');
 // bfcache pageshow persisted simulation
 await p.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));}); 
 ok('pageshow persisted replays (simulated)', await playing(p,900)); await skipAndCheck(p,'pageshow');
 ok('no page errors', errs.length===0, errs.slice(0,2).join('|'));
 await c.close();
 // reduced motion
 const rc=await mk(1440,900,{reducedMotion:'reduce'}); const rp=await rc.newPage();
 await rp.goto(BASE+'/',{waitUntil:'networkidle'}); await rp.waitForTimeout(1200);
 const rs=await loaderState(rp); const h1=await rp.evaluate(()=>{const e=document.querySelector('h1'); return e? e.getBoundingClientRect().height>0 && getComputedStyle(e).opacity!=='0':false;});
 ok('reduced motion: no loader blocking, h1 visible', !rs.visible && h1, JSON.stringify(rs)+' h1='+h1);
 await rc.close();
 // mobile
 const mc=await mk(390,844,{isMobile:true,hasTouch:true}); const mp=await mc.newPage();
 await mp.goto(BASE+'/',{waitUntil:'domcontentloaded'}); ok('mobile first arrival plays', await playing(mp,900));
 await skipAndCheck(mp,'mobile'); 
 await mp.goto(BASE+'/pricing',{waitUntil:'networkidle'}); await mp.goBack({waitUntil:'domcontentloaded'});
 ok('mobile back plays', await playing(mp,900)); await skipAndCheck(mp,'mobile back');
 const ov=await mp.evaluate(()=>document.documentElement.scrollWidth-innerWidth); ok('mobile no horizontal overflow', ov<=0, 'ov='+ov);
 await mc.close(); await b.close();
 const f=res.filter(r=>!r[1]); console.log('\nTOTAL',res.length,'FAILED',f.length, f.map(x=>x[0]));
})();
