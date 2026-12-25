"""친구·쌍둥이·거북배 그림을 게임용 사본으로: 선명하게 키우고 흰 종이 테두리를 두른다. 원본은 읽기만 한다."""
import sys,os,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFilter
sys.path.insert(0,'/tmp/claude-0/s/660871859974/scratchpad/tools')
from run import net
R='/home/user/tinokoko-dino-game/'; O=R+'voyage/img/'
def paper(rgba,b):   # 흰 종이 테두리(바깥선은 살짝 회색으로 종이 두께 느낌)
    im=Image.new('RGBA',(rgba.width+2*b+8,rgba.height+2*b+8)); im.paste(rgba,(b+4,b+4)); a=np.asarray(im).astype(np.float32); al=a[...,3]/255
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*b+1,2*b+1)); d=cv2.GaussianBlur(cv2.dilate((al>.5).astype(np.float32),k),(0,0),1.1); d=np.clip((d-.25)/.5,0,1)
    inner=cv2.GaussianBlur(cv2.dilate((al>.5).astype(np.float32),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*b-3,2*b-3))),(0,0),1); w=np.array([252,249,240.])*(.86+.14*inner[...,None])
    c=a[...,:3]*al[...,None]+w*(1-al[...,None]); o=np.dstack([c,d*255]); y,x=np.where(d>.02); o=o[y.min():y.max()+1,x.min():x.max()+1]
    o[...,:3][o[...,3]<2]=(252,249,240); return Image.fromarray(o.clip(0,255).astype(np.uint8))
def fit(im,w=None,h=None):
    s=w/im.width if w else h/im.height; a=np.asarray(im).astype(np.float32); a[...,:3]*=a[...,3:]/255
    t=(round(im.width*s),round(im.height*s)); z=np.dstack([np.asarray(Image.fromarray(a[...,i]).resize(t,Image.LANCZOS)) for i in range(4)]); z[...,:3]=np.where(z[...,3:]>1,z[...,:3]*255/np.maximum(z[...,3:],1),250); return Image.fromarray(z.clip(0,255).astype(np.uint8))
def up(im):   # 흰 바탕에 놓고 4배(ESRGAN)
    im=im.convert('RGBA'); a=np.asarray(im).astype(np.float32)/255; al=a[...,3:]; c=net(a[...,:3]*al+(1-al)); A=net(np.repeat(al,3,2)).mean(2); return Image.fromarray((np.dstack([c,np.clip((A-.3)/.45,0,1)])*255).astype(np.uint8))
def save(im,n,q=88): im.save(O+n+'.webp',quality=q,method=6,alpha_quality=95); print(n,im.size,os.path.getsize(O+n+'.webp')//1024,'KB')
def ship():
    s=Image.open(R+'art/library/ref_105882.webp').convert('RGB').crop((700,630,1260,1040))
    P=[(58,410),(88,370),(170,363),(228,382),(256,430),(300,398),(340,326),(400,268),(480,243),(536,238),(534,218),(520,232),(500,238),(484,222),(492,196),(476,166),(500,152),(543,162),(543,72),(574,56),(604,70),(604,98),(655,98),(664,124),(655,166),(708,160),(712,204),(695,244),(662,240),(655,216),(615,216),(615,240),(700,246),(710,222),(792,212),(800,300),(832,320),(832,262),(902,246),(924,262),(922,334),(956,344),(960,412),(1004,392),(1026,406),(1012,494),(958,536),(956,606),(884,620),(760,672),(600,700),(480,722),(380,730),(292,752),(262,738),(190,660),(134,532),(170,520),(100,508),(64,470)]
    k=4; W=(s.width*k,s.height*k); m=Image.new('L',W); ImageDraw.Draw(m).polygon([(x*k/2,y*k/2) for x,y in P],fill=255); poly=np.asarray(m)>0
    big=net(np.asarray(s).astype(np.float32)/255); lum=big@np.array([.3,.59,.11]); free=(lum>.30)&poly
    f=np.zeros_like(lum,np.uint8); f[free]=1; edge=poly&~cv2.erode(poly.astype(np.uint8),np.ones((25,25),np.uint8)).astype(bool)
    n,lab=cv2.connectedComponents(f,connectivity=4); touch=set(np.unique(lab[edge&free]))-{0}; bg=np.isin(lab,list(touch))
    # 밑면(받침대를 자른 자리)은 다각형 그대로 둔다
    yy=np.arange(W[1])[:,None]*2/k; xx=np.arange(W[0])[None]*2/k; keep=(yy>395+(xx>380)*0)&(xx<1000)&(xx>175)&(yy>560); bg&=~keep
    for q in ([(80,418),(94,386),(140,380),(202,388),(234,432),(252,474),(300,484),(380,480),(500,520),(515,575),(380,556),(240,540),(168,512),(96,488),(82,452)],[(160,540),(240,536),(500,556),(516,582),(700,566),(850,516),(866,470),(1006,414),(1000,492),(950,530),(945,600),(880,614),(500,640),(200,640)]):
        t=Image.new('L',W); ImageDraw.Draw(t).polygon([(x*k/2,y*k/2) for x,y in q],fill=255); bg&=~(np.asarray(t)>0)
    a=cv2.GaussianBlur((poly&~bg).astype(np.float32),(0,0),1.6); a=np.clip((a-.35)/.3,0,1)
    im=Image.fromarray((np.dstack([big,a])*255).clip(0,255).astype(np.uint8))
    # 뜻 없는 글자판을 나무색으로 덮는다
    d=ImageDraw.Draw(im); q=[(897,490),(978,452),(980,484),(899,519)]; q=[(x*k/2,y*k/2) for x,y in q]
    pl=Image.new('L',im.size); ImageDraw.Draw(pl).polygon(q,fill=255); im.paste((206,160,112,255),mask=pl.filter(ImageFilter.GaussianBlur(2)))
    return im.transpose(Image.FLIP_LEFT_RIGHT)
if __name__=='__main__':
    if 'ship' in sys.argv or len(sys.argv)<2: save(paper(fit(ship(),w=1100),9),'ship',90)
    if 'pals' in sys.argv or len(sys.argv)<2:
        for n,k,w in [('상괭이','porpoise',760),('혹등고래','humpback',860),('분홍돌고래','boto',760),('향유고래','sperm',880),('일각고래','narwhal',780),('대왕고래','blue',960),('범고래','orca',780),('벨루가','beluga',560),('돌고래','dolphin',480),
          ('프시타코사우루스','psitta',560),('트리케라톱스','trike',560),('카르노타우루스','carno',560),('스피노사우루스','spino',640),('이구아노돈','iguano',560),('아마르가사우루스','amarga',680),('티라노사우루스','trex',560),('프테라노돈','ptera',460),('플레시오사우루스','plesio',560),
          ('해파리','jelly',360),('물고기','fish',300),('o_gull','gull',300),('o_lifebuoy','buoy',420),('o_cloud','cloudy',420),('o_mossrock','moss',420),('o_log','log',420),('o_star','star',300),('o_heart','heart',220),('o_drum','drum',300)]:
            save(paper(fit(up(Image.open(R+'shared/pics/%s.webp'%n)),w=w-16),max(4,round(w*.009))),k)
    if 'twins' in sys.argv or len(sys.argv)<2:
        for t in ('tino','coco'):
            for p in ('sit','sitkick','cheer','waveboth','point','surprise','clap','wave','back','thumbsup','dance'):
                save(paper(fit(Image.open(R+'art/library/%s_%s_v2.webp'%(t,p)).convert('RGBA'),h=500),7),t+'_'+p,86)
            save(paper(fit(up(Image.open(R+'shared/pics/o_%s_sleep.webp'%t)),h=430),7),t+'_sleep',86)
