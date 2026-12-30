import asyncio, sys, json, os
from playwright.async_api import async_playwright
# usage: shot.py BASE OUTDIR '[["name","/path"],...]' [widths csv]
BASE,OUT=sys.argv[1],sys.argv[2]; T=json.loads(sys.argv[3]); W=[int(x) for x in (sys.argv[4] if len(sys.argv)>4 else '390').split(',')]
os.makedirs(OUT,exist_ok=True)
H={320:640,360:740,390:844,430:932,768:1024,1024:768}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        rep={}
        for name,url in T:
            for w in W:
                ctx=await b.new_context(viewport={'width':w,'height':H.get(w,844)},is_mobile=w<768,has_touch=w<768,device_scale_factor=1.5 if w<768 else 1)
                ROLE=os.environ.get('ROLE','')
                if ROLE:
                    sess='{"access_token":"tok-%s","token_type":"bearer","expires_in":36000,"expires_at":4102444800,"refresh_token":"r","user":{"id":"u1","aud":"authenticated","email":"preview@example.invalid","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}}'%ROLE
                    await ctx.add_init_script("try{localStorage.setItem('sb-127-auth-token',JSON.stringify(%s));sessionStorage.setItem('su-preloaded','1')}catch(e){}"%sess)
                page=await ctx.new_page(); errs=[]
                page.on('pageerror',lambda e:errs.append(str(e)[:160]))
                page.on('console',lambda m:errs.append(m.text[:160]) if m.type=='error' else None)
                await page.goto(BASE+url,wait_until='load',timeout=60000); await page.wait_for_timeout(int(os.environ.get('WAIT','2500')))
                ov=await page.evaluate('[document.documentElement.scrollWidth,window.innerWidth]')
                await page.screenshot(path=f'{OUT}/{name}-{w}.jpg',full_page=False,type='jpeg',quality=72)
                rep[f'{name}-{w}']={'overflow':ov[0]>ov[1],'errors':errs[:3]}; print(name,w,rep[f'{name}-{w}'],flush=True); await ctx.close()
        json.dump(rep,open(f'{OUT}/report.json','w'),indent=1); await b.close()
asyncio.run(main())
