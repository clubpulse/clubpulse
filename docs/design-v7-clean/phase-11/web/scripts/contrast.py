import asyncio, json, sys, re
from playwright.async_api import async_playwright
BASE=sys.argv[1]; ids=open(sys.argv[2]).read().split()
JS="""()=>{
function parse(c){const m=c.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}}
function lum(c){const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)}
function bgOf(el){let layers=[];let e=el;while(e){const cs=getComputedStyle(e);const c=parse(cs.backgroundColor);if(c&&c.a>0){layers.push(c);if(c.a>=1)break}e=e.parentElement}
let base={r:10,g:16,b:36};for(let i=layers.length-1;i>=0;i--){const l=layers[i];base={r:l.r*l.a+base.r*(1-l.a),g:l.g*l.a+base.g*(1-l.a),b:l.b*l.a+base.b*(1-l.a)}}return base}
const out=[];const w=document.createTreeWalker(document.querySelector('main')||document.body,NodeFilter.SHOW_TEXT);
let n;while(n=w.nextNode()){const t=n.textContent.trim();if(!t)continue;const el=n.parentElement;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||cs.display==='none')continue;const r=el.getBoundingClientRect();if(r.width<2||r.height<2)continue;
if(el.closest('[data-preview-banner]'))continue;if(el.disabled||el.closest('button:disabled'))continue;
let fg=parse(cs.color);if(!fg)continue;const bg=bgOf(el);const a=fg.a;fg={r:fg.r*a+bg.r*(1-a),g:fg.g*a+bg.g*(1-a),b:fg.b*a+bg.b*(1-a)};
const L1=lum(fg),L2=lum(bg);const ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);const px=parseFloat(cs.fontSize);const bold=parseInt(cs.fontWeight)>=700;const large=px>=24||(px>=18.66&&bold);
if(ratio<(large?3:4.5))out.push({t:t.slice(0,40),ratio:+ratio.toFixed(2),px,tag:el.tagName,cls:(el.className||'').toString().slice(0,40)})}
return out}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        res={}
        for sid in ids:
            ctx=await b.new_context(viewport={'width':390,'height':844}); pg=await ctx.new_page()
            await pg.route('**/api/**',lambda r:r.fulfill(status=200,content_type='application/json',body='{}'))
            try:
                await pg.goto(f'{BASE}/dev-preview/{sid}',wait_until='load',timeout=120000); await pg.wait_for_timeout(1800)
                res[sid]=await pg.evaluate(JS)
            except Exception as e: res[sid]=[{'error':str(e)[:80]}]
            await ctx.close()
        json.dump(res,open(sys.argv[3],'w'),indent=1)
        bad={k:v for k,v in res.items() if v}
        print(len(ids),'screens;',len(bad),'with failures;',sum(len(v) for v in res.values()),'text nodes below threshold')
        await b.close()
asyncio.run(main())
