"""풍경 PNG에 흰 종이 테두리를 두르고 webp 로"""
import glob,os,sys
from PIL import Image
from cut import paper,save,fit
S='/tmp/claude-0/s/660871859974/scratchpad/scn/'
FAR={'hills','peaks','volcano','jungle','cloud1','cloud2','seabed'}
for f in sorted(glob.glob(S+'*.png')):
    n=os.path.basename(f)[:-4]
    if len(sys.argv)>1 and n not in sys.argv[1:]: continue
    im=Image.open(f).convert('RGBA'); im=paper(im,5 if n in FAR else 8); m=1000 if max(im.size)>1100 else max(im.size); save(fit(im,w=m) if im.width>=im.height else fit(im,h=m),n,84)
