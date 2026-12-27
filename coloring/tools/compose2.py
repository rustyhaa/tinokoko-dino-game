import sys, math, numpy as np
sys.path.insert(0, '/tmp/la2')
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.morphology import disk
from extract2 import extract
from vec import render
S=1000; LW=7; INK=(40,32,28); SS=4
TINO = dict(k=12, merge_t=22, min_sk=60, min_frac=0.0025, mode_sigma=2.5, edge_band=3, thin_r=11)
COCO = dict(k=12, blob_t=45, blob_passes=((7,90,0.01),(11,90,0.02),(2,150,0.0004)), dark_t=30, dark_region_L=0, merge_t=22, min_sk=60, min_frac=0.006, mode_sigma=3.5)
cache = {}
OLD = {'tino_stand_v2':'tino','coco_stand_v2':'coco','tino_waveboth_v2':'t_wb','coco_waveboth_v2':'c_wb','tino_jumpwave_v2':'t_jw','coco_jumpwave_v2':'c_jw'}
from skimage.morphology import binary_opening
def char_old(src, h):
    # 이전 추출 선(특징은 잘 잡혔지만 떨림)을 뼈대로 쓰고, 굵은 덩어리(눈동자)는 따로
    ln = np.array(Image.open(f'/tmp/lineart/{OLD[src]}.png').split()[3]) > 70
    al = np.array(Image.open(f'/tmp/art/{src}.webp').convert('RGBA').split()[3]) > 128
    bl = binary_opening(ln, disk(6))
    bl = ndi.binary_fill_holes(bl) & ~(ndi.binary_fill_holes(bl) & ~bl & ndi.binary_erosion(ndi.binary_fill_holes(bl), structure=disk(2))) if False else bl
    ln = ln & ~ndi.binary_dilation(bl, structure=disk(1))
    sc = h/ln.shape[0]; w = int(ln.shape[1]*sc)
    rs = lambda m, t: np.array(Image.fromarray((m*255).astype(np.uint8)).resize((w,h), Image.BILINEAR)) > t
    return rs(ln, 60), rs(bl, 127), rs(al, 127)
def char(src, h):
    if MODE == 'old': return char_old(src, h)
    if src not in cache:
        prm = TINO if src.startswith('tino') else COCO
        cache[src] = extract(f'/tmp/art/{src}.webp', **prm)
    ln, bl, al = cache[src]; ln = ndi.binary_dilation(ln, iterations=1)
    sc = h/ln.shape[0]; w = int(ln.shape[1]*sc)
    rs = lambda m, t: np.array(Image.fromarray((m*255).astype(np.uint8)).resize((w,h), Image.BILINEAR)) > t
    return rs(ln, 60), rs(bl, 127), rs(al, 127)
def paste(M, m, x, y):
    h,w=m.shape; M[y:y+h, x:x+w] |= m
# ---- 장식: 4배 해상도에서 벡터로 그림 ----
def ring4(mask4, W):
    return mask4 & ~ndi.binary_erosion(mask4, structure=disk(W), iterations=1)
def circ4(cx,cy,r):
    yy,xx=np.mgrid[0:S*SS,0:S*SS]; return (xx-cx*SS)**2+(yy-cy*SS)**2<=(r*SS)**2
def deco(spec):
    def draw(d, ss):
        W = LW*ss
        acc = np.zeros((S*ss,S*ss), bool)
        for kind, *p in spec:
            if kind=='cloud':
                cx,cy,s=p; m=np.zeros_like(acc)
                for dx,dy,r in [(-1.0,0.15,0.55),(-0.35,-0.25,0.7),(0.4,-0.1,0.6),(1.0,0.2,0.45),(0,0.3,0.6)]: m|=circ4(cx+dx*s,cy+dy*s,r*s)
                acc |= ring4(m, W)
            elif kind=='circle':
                cx,cy,r=p; acc |= ring4(circ4(cx,cy,r), W)
            elif kind=='sun':
                cx,cy,r=p; acc |= ring4(circ4(cx,cy,r), W)
                for i in range(8):
                    t=i*math.pi/4
                    a=(ss*(cx+math.cos(t)*(r+18)), ss*(cy+math.sin(t)*(r+18))); b=(ss*(cx+math.cos(t)*(r+42)), ss*(cy+math.sin(t)*(r+42)))
                    d.line([a,b], fill=255, width=W)
                    for x,y in (a,b): d.ellipse([x-W/2,y-W/2,x+W/2,y+W/2], fill=255)
            elif kind=='heart':
                cx,cy,s=p; yy,xx=np.mgrid[0:S*ss,0:S*ss]; x=(xx/ss-cx)/s; y=-(yy/ss-cy)/s
                acc |= ring4(((x*x+y*y-1)**3 - x*x*y**3) <= 0, W)
            elif kind=='star':
                cx,cy,R=p; im=Image.new('L',(S*ss,S*ss),0); dd=ImageDraw.Draw(im)
                pts=[(ss*(cx+(R if i%2==0 else R*0.48)*math.sin(i*math.pi/5)), ss*(cy-(R if i%2==0 else R*0.48)*math.cos(i*math.pi/5))) for i in range(10)]
                dd.polygon(pts, fill=255); dd.line(pts+pts[:1], fill=255, width=W//2, joint='curve')
                acc |= ring4(np.array(im)>0, W)
            elif kind=='ground':
                y0,amp,per=p
                pts=[(ss*x, ss*(y0+amp*math.sin(x/per*2*math.pi))) for x in range(-10,S+11,2)]
                d.line(pts, fill=255, width=W, joint='curve')
        ys,xs=np.nonzero(acc)
        im = d._image; arr = np.array(im); arr[acc]=255; im.paste(Image.fromarray(arr))
    return draw
sheets = {
  'tino':  ([('tino_stand_v2',800,None,150,-40)], [('ground',905,10,260),('sun',845,140,60),('cloud',150,150,70),('heart',860,560,42)]),
  'coco':  ([('coco_stand_v2',800,None,150,40)], [('ground',905,10,260)]+[('circle',*c) for c in [(140,240,44),(205,150,26),(120,400,22),(860,190,50),(905,330,24),(835,560,30)]]),
  'hello': ([('tino_waveboth_v2',620,40,300,0),('coco_waveboth_v2',620,-40,300,0)], [('ground',935,10,260),('sun',500,135,56),('cloud',150,120,58),('cloud',850,130,62)]),
  'yay':   ([('tino_jumpwave_v2',640,20,250,0),('coco_jumpwave_v2',640,-20,250,0)], [('ground',945,8,260)]+[('star',*s) for s in [(120,110,52),(500,95,62),(880,120,50),(300,170,30),(700,175,32)]]),
}
out = sys.argv[1]; MODE = sys.argv[2] if len(sys.argv)>2 else 'new'
for n,(chars, spec) in sheets.items():
    L=np.zeros((S,S),bool); B=np.zeros((S,S),bool); A=np.zeros((S,S),bool)
    for src,h,x,y,dx in chars:
        l,b,a = char(src,h)
        if x is None: x=(S-l.shape[1])//2+dx
        elif x<0: x=S+x-l.shape[1]
        paste(L,l,x,y); paste(B,b,x,y); paste(A,a,x,y)
    alpha = render(L, S, LW, sigma=4.5, ss=SS, extra=deco(spec), blobs=B)
    al = np.array(alpha)
    # 두 선 사이 1~2px 틈(색칠 불가 조각)은 잉크로 메운다
    lab0,_ = ndi.label(~(al>60)); sz=np.bincount(lab0.ravel()); tiny=sz<40; tiny[0]=False
    al = np.where(tiny[lab0], 255, al).astype(np.uint8)
    # 비교용: 원본 색 그림을 같은 자리에
    col = Image.new('RGB',(S,S),'white')
    for src,h,x,y,dx in chars:
        im = Image.open(f'/tmp/art/{src}.webp').convert('RGBA'); w=int(im.width*h/im.height); im=im.resize((w,h), Image.LANCZOS)
        xx = (S-w)//2+dx if x is None else (S+x-w if x<0 else x)
        col.paste(im,(xx,y),im)
    col.save(f'{out}/{n}_src.png')
    img=np.zeros((S,S,4),np.uint8); img[...,:3]=INK; img[...,3]=al
    Image.fromarray(img).save(f'{out}/{n}.png', optimize=True)
    wall = ndi.binary_dilation(al>60, iterations=1)
    lab,nr=ndi.label(~wall); bg=lab[2,2]
    inner=ndi.binary_erosion(A, structure=disk(12))
    sizes = np.bincount(lab.ravel())
    tiny = int(((sizes[1:]<150)).sum())
    lk=(lab==bg)&inner
    if lk.any():
        v=np.full((S,S,3),255,np.uint8); v[A]=(220,220,255); v[lk]=(255,0,0); v[wall]=(0,0,0); Image.fromarray(v).save(f'{out}/{n}_leak.png')
    print(n,'regions',nr,'tiny(<150px)',tiny,'bg leak px',int(((lab==bg)&inner).sum()), flush=True)
