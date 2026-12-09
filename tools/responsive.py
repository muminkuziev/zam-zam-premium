import sys
from playwright.sync_api import sync_playwright
widths=[(320,640),(375,812),(390,844),(430,932),(768,1024),(1024,768),(1440,900),(1536,864),(1920,1080)]
out=sys.argv[1]
import os; os.makedirs(out,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'))
    for w,h in widths:
        mobile=w<768
        ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if mobile else 1,is_mobile=mobile,has_touch=mobile)
        pg=ctx.new_page(); errs=[]
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.goto('http://127.0.0.1:8080/index.html?static',wait_until='networkidle'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(600)
        sw=pg.evaluate('document.documentElement.scrollWidth')
        pg.screenshot(path=f'{out}/{w}x{h}.png')
        print(f'{w}x{h}: scrollWidth={sw} overflow={"YES" if sw>w else "no"} errors={errs}')
        ctx.close()
    b.close()
