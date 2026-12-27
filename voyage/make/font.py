# Jua(OFL 1.1, @fontsource/jua) 조각 묶음에서 이 게임이 쓰는 글자만 한 파일로
import glob,sys,os,tempfile
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter,Options
from fontTools.merge import Merger
src,out=sys.argv[1],sys.argv[2]; here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
txt=set(''.join(open(f,encoding='utf8').read() for f in glob.glob(here+'/*.js')+[here+'/index.html'])); need={ord(c) for c in txt if ord(c)>=32 and (ord(c)<127 or 0xac00<=ord(c)<=0xd7a3 or c in '·…')}
tmp=[]; td=tempfile.mkdtemp()
for f in sorted(glob.glob(src+'/jua-*-400-normal.woff2')):
    t=TTFont(f); have=set(t.getBestCmap())&need
    if not have: continue
    need-=have; o=Options(); o.layout_features=[]; o.drop_tables+=['GSUB','GPOS','GDEF','DSIG','vhea','vmtx','VORG']; s=Subsetter(o); s.populate(unicodes=have); s.subset(t); t.flavor=None; p=td+'/%d.ttf'%len(tmp); t.save(p); tmp.append(p)
m=Merger().merge(tmp); m.flavor='woff2'; m.save(out); print(len(tmp),'조각',os.path.getsize(out),'바이트. 못 찾은 글자:',''.join(map(chr,need)))
