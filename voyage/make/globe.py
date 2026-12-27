"""지구본에 입힐 손그림 세계지도(정거원통). 땅 모양: Natural Earth 1:110m (공개 자료, world-atlas)"""
import json,numpy as np,cv2
from PIL import Image,ImageDraw
T=json.load(open('/tmp/claude-0/s/660871859974/scratchpad/tools/node_modules/world-atlas/land-110m.json')); sc=T['transform']['scale'];tr=T['transform']['translate']
arcs=[]
for a in T['arcs']:
    x=y=0;r=[]
    for d in a: x+=d[0];y+=d[1];r.append((x*sc[0]+tr[0],y*sc[1]+tr[1]))
    arcs.append(r)
W,H=4096,2048; m=Image.new('L',(W,H)); d=ImageDraw.Draw(m)
def ring(ix):
    r=[]
    for i in ix: a=arcs[i] if i>=0 else arcs[~i][::-1]; r+=a[1 if r else 0:]
    o=[];k=0
    for i,(x,y) in enumerate(r):   # 날짜선을 넘는 땅은 이어서 펴고 양옆에 한 번 더 그린다
        if i and x-r[i-1][0]>180: k-=360
        if i and x-r[i-1][0]<-180: k+=360
        o.append(((x+k+180)/360*W,(90-y)/180*H))
    return o
for g in T['objects']['land']['geometries']:
    for poly in (g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']]):
        q=ring(poly[0]); [d.polygon([(x+k,y) for x,y in q],fill=255) for k in (-W,0,W)]
        for h in poly[1:]: d.polygon(ring(h),fill=0)
rng=np.random.default_rng(5)
def noise(s,o=4):
    r=np.zeros((H,W),np.float32)
    for i in range(o):
        n=rng.random((max(2,s*2**i),max(4,2*s*2**i))).astype(np.float32); n=np.hstack([n,n[:,:1]]); r+=cv2.resize(n,(W+W//(n.shape[1]-1),H),interpolation=cv2.INTER_CUBIC)[:,:W]/2**i
    return (r-r.min())/(r.max()-r.min())
n1,n2,n3=noise(8),noise(24),noise(5)
xx,yy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
L=cv2.remap(np.asarray(m),xx+(n2-.5)*18,yy+(noise(26)-.5)*18,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); L=cv2.GaussianBlur(L,(0,0),3.2)>120
lat=90-yy/H*180; lon=xx/W*360-180; al=np.abs(lat)+(n1-.5)*16
def col(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)
def mix(a,b,t): return a*(1-t[...,None])+b*t[...,None]
ss=lambda a,b,x: np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
land=mix(col('#7fc06a')*np.ones((H,W,3),np.float32),col('#a9cf7c'),n1); land=mix(land,col('#5fae62'),ss(16,6,np.abs(lat))*.8)
des=np.zeros((H,W),np.float32)
for lo,la,rx,ry in [(8,23,30,10),(46,24,14,10),(103,42,18,6),(133,-25,16,9),(22,-24,8,7),(-69,-24,4,9),(-111,34,8,7),(62,40,14,6)]: des=np.maximum(des,np.exp(-(((lon-lo)/rx)**2+((lat-la)/ry)**2)*1.1))
land=mix(land,col('#f1d08a'),ss(.3,.62,des+(n2-.5)*.25)); land=mix(land,col('#9cbfa0'),ss(50,62,al)*.7); land=mix(land,col('#fbfaf5'),ss(64,72,al)); land[lat<-60]=col('#fbfaf5')
grl=((lon+42)/22)**2+((lat-74)/13)**2<1; land[grl]=col('#fbfaf5')
sea=mix(col('#6cc0dc')*np.ones((H,W,3),np.float32),col('#4aa3cf'),n3); sea=mix(sea,col('#a9dcea'),ss(60,80,al)*.8)
ld=L.astype(np.uint8); dist=cv2.distanceTransform(1-ld,cv2.DIST_L2,5); di=cv2.distanceTransform(ld,cv2.DIST_L2,5)
im=np.where(L[...,None],land,sea); im=mix(im,col('#bfe8ee'),np.where(L,0,np.exp(-dist/16)*.75)); im=mix(im,col('#fffdf6'),((dist>0)&(dist<7)).astype(np.float32)); 
st=cv2.resize(rng.random((H//2,W//44)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC); im*=(1+(st-.5)*.13+(n2-.5)*.12)[...,None]
im=mix(im,col('#fffdf6'),np.where(L,.0,((dist>26)&(dist<29)&(n1>.45)).astype(np.float32)*.7))
im=mix(im,col('#3a2f28'),((di>0)&(di<4.2)).astype(np.float32)*.9)
o=Image.fromarray(im.clip(0,255).astype(np.uint8)); dr=ImageDraw.Draw(o)
for _ in range(420):   # 물결 표시
    x,y=int(rng.random()*W),int(300+rng.random()*(H-600))
    if dist[y,x]>60: [dr.arc((x+k*22,y,x+k*22+22,y+14),180,360,fill=(255,253,246),width=4) for k in range(3)]
o.resize((2048,1024),Image.LANCZOS).save('../img/world.webp',quality=84,method=6)
