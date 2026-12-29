import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for tag,base in [('before','http://localhost:3722'),('after','http://localhost:3520')]:
            for w,h in [(390,844),(1440,900)]:
                ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=w<768,has_touch=w<768,reduced_motion='reduce'); pg=await ctx.new_page()
                await pg.goto(base+'/',wait_until='load',timeout=180000); await pg.wait_for_timeout(11000)
                await pg.screenshot(path=f'{sys.argv[1]}/home-{tag}-{w}.jpg',type='jpeg',quality=70); await ctx.close()
        await b.close()
asyncio.run(main())
