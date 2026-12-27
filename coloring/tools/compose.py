import numpy as np, math
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.morphology import disk
S=1000; LW=7; INK=(40,32,28)
def char(name, src, h):
    ln = Image.open(f'/tmp/lineart/{name}.png').split()[3]
    al = Image.open(f'/tmp/art/{src}.webp').convert('RGBA').split()[3]
    sc = h/ln.height; w=int(ln.width*sc)
    l = np.array(ln.resize((w,h), Image.LANCZOS))>70
    l = ndi.binary_dilation(l, structure=disk(1))
    a = np.array(al.resize((w,h), Image.LANCZOS))>128
    return l, a
def paste(M, m, x, y):
    h,w=m.shape; M[y:y+h, x:x+w] |= m
def ring(mask):
    return mask & ~ndi.binary_erosion(mask, structure=disk(LW//2+1))
def circle(cx,cy,r):
    yy,xx=np.mgrid[0:S,0:S]; return (xx-cx)**2+(yy-cy)**2<=r*r
def cloud(cx,cy,s):
    m=np.zeros((S,S),bool)
    for dx,dy,r in [(-1.0,0.15,0.55),(-0.35,-0.25,0.7),(0.4,-0.1,0.6),(1.0,0.2,0.45),(0,0.3,0.6)]:
        m|=circle(cx+dx*s,cy+dy*s,r*s)
    return m
def star(cx,cy,R):
    im=Image.new('L',(S,S),0); d=ImageDraw.Draw(im)
    pts=[(cx+(R if i%2==0 else R*0.45)*math.sin(i*math.pi/5), cy-(R if i%2==0 else R*0.45)*math.cos(i*math.pi/5)) for i in range(10)]
    d.polygon(pts, fill=255); return np.array(im)>0
def heart(cx,cy,s):
    yy,xx=np.mgrid[0:S,0:S]; x=(xx-cx)/s; y=-(yy-cy)/s
    return (x*x+y*y-1)**3 - x*x*y**3 <= 0
def ground(y0, amp=14, per=260):
    im=Image.new('L',(S,S),0); d=ImageDraw.Draw(im)
    pts=[(x, y0+amp*math.sin(x/per*2*math.pi)) for x in range(-10,S+11,4)]
    d.line(pts, fill=255, width=LW, joint='curve'); return np.array(im)>0
def sun(cx,cy,r):
    m=ring(circle(cx,cy,r)); im=Image.new('L',(S,S),0); d=ImageDraw.Draw(im)
    for i in range(8):
        t=i*math.pi/4; d.line([(cx+math.cos(t)*(r+16),cy+math.sin(t)*(r+16)),(cx+math.cos(t)*(r+44),cy+math.sin(t)*(r+44))], fill=255, width=LW)
    return m | (np.array(im)>0)
sheets={}
# 1 Tino
L=np.zeros((S,S),bool); A=np.zeros((S,S),bool)
l,a=char('tino','tino_stand_v2',800); x=(S-l.shape[1])//2-40; y=150
paste(L,l,x,y); paste(A,a,x,y)
L|=ground(905,10); L|=sun(845,140,62); L|=ring(cloud(150,150,70)); L|=ring(heart(860,560,42))
sheets['tino']=(L,A)
# 2 Coco
L=np.zeros((S,S),bool); A=np.zeros((S,S),bool)
l,a=char('coco','coco_stand_v2',800); x=(S-l.shape[1])//2+40; y=150
paste(L,l,x,y); paste(A,a,x,y)
L|=ground(905,10)
for cx,cy,r in [(140,240,44),(205,150,26),(120,400,22),(860,190,50),(905,330,24),(835,560,30)]: L|=ring(circle(cx,cy,r))
sheets['coco']=(L,A)
# 3 Together waving
L=np.zeros((S,S),bool); A=np.zeros((S,S),bool)
l,a=char('t_wb','tino_waveboth_v2',620); paste(L,l,40,300); paste(A,a,40,300)
l2,a2=char('c_wb','coco_waveboth_v2',620); paste(L,l2,S-40-l2.shape[1],300); paste(A,a2,S-40-l2.shape[1],300)
L|=ground(935,10); L|=sun(500,135,58); L|=ring(cloud(150,120,58)); L|=ring(cloud(850,130,62))
sheets['hello']=(L,A)
# 4 Together jumping
L=np.zeros((S,S),bool); A=np.zeros((S,S),bool)
l,a=char('t_jw','tino_jumpwave_v2',640); paste(L,l,20,250); paste(A,a,20,250)
l2,a2=char('c_jw','coco_jumpwave_v2',640); paste(L,l2,S-20-l2.shape[1],250); paste(A,a2,S-20-l2.shape[1],250)
L|=ground(945,8)
for cx,cy,R in [(120,110,52),(500,95,62),(880,120,50),(300,170,30),(700,175,32)]: L|=ring(star(cx,cy,R))
sheets['yay']=(L,A)
rng=np.random.RandomState(3)
for n,(L,A) in sheets.items():
    img=np.zeros((S,S,4),np.uint8); img[L]=(*INK,255)
    Image.fromarray(img).save(f'/tmp/lineart/out/{n}.png', optimize=True)
    # QA: regions
    lab,nr=ndi.label(~L)
    bg=lab[2,2]
    inner=ndi.binary_erosion(A, structure=disk(12))
    leak=(lab==bg)&inner
    pal=(rng.rand(nr+1,3)*200+40).astype(np.uint8); pal[0]=INK
    q=pal[lab]; q[lab==bg]=(255,255,255)
    Image.fromarray(q).resize((500,500)).save(f'/tmp/lineart/out/{n}_qa.png')
    print(n,'regions',nr,'bg leak px into character',int(leak.sum()))
