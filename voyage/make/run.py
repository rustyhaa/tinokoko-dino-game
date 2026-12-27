import sys,time,numpy as np,onnxruntime as ort,cv2
from PIL import Image
s=ort.InferenceSession('/tmp/claude-0/s/660871859974/scratchpad/tools/esr.onnx')
def net(a):
    a=np.pad(a,((8,8),(8,8),(0,0)),'edge'); y=s.run(None,{'x':a.transpose(2,0,1)[None].astype(np.float32)})[0][0].transpose(1,2,0); return np.clip(y[32:-32,32:-32],0,1)
def up(im):
    im=im.convert('RGBA'); a=np.asarray(im).astype(np.float32)/255; al=a[...,3]; rgb=a[...,:3]
    m=(al<.98).astype(np.uint8)
    fill=cv2.inpaint((rgb*255).astype(np.uint8),cv2.dilate(m,np.ones((2,2),np.uint8)),3,cv2.INPAINT_TELEA) if m.any() else (rgb*255).astype(np.uint8)
    c=net(fill/255.); A=net(np.repeat(al[...,None],3,2)).mean(2) if m.any() else np.ones(c.shape[:2])
    A=np.clip((A-.12)/.76,0,1)
    return Image.fromarray((np.dstack([c,A])*255+.5).astype(np.uint8))
if __name__=='__main__':
    t=time.time(); im=Image.open('/home/user/tinokoko-dino-game/shared/pics/혹등고래.webp'); o=up(im); print(o.size,time.time()-t)
    c=Image.new('RGB',(1500,720),(90,150,190)); b=im.convert('RGBA').resize(o.size,Image.LANCZOS); c.paste(b,(-220,0),b); c.paste(o,(530,0),o); c.save('../up.png')
