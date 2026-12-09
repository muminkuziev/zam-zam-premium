"""Screenshot the local site at 1536x864 and compare with the reference.
Metrics:
  - SSIM (structural similarity, scikit-image, on luminance) for the whole frame and per region
  - Colour match = 100 - mean CIEDE2000 ΔE / 0.5 (clamped) ... reported as mean ΔE as well
  - Pixel match = % of pixels with ΔE2000 < 10 (perceptually 'close')
Writes side-by-side, overlay (50%) and diff heat-map images."""
import sys, json, numpy as np
from PIL import Image
from skimage.metrics import structural_similarity as ssim
from skimage.color import rgb2lab, deltaE_ciede2000
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else 'qa/desktop'
import os; os.makedirs(os.path.dirname(out) or '.',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'))
    pg=b.new_page(viewport={'width':1536,'height':864},device_scale_factor=1)
    pg.goto('http://127.0.0.1:8080/index.html?static',wait_until='networkidle')
    pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(1200)
    pg.screenshot(path=out+'-site.png')
    b.close()
ref=np.array(Image.open('qa/reference/reference-1536x864.png').convert('RGB'))
cur=np.array(Image.open(out+'-site.png').convert('RGB'))
regions={'Header (0-107)':(0,0,1536,107),'Logo':(95,0,440,135),'Navigation+lang+phone':(490,20,1470,95),
 'Typography (kicker+headline)':(90,245,700,480),'Address/hours':(90,505,620,565),'Buttons':(85,612,685,695),
 'Interior photo':(700,107,1536,700),'Ornament top-left':(0,0,120,430),'Wave + floor':(0,700,1536,864),'Carousel dots':(715,785,820,825)}
L1=rgb2lab(ref/255.); L2=rgb2lab(cur/255.)
dE=deltaE_ciede2000(L1,L2)
g1=L1[...,0]; g2=L2[...,0]
def met(x0,y0,x1,y1):
    s=ssim(g1[y0:y1,x0:x1],g2[y0:y1,x0:x1],data_range=100)
    d=dE[y0:y1,x0:x1]
    return {'ssim':round(float(s)*100,1),'meanDeltaE':round(float(d.mean()),2),'pixelsDeltaE<10_%':round(float((d<10).mean())*100,1)}
res={'Whole frame':met(0,0,1536,864)}
for k,v in regions.items(): res[k]=met(*v)
json.dump(res,open(out+'-metrics.json','w'),indent=1)
for k,v in res.items(): print(f'{k:32s} SSIM {v["ssim"]:5.1f}%  meanΔE {v["meanDeltaE"]:5.2f}  close-px {v["pixelsDeltaE<10_%"]:5.1f}%')
# visuals
Image.fromarray(np.concatenate([ref,cur],1)).save(out+'-side-by-side.png')
Image.fromarray(((ref.astype(int)+cur.astype(int))//2).astype(np.uint8)).save(out+'-overlay.png')
h=np.clip(dE/30,0,1); heat=np.stack([h*255,(1-h)*60,(1-h)*60],-1).astype(np.uint8)
base=(np.stack([g1]*3,-1)/100*255*0.35).astype(np.uint8)
Image.fromarray(np.maximum(base,heat)).save(out+'-diffmap.png')
