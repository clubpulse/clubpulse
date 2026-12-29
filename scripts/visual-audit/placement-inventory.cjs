/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const pages=['/','/roles/players','/roles/coaches','/roles/parents','/players/analysis','/players/community','/players/wellness','/players/academy','/for-clubs','/pricing','/scores','/about','/our-story','/safeguarding','/get-started'];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const map={};const per={};
for(const p of pages){const c=await b.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});const pg=await c.newPage();
await pg.goto('http://localhost:3320'+p,{waitUntil:'load'}).catch(()=>{});await pg.waitForTimeout(800);
const h=await pg.evaluate(()=>document.body.scrollHeight);for(let y=0;y<h;y+=700){await pg.evaluate(y=>scrollTo(0,y),y);await pg.waitForTimeout(120);}
const imgs=await pg.evaluate(()=>[...document.querySelectorAll('img')].map(i=>i.getAttribute('src')||'').filter(s=>/\/site\//.test(s)).map(s=>s.replace(/^.*\/site\//,'').replace(/\?.*/,'')));
const heroTxt=await pg.evaluate(()=>[...document.querySelectorAll('canvas,video')].length);
per[p]=imgs; for(const i of imgs){(map[i]=map[i]||new Set()).add(p);} per[p+'#media']=heroTxt; await c.close();}
await b.close();
let md='# Visual placement inventory (rendered DOM, 1440px)\n\n| Asset | Placements | Pages |\n|---|---|---|\n';
for(const [k,v] of Object.entries(map).sort((a,b)=>b[1].size-a[1].size)){const n=Object.values(per).filter(x=>Array.isArray(x)).reduce((a,x)=>a+x.filter(y=>y===k).length,0);md+=`| ${k} | ${n} | ${[...v].join(', ')} |\n`;}
require('fs').writeFileSync('/tmp/audit/inventory.md',md);console.log(md);})();
