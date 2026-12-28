import asyncio, os, json
from playwright.async_api import async_playwright
BASE='http://127.0.0.1:3411'
async def run(name, role, steps):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,record_video_dir='rec/tmp',record_video_size={'width':390,'height':844})
        if role:
            sess='{"access_token":"tok-%s","token_type":"bearer","expires_in":36000,"expires_at":4102444800,"refresh_token":"r","user":{"id":"u1","aud":"authenticated","email":"preview@example.invalid","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}}'%role
            await ctx.add_init_script("try{localStorage.setItem('sb-127-auth-token',JSON.stringify(%s));sessionStorage.setItem('su-preloaded','1')}catch(e){}"%sess)
        pg=await ctx.new_page()
        await steps(pg)
        await ctx.close(); await b.close()
    vids=sorted(os.listdir('rec/tmp'),key=lambda f:os.path.getmtime('rec/tmp/'+f))
    os.rename('rec/tmp/'+vids[-1],f'rec/{name}.webm')
async def signin(pg):
    await pg.goto(BASE+'/auth/sign-in'); await pg.wait_for_timeout(9500)
    await pg.get_by_placeholder('Email').first.click(); await pg.keyboard.type('preview@example.invalid',delay=40)
    await pg.wait_for_timeout(600)
    await pg.get_by_placeholder('Password').first.click(); await pg.keyboard.type('exampleexample',delay=40)
    await pg.wait_for_timeout(1500)
async def player(pg):
    await pg.goto(BASE+'/launch-scores'); await pg.wait_for_timeout(3500)
    await pg.mouse.wheel(0,400); await pg.wait_for_timeout(1200)
    await pg.goto(BASE+'/badges'); await pg.wait_for_timeout(2500)
    await pg.get_by_text('Earned').first.click(); await pg.wait_for_timeout(1500)
    await pg.goto(BASE+'/checkin'); await pg.wait_for_timeout(2500)
    await pg.get_by_text('Great').first.click(); await pg.wait_for_timeout(800)
    await pg.get_by_text('Good').first.click(); await pg.wait_for_timeout(1500)
async def parent(pg):
    await pg.goto(BASE+'/report-concern'); await pg.wait_for_timeout(3000)
    await pg.get_by_text('Bullying').first.click(); await pg.wait_for_timeout(800)
    await pg.get_by_placeholder('What happened?').first.click(); await pg.keyboard.type('Example text only',delay=40); await pg.wait_for_timeout(1500)
async def main():
    for n,r,s in [('signin-form',None,signin),('player-scores-badges-checkin','player',player),('parent-report-concern','parent',parent)]:
        try: await run(n,r,s); print('ok',n)
        except Exception as e: print('fail',n,str(e)[:200])
asyncio.run(main())
