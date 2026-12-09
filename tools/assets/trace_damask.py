"""Trace the bottom-left cream/gold damask of the reference into SVG paths (floor coords)."""
import numpy as np, cv2
from PIL import Image
from skimage.color import rgb2lab
ref=np.array(Image.open('qa/reference/reference-1536x864.png').convert('RGB')).astype(np.float32)
X0,Y0,X1,Y1=0,704,560,864
reg=ref[Y0:Y1,X0:X1]; L=rgb2lab(reg/255.)[...,0]
mean=cv2.GaussianBlur(L,(0,0),10)
# below-wave only (wave white line ~ L>98.5); pattern darker than local mean
m=((L<mean-1.2)&(L<96)).astype(np.float32)
up=cv2.resize(cv2.GaussianBlur(m,(0,0),0.8),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)
up=(up>0.5).astype(np.uint8)
cs,_=cv2.findContours(up,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE)
d=[]
for c in cs:
    if cv2.contourArea(c)<20: continue
    c=cv2.approxPolyDP(c,0.8,True)
    d.append('M'+' '.join('%.1f %.1f'%(p[0][0]/4+X0,p[0][1]/4) for p in c)+'Z')
col=reg[m>0].mean(0).astype(int)
# base colour profile below the wave (for the floor gradient), sampled every 64px
prof=[]
for x in range(0,1536,64):
    col_=ref[800:864,x:x+64]; Lx=rgb2lab(col_/255.)[...,0]; sel=col_[Lx<98.5]
    prof.append((x,'#%02X%02X%02X'%tuple(np.median(sel,0).astype(int))))
open('work/damask.txt','w').write(''.join(d))
print('fill','#%02X%02X%02X'%tuple(col),len(''.join(d))//1024,'KB'); print(prof)
