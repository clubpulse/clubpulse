import asyncio,json,os
from playwright.async_api import async_playwright
BASE='http://localhost:3520'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,record_video_dir='rec',record_video_size={'width':390,'height':844})
        pg=await ctx.new_page()
        async def j(r,d,st): await r.fulfill(status=st,content_type='application/json',body=json.dumps(d))
        await ctx.route('**/api/rewards/unlock-offer',lambda r:j(r,{'error':'This offer has run out of codes.'},409))
        await ctx.route('**/api/club/join-code',lambda r:j(r,{'error':'Only a club admin can make a join code.'},403))
        await ctx.route('**/api/club/members',lambda r:j(r,{'error':'This request is no longer waiting.'},409))
        await pg.goto(BASE+'/dev-preview/p11a-kit'); await pg.wait_for_timeout(3000)
        await pg.mouse.wheel(0,500); await pg.wait_for_timeout(1500)
        await pg.goto(BASE+'/dev-preview/p10c-offer-sheet'); await pg.wait_for_timeout(2500)
        await pg.get_by_role('button',name='Unlock for').first.click(); await pg.wait_for_timeout(2000)
        await pg.goto(BASE+'/dev-preview/p11a-join-nocode'); await pg.wait_for_timeout(2500)
        await pg.get_by_role('button',name='Make a code').click(); await pg.wait_for_timeout(2000)
        await pg.goto(BASE+'/dev-preview/p11a-join-members'); await pg.wait_for_timeout(2500)
        await pg.get_by_role('button',name='Approve').first.click(); await pg.wait_for_timeout(2000)
        await ctx.close(); await b.close()
asyncio.run(main())
