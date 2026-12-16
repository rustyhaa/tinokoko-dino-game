import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
from skimage.morphology import disk
S=1000
L=np.array(Image.open('/home/user/tinokoko-dino-game/coloring/pages/hello.png').split()[3])>60
lab,n=ndi.label(~L)
# Tino colored from original art, placed like compose.py (x=40,y=300,h=620)
src=Image.open('/tmp/art/tino_waveboth_v2.webp').convert('RGBA'); sc=620/src.height
src=np.array(src.resize((int(src.width*sc),620),Image.LANCZOS))
full=np.zeros((S,S,4),np.uint8); full[300:920,40:40+src.shape[1]]=src
col=np.full((S,S,3),255,np.uint8)
for r in range(1,n+1):
    m=lab==r
    if m.sum()<30: continue
    a=full[...,3][m]
    if (a>200).mean()>0.8:
        px=full[...,:3][m][a>200]; col[m]=np.median(px,0)
# sun yellow, ground green-ish
col[lab==lab[135,500]]=(255,216,77); col[lab==lab[990,500]]=(168,214,140)
col[L]=(40,32,28)
sheet=Image.fromarray(col)
og=Image.new('RGB',(1200,630),(247,243,236))
sh=sheet.resize((560,560),Image.LANCZOS)
card=Image.new('RGB',(562,562),(228,220,208)); card.paste(sh,(1,1))
og.paste(card,(49,34))
d=ImageDraw.Draw(og)
f1=ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',92)
f2=ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',40)
f3=ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',30)
d.text((665,170),'Tino',font=f1,fill=(40,32,28)); w=d.textlength('Tino ',font=f1)
d.text((665+w,170),'&',font=f1,fill=(40,32,28)); w2=d.textlength('& ',font=f1)
d.text((665+w+w2,170),'Coco',font=f1,fill=(40,32,28))
d.text((668,300),'Tap to color.',font=f2,fill=(40,32,28))
d.text((668,352),'No words needed.',font=f2,fill=(40,32,28))
d.text((668,470),'@tino.and.coco',font=f3,fill=(140,128,118))
og.save('/home/user/tinokoko-dino-game/coloring/og.png',optimize=True)
# icon: Tino head from original
t=Image.open('/tmp/art/tino_stand_v2.webp').convert('RGBA').crop((60,0,620,520))
ic=Image.new('RGBA',(180,180),(255,248,231,255)); t.thumbnail((164,164),Image.LANCZOS)
ic.alpha_composite(t,((180-t.width)//2,(180-t.height)//2+4)); ic.convert('RGB').save('/home/user/tinokoko-dino-game/coloring/icon.png',optimize=True)
