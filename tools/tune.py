"""Coordinate-descent tuning of CSS numeric params to maximise SSIM vs reference in a region."""
import sys, json, io, numpy as np
from PIL import Image
from skimage.metrics import structural_similarity as ssim
from skimage.color import rgb2lab
from playwright.sync_api import sync_playwright
cfg=json.load(open(sys.argv[1]))
x0,y0,x1,y1=cfg['region']
ref=rgb2lab(np.array(Image.open('qa/reference/reference-1536x864.png').convert('RGB'))/255.)[...,0][y0:y1,x0:x1]
params=cfg['params']  # name -> [value, step, min, max]
tmpl=cfg['css']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome')); pg=b.new_page(viewport={'width':1536,'height':864})
    pg.goto('http://127.0.0.1:8080/index.html?static',wait_until='networkidle'); pg.evaluate('document.fonts.ready')
    pg.evaluate("()=>{const s=document.createElement('style');s.id='tune';document.head.append(s)}")
    def score(vals):
        css=tmpl
        for k,v in vals.items(): css=css.replace('{'+k+'}',str(round(v,3)))
        pg.evaluate("c=>document.getElementById('tune').textContent=c",css); pg.wait_for_timeout(60)
        img=np.array(Image.open(io.BytesIO(pg.screenshot(clip={'x':x0,'y':y0,'width':x1-x0,'height':y1-y0}))).convert('RGB'))
        return ssim(ref,rgb2lab(img/255.)[...,0],data_range=100)
    vals={k:v[0] for k,v in params.items()}; best=score(vals); print('start',round(best*100,2))
    for rnd in range(cfg.get('rounds',3)):
        for k,(v0,st,lo,hi) in params.items():
            improved=True
            while improved:
                improved=False
                for d in (st,-st):
                    t=dict(vals); t[k]=min(hi,max(lo,vals[k]+d)); s=score(t)
                    if s>best+1e-4: best,vals,improved=s,t,True; break
        for k in params: params[k][1]/=2
        print('round',rnd,round(best*100,2),{k:round(v,3) for k,v in vals.items()})
    b.close()
json.dump(vals,open(sys.argv[1]+'.result.json','w'))
