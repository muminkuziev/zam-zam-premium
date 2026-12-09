"""Fit clean vector shapes for the logo drop and wave from the reference silhouettes."""
import numpy as np, cv2
from PIL import Image
o=np.array(Image.open('docs/reference/1000189435.png').convert('RGB')).astype(int)
S=1672/1536
def mask(box,cond):
    x0,y0,x1,y1=[int(v*S) for v in box]; r=o[y0:y1,x0:x1]; R,G,B=r[...,0],r[...,1],r[...,2]
    m=cond(R,G,B).astype(np.uint8)
    up=cv2.resize(cv2.GaussianBlur(m.astype(np.float32),(0,0),0.8),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)
    return (up>0.5).astype(np.uint8),(x0,y0)
def smooth(c,sig=3,step=3):
    c=c[:,0,:].astype(float); n=len(c)
    k=int(sig*3); idx=np.arange(-k,k+1); w=np.exp(-idx**2/(2*sig*sig)); w/=w.sum()
    sm=np.stack([np.convolve(np.r_[c[-k:,i],c[:,i],c[:k,i]],w,'valid') for i in (0,1)],1)
    return sm[::step]
def path(c,off,ref_origin):
    pts=c/4.0+np.array(off)  # orig px
    pts=pts/S-np.array(ref_origin)
    return 'M'+' '.join('%.2f %.2f'%tuple(p) for p in pts)+'Z'
# drop: box in 1536 units
box=(106,8,192,126)
m,off=mask(box,lambda R,G,B:(B-R>45)&(R<120))
cs,h=cv2.findContours(m,cv2.RETR_TREE,cv2.CHAIN_APPROX_NONE)
areas=[cv2.contourArea(c) for c in cs]; order=np.argsort(areas)[::-1]
outer=cs[order[0]]
# hole = white ring outer edge; inner drop = next filled contour
hole=[cs[i] for i in order[1:] if h[0][i][3]==order[0]][0]
inner=[cs[i] for i in order[1:] if h[0][i][3]!=-1 and h[0][i][3]!=order[0]]
inner=max(inner,key=cv2.contourArea)
o1=(106,8)
d_outer=path(smooth(outer),off,o1); d_hole=path(smooth(hole),off,o1); d_inner=path(smooth(inner),off,o1)
# wave
boxw=(228,94,404,136)
mw,offw=mask(boxw,lambda R,G,B:(B-R>55)&(G>140))
cw,_=cv2.findContours(mw,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cw=max(cw,key=cv2.contourArea)
d_wave=path(smooth(cw,4),offw,(228,94))
x,y,w,hh=cv2.boundingRect(outer); print('drop bbox 1536:',(x/4+off[0])/S,(y/4+off[1])/S,w/4/S,hh/4/S)
open('work/logo_paths.txt','w').write('\n'.join([d_outer,d_hole,d_inner,d_wave]))
print(len(d_outer),len(d_hole),len(d_inner),len(d_wave))
