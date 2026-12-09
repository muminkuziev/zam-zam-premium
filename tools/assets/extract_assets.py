from PIL import Image
import numpy as np, cv2
o=np.array(Image.open('docs/reference/1000189435.png').convert('RGB'))
S=1672/1536
def b(x0,y0,x1,y1): return [int(round(v*S)) for v in (x0,y0,x1,y1)]
mask=np.zeros(o.shape[:2],np.uint8)
oi=o.astype(int); R,G,B=oi[...,0],oi[...,1],oi[...,2]
textish=((B-R>25)&(R<200)).astype(np.uint8)
for box in [(470,295,660,480),(470,505,610,575),(398,612,684,695),(718,788,818,820)]:
    x0,y0,x1,y1=b(*box); mask[y0:y1,x0:x1]=1
x0,y0,x1,y1=b(655,380,700,480); mask[y0:y1,x0:x1]=cv2.dilate(textish[y0:y1,x0:x1],np.ones((5,5),np.uint8),iterations=2)
inp=cv2.inpaint(cv2.cvtColor(o,cv2.COLOR_RGB2BGR),mask*255,9,cv2.INPAINT_TELEA)
inp=cv2.cvtColor(inp,cv2.COLOR_BGR2RGB)
x0,y0,x1,y1=b(500,107,1536,830)
Image.fromarray(inp[y0:y1,x0:x1]).save('work/photo_crop.png')
Image.fromarray(inp).resize((1536,864),Image.LANCZOS).crop((500,107,1536,830)).save('work/photo_1036.png')
x0,y0,x1,y1=b(780,700,1536,864)
Image.fromarray(inp[y0:y1,x0:x1]).save('work/wood_crop.png')
Image.fromarray(inp).resize((1536,864)).crop((400,250,1000,864)).save('work/check_inpaint.png')

full=Image.fromarray(inp).resize((1536,864),Image.LANCZOS)
full.crop((600,704,1536,864)).save('work/floor_936.png')
