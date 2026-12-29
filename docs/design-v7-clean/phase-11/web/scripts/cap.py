import asyncio, json, os, sys
from playwright.async_api import async_playwright
BASE=sys.argv[1]; OUT=sys.argv[2]; ONLY=sys.argv[3].split(',') if len(sys.argv)>3 else None
os.makedirs(OUT,exist_ok=True)
WID=[(320,640),(390,844),(768,1024),(1024,768),(1440,900),(1920,1080)]
def J(route,d,st=200,delay=0):
    async def go():
        if delay: await asyncio.sleep(delay)
        await route.fulfill(status=st,content_type='application/json',body=json.dumps(d))
    return go()
# name, screen id, action
S=[
 ('kit','p11a-kit',None),('kit-short','p11a-kit-short',None),('kit-empty','p11a-kit-empty',None),
 ('join-code','p11a-join-code',None),('join-nocode','p11a-join-nocode',None),('join-members','p11a-join-members',None),
 ('join-view','p11a-join-view',None),('join-view-empty','p11a-join-view-empty',None),
 ('join-code-error','p11a-join-nocode','joincode'),('join-members-error','p11a-join-members','member'),
 ('offer-unlock-working','p10c-offer-sheet','offer-busy'),('offer-unlock-error','p10c-offer-sheet','offer-err'),('offer-unlock-offline','p10c-offer-sheet','offer-off'),
 ('redeem-working','p10c-redeem','redeem-busy'),('redeem-error','p10c-redeem','redeem-err'),
]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        rep={}
        for name,sid,act in S:
            if ONLY and name not in ONLY: continue
            for w,h in WID:
                ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=w<768,has_touch=w<768)
                pg=await ctx.new_page(); errs=[]
                pg.on('pageerror',lambda e:errs.append(str(e)[:140]))
                pg.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
                async def r_join(r): await J(r,{'error':'Only a club admin can make a join code.'},403)
                async def r_mem(r): await J(r,{'error':'This request is no longer waiting.'},409)
                async def r_unlock(r): await J(r,{'error':'This offer has run out of codes.'},409)
                async def r_unlock_busy(r): await J(r,{'error':'x'},409,delay=6)
                async def r_unlock_off(r): await r.abort()
                async def r_red(r): await J(r,{'error':'You do not have enough Scores for this reward.'},400)
                async def r_red_busy(r): await J(r,{'error':'x'},400,delay=6)
                await ctx.route('**/api/club/join-code',r_join); await ctx.route('**/api/club/members',r_mem)
                await ctx.route('**/api/rewards/unlock-offer',{'offer-busy':r_unlock_busy,'offer-err':r_unlock,'offer-off':r_unlock_off}.get(act,r_unlock))
                await ctx.route('**/api/marketplace/redeem',{'redeem-busy':r_red_busy}.get(act,r_red))
                ok=False
                for attempt in range(3):
                    try:
                        await pg.goto(f'{BASE}/dev-preview/{sid}',wait_until='load',timeout=180000); await pg.wait_for_timeout(2500)
                        await pg.evaluate('document.fonts.ready')
                        if act=='joincode': await pg.get_by_role('button',name='Make a code').click(); await pg.wait_for_timeout(900)
                        elif act=='member': await pg.get_by_role('button',name='Approve').first.click(); await pg.wait_for_timeout(900)
                        elif act and act.startswith('offer'):
                            await pg.get_by_role('button',name='Unlock for').first.click(); await pg.wait_for_timeout(700 if act=='offer-busy' else 1200)
                        elif act and act.startswith('redeem'):
                            await pg.get_by_role('button',name='Redeem',exact=True).first.click(); await pg.wait_for_timeout(600)
                            await pg.get_by_role('button',name='Confirm').click(); await pg.wait_for_timeout(700 if act=='redeem-busy' else 1200)
                        ov=await pg.evaluate('[document.documentElement.scrollWidth,window.innerWidth]')
                        await pg.screenshot(path=f'{OUT}/{name}-{w}.jpg',full_page=True,type='jpeg',quality=68); ok=True; break
                    except Exception as ex:
                        print('retry',name,w,str(ex)[:100],flush=True); await asyncio.sleep(3)
                rep[f'{name}-{w}']={'ok':ok,'overflow':(ov[0]>ov[1]) if ok else None,'pageerrors':errs[:2]}
                json.dump(rep,open(f'{OUT}/report.json','w'),indent=1); print(name,w,rep[f'{name}-{w}'],flush=True); await ctx.close()
        await b.close()
asyncio.run(main())
