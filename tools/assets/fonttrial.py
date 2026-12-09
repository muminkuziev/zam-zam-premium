import sys,base64,numpy as np, io
from PIL import Image
from skimage.metrics import structural_similarity as ssim
from skimage.color import rgb2lab
from playwright.sync_api import sync_playwright
F='node_modules/@fontsource/'
ref=rgb2lab(np.array(Image.open('qa/reference/reference-1536x864.png').convert('RGB'))/255.)[...,0]
cands=[('noto-serif',700,-0.06),('noto-serif',700,-0.07),('noto-serif',600,-0.06),('noto-serif',700,-0.055)]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'))
    pg=b.new_page(viewport={'width':1536,'height':864})
    pg.goto('http://127.0.0.1:8080/index.html?static',wait_until='networkidle')
    res=[]
    for pkg,w,ls in cands:
        d=base64.b64encode(open(f'{F}{pkg}/files/{pkg}-latin-{w}-normal.woff2','rb').read()).decode()
        pg.evaluate("""([d,w,ls])=>{let s=document.getElementById('ft');if(!s){s=document.createElement('style');s.id='ft';document.head.append(s)}
          s.textContent=`@font-face{font-family:TRY;src:url(data:font/woff2;base64,${d});font-weight:${w}} .hero__title{font-family:TRY!important;font-weight:${w}!important;font-variation-settings:normal!important;letter-spacing:${ls}em!important}`}""",[d,w,ls])
        pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(250)
        # width-match line 2 to the reference (96..684 measured on 1000189435.png)
        for _ in range(3):
            wpx=pg.evaluate("(()=>{const s=document.querySelectorAll('.hero__title span')[1];const r=document.createRange();r.selectNodeContents(s);return r.getBoundingClientRect().width})()")
            fs=pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.hero__title')).fontSize)")
            pg.evaluate(f"document.querySelector('.hero__title').style.fontSize='{fs*590/wpx}px'")
        fs=pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.hero__title')).fontSize)")
        # align vertically: search top offset maximizing SSIM
        best=(-1,0)
        for top in range(150,215,3):
            pg.evaluate(f"document.querySelector('.hero__title').style.top='{top}px'")
            img=rgb2lab(np.array(Image.open(io.BytesIO(pg.screenshot(clip={'x':88,'y':290,'width':600,'height':190}))).convert('RGB'))/255.)[...,0]
            s=ssim(ref[290:480,88:688],img,data_range=100)
            if s>best[0]: best=(s,top)
        res.append((round(best[0]*100,1),pkg,w,ls,round(fs,1),best[1]))
        pg.evaluate("document.querySelector('.hero__title').removeAttribute('style')")
    b.close()
for r in sorted(res,reverse=True): print(r)
