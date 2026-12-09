import numpy as np, sys
from PIL import Image
a=np.array(Image.open('qa/reference/reference-1536x864.png').convert('RGB')).astype(int)
b=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(int)
def m(r,kind):
    R,G,B=r[...,0],r[...,1],r[...,2]
    if kind=='teal': return (B-R>40)&(R<170)
    if kind=='white': return (R>235)&(G>235)&(B>235)
def bb(r,x0,y0,x1,y1,kind):
    s=m(r,kind)[y0:y1,x0:x1]; ys,xs=np.where(s)
    return (xs.min()+x0, ys.min()+y0, xs.max()+x0+1, ys.max()+y0+1) if len(xs) else None
R={'drop':(95,0,200,135,'teal'),'ZAMZAM':(200,18,445,68,'teal'),'RESTAURANT':(225,70,415,93,'teal'),'logowave':(225,94,420,135,'teal'),
'Bosh':(490,38,612,76,'teal'),'Menyu':(620,38,712,76,'teal'),'Aksiyalar':(714,38,825,76,'teal'),'Biz':(830,38,990,76,'teal'),'Aloqa':(992,38,1085,76,'teal'),'underline':(490,76,612,92,'teal'),
'UZ':(1105,40,1195,75,'teal'),'phoneTxt':(1235,40,1458,75,'white'),'kicker':(90,240,500,275,'teal'),'head1':(88,290,668,392,'teal'),'head2':(88,398,662,480,'teal'),
'pin':(85,505,140,570,'teal'),'addr':(142,505,360,575,'teal'),'clock':(380,505,446,570,'teal'),'hours':(446,505,640,575,'teal'),'btn1txt':(160,640,370,670,'white'),'btn2txt':(480,635,670,675,'teal')}
for k,(x0,y0,x1,y1,kind) in R.items():
    p=bb(a,x0,y0,x1,y1,kind); q=bb(b,x0,y0,x1,y1,kind)
    if p and q: print(f'{k:11s} ref {p}  site {q}  d=({q[0]-p[0]:+d},{q[1]-p[1]:+d},{q[2]-p[2]:+d},{q[3]-p[3]:+d})')
    else: print(k,p,q)
