"""Trace the approved reference's top-left national ornament into layered SVG
(colour-quantised, contour-traced). Output in 1536-wide design units."""
import numpy as np, cv2, sys
from PIL import Image
from skimage.color import rgb2lab
o=np.array(Image.open('docs/reference/1000189435.png').convert('RGB'))
S=1672/1536
X0,Y0,X1,Y1=[float(v) for v in sys.argv[1:5]]; OUT=sys.argv[5]; K=int(sys.argv[6])
x0,y0=int(X0*S),int(Y0*S)
H,W=int((Y1-Y0)*S),int((X1-X0)*S)
reg=o[y0:y0+H,x0:x0+W].astype(np.float32)
lab=rgb2lab(reg/255.)
R,G,B=reg[...,0],reg[...,1],reg[...,2]
# background = warm cream/white: high L, low chroma, not bluish
chroma=np.hypot(lab[...,1],lab[...,2])
bgm=(lab[...,0]>93)&((B-R)<14)
# exclude the logo drop
yy,xx=np.mgrid[:H,:W]
drop=eval(sys.argv[7]) if len(sys.argv)>7 else np.zeros((H,W),bool)
fg=~bgm&~drop
pts=lab[fg].astype(np.float32)
crit=(cv2.TERM_CRITERIA_EPS+cv2.TERM_CRITERIA_MAX_ITER,50,0.2)
_,lbl,cent=cv2.kmeans(pts,K,None,crit,5,cv2.KMEANS_PP_CENTERS)
order=np.argsort(-cent[:,0])   # light -> dark
rank=np.full((H,W),-1); r=np.zeros(len(pts),int)
for i,c in enumerate(order): r[lbl[:,0]==c]=i
rank[fg]=r
cols=[]
for c in order:
    m=(rank==list(order).index(c))
    cols.append(reg[m].mean(0).astype(int))
UP=4
paths=[]
for i in range(K):
    m=((rank>=i)).astype(np.float32)
    m=cv2.resize(cv2.GaussianBlur(m,(0,0),0.7),(W*UP,H*UP),interpolation=cv2.INTER_CUBIC)
    m=(m>0.5).astype(np.uint8)
    cs,hier=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE)
    d=[]
    for c in cs:
        if cv2.contourArea(c)<UP*UP*1.5: continue
        c=cv2.approxPolyDP(c,0.9,True)
        sc=1/(UP*S)
        d.append('M'+' '.join('%.1f %.1f'%(p[0][0]*sc,p[0][1]*sc) for p in c)+'Z')
    col='#%02X%02X%02X'%tuple(cols[i])
    paths.append(f'<path fill="{col}" fill-rule="evenodd" d="{"".join(d)}"/>')
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {X1-X0:g} {Y1-Y0:g}">'+''.join(paths)+'</svg>'
open(OUT,'w').write(svg)
print(len(svg)//1024,'KB', [ '#%02X%02X%02X'%tuple(c) for c in cols])
