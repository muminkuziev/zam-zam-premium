import base64,io,os,numpy as np
from PIL import Image
from skimage.metrics import structural_similarity as ssim
from skimage.color import rgb2lab
from playwright.sync_api import sync_playwright
F='node_modules/@fontsource/'
ref=rgb2lab(np.array(Image.open('qa/reference/reference-1536x864.png').convert('RGB'))/255.)[...,0]
X0,Y0,X1,Y1=490,35,1075,78
c=[(p,w) for p in ['cabin','source-sans-3','hind','ibm-plex-sans','nunito-sans','mukta','asap','fira-sans','pt-sans','ubuntu','lato','open-sans','inter','work-sans','catamaran','overpass','rubik','karla'] for w in (400,500,600)]
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome')); pg=b.new_page(viewport={'width':1536,'height':864})
    pg.goto('http://127.0.0.1:8080/index.html?static',wait_until='networkidle')
    for pkg,w in c:
        f=f'{F}{pkg}/files/{pkg}-latin-{w}-normal.woff2'
        if not os.path.exists(f): continue
        d=base64.b64encode(open(f,'rb').read()).decode()
        best=(0,)
        for fs in np.arange(18,24.1,0.5):
            for pt in (40,42,44,46):
                pg.evaluate("""([d,w,fs,pt])=>{let s=document.getElementById('ft');if(!s){s=document.createElement('style');s.id='ft';document.head.append(s)}
                s.textContent=`@font-face{font-family:TRY;src:url(data:font/woff2;base64,${d});font-weight:${w}} .main-nav a{font-family:TRY!important;font-weight:${w}!important;font-size:${fs}px!important;padding-top:${pt}px!important}`}""",[d,w,float(fs),pt])
                pg.wait_for_timeout(40)
                # set gap so first/last positions match: measure and adjust
                pg.evaluate("""()=>{const ul=document.querySelector('.main-nav ul');ul.style.gap='0px';const a=[...ul.querySelectorAll('a')];const tw=a.reduce((s,e)=>s+e.getBoundingClientRect().width,0);ul.style.gap=((1056-499)-tw)/4+'px'}""")
                img=rgb2lab(np.array(Image.open(io.BytesIO(pg.screenshot(clip={'x':X0,'y':Y0,'width':X1-X0,'height':Y1-Y0}))).convert('RGB'))/255.)[...,0]
                s=ssim(ref[Y0:Y1,X0:X1],img,data_range=100)
                if s>best[0]: best=(s,fs,pt)
        res.append((round(best[0]*100,2),pkg,w,best[1],best[2]))
    b.close()
for r in sorted(res,reverse=True)[:10]: print(r)
