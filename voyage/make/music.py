"""노래 만들기: 16마디 6/8 노래 하나를 바다별 반주·가락과 친구별 줄기로 따로 굽는다(같은 길이라 겹쳐 틀면 합주가 됨).
소리는 FluidR3 GM(MIT). fluidsynth, ffmpeg, mido 필요."""
import mido,random,subprocess,os,sys
from concurrent.futures import ThreadPoolExecutor
OUT='/home/user/tinokoko-dino-game/voyage/snd/'; TMP='/tmp/claude-0/s/660871859974/scratchpad/mus/'; os.makedirs(TMP,exist_ok=True)
SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'; E=240; BAR=6; random.seed(3)
N={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
def p(s): return N[s[:-1]]+12*(int(s[-1])+1)
# (근음, 화음음) 반 마디 단위
Cq={'D':('D','D F# A'),'A':('A','A C# E'),'A/C#':('C#','A C# E'),'Bm':('B','B D F#'),'G':('G','G B D'),'F#m':('F#','F# A C#'),'D/F#':('F#','D F# A'),'Em':('E','E G B')}
PR=['D','A/C#','Bm','G','D','G',('Em','A'),'A','G','A','F#m','Bm','G','D/F#',('Em','A'),'D']
def ch(bar,half): c=PR[bar%16]; return Cq[c if isinstance(c,str) else c[half]]
def tones(bar,half,lo,n):   # lo 위로 화음음 n개
    s=[N[x] for x in ch(bar,half)[1].split()]; r=[]; q=lo
    while len(r)<n:
        if q%12 in s: r.append(q)
        q+=1
    return r
def root(bar,half,lo): r=N[ch(bar,half)[0]]; return next(q for q in range(lo,lo+12) if q%12==r)
M='''A4 2 F#4 1 A4 2 D5 1|E5 3 C#5 2 A4 1|D5 2 B4 1 D5 2 F#5 1|D5 5 B4 1|A4 2 F#4 1 A4 2 D5 1|G5 3 F#5 2 E5 1|E5 2 D5 1 C#5 2 E5 1|A4 5 A4 1|B4 2 D5 1 G5 2 F#5 1|E5 3 C#5 2 E5 1|F#5 2 E5 1 C#5 2 A4 1|D5 5 D5 1|B4 2 D5 1 G5 2 A5 1|A5 3 F#5 2 D5 1|E5 2 F#5 1 E5 2 C#5 1|D5 6'''
def line(txt,v=92,oct=0):
    r=[]
    for b,bar in enumerate(txt.split('|')):
        t=0; w=bar.split()
        for a,l in zip(w[::2],w[1::2]):
            l=int(l)
            if a!='-': r.append((b*6+t,p(a)+12*oct,l*.94,v+(6 if t==0 else 0)))
            t+=l
        assert t==6,(b,bar)
    return r
MEL=lambda o=0,v=92: line(M,v,o)
def arp(lo,pat,v=70,l=1.6): return [(b*6+i,tones(b,i//3,lo,6)[k],l,v+(10 if i%3==0 else 0)) for b in range(16) for i,k in enumerate(pat) if k is not None]
def pad(lo,n=3,v=55): 
    r=[]
    for b in range(16):
        if isinstance(PR[b],str): r+=[(b*6,q,5.95,v) for q in tones(b,0,lo,n)]
        else: r+=[(b*6+3*h,q,2.95,v) for h in(0,1) for q in tones(b,h,lo,n)]
    return r
def bass(lo,v=78,l=2.6): return [(b*6+3*h,root(b,h,lo)+(7 if h and isinstance(PR[b],str) and b%2 else 0),l,v-8*h) for b in range(16) for h in (0,1)]
def strum(lo,v=62): return [(b*6+i+j*.06,q,.9,v-(0 if i in(0,3) else 14)) for b in range(16) for i in (0,2,3,5) for j,q in enumerate(tones(b,i//3,lo,4))]
def drum(pat,v=80): return [(b*6+t,n,.5,int(v*a)) for b in range(16) for t,n,a in pat]
# 트랙: (악기번호 또는 'dr', 음들, 음량)
S={
 'acc1':[(107,arp(50,[0,2,3,4,3,2],72),105),(48,pad(57,3,44),70),(32,bass(38,66),90)],            'mel1':[(77,MEL(0,84),100),(79,MEL(0,60),60)],
 'acc2':[(24,strum(55,66),105),(12,arp(50,[0,None,2,3,None,2],66),90),(32,bass(38),100)],            'mel2':[(114,MEL(0,78),105),(12,MEL(0,56),70)],
 'acc3':[(108,arp(62,[0,2,1,3,2,4],78),110),(24,arp(50,[0,2,3,2,4,3],56),90),(32,bass(38),95),('dr',drum([(0,70,.5),(1,70,.3),(2,70,.4),(3,70,.5),(4,70,.3),(5,70,.4)],64),80)], 'mel3':[(75,MEL(0,90),110)],
 'acc4':[(89,pad(50,4,64),110),(4,arp(50,[0,2,None,4,None,3],54,3),95),(43,bass(26,54,5.6)[::2],90)],'mel4':[(11,MEL(0,66),100),(92,MEL(-1,46),70)],
 'acc5':[(10,arp(74,[0,2,4,3,4,2],64),105),(44,pad(62,3,36),70),(91,pad(57,3,46),80),(32,bass(38,50),80)],'mel5':[(8,MEL(1,84),110),(8,MEL(0,60),80)],
 'acc6':[(46,arp(50,[0,2,3,4,5,4],74,2.4),110),(48,pad(57,4,52),85),(43,bass(38,64),95)],             'mel6':[(68,MEL(0,78),95),(48,MEL(0,56),70)],
 # 친구들의 줄기
 'porpoise':[(79,line('- 3 F#5 1 A5 1 F#5 1|- 3 E5 1 A5 1 E5 1|- 3 F#5 1 B5 1 F#5 1|- 3 G5 1 B5 1 D6 1|- 3 F#5 1 A5 1 D6 1|- 3 B5 1 G5 1 D5 1|G5 1 F#5 1 E5 1 E5 1 F#5 1 G5 1|A5 5 - 1|- 3 G5 1 B5 1 G5 1|- 3 A5 1 E5 1 A5 1|- 3 A5 1 F#5 1 A5 1|- 3 B5 1 F#5 1 B5 1|- 3 D6 1 B5 1 G5 1|- 3 D6 1 A5 1 F#5 1|G5 1 F#5 1 E5 1 A5 1 G5 1 E5 1|F#5 5 - 1',84),105)],
 'humpback':[(52,line('F#4 6|E4 6|D4 6|G4 6|F#4 6|B4 6|G4 3 A4 3|C#5 6|B4 6|C#5 6|A4 6|F#4 6|G4 6|A4 6|B4 3 A4 3|A4 6',92),115),(53,pad(62,2,48),70)],
 'boto':[(78,line('A5 1 B5 1 A5 1 F#5 3|- 6|B5 1 C#6 1 B5 1 F#5 3|- 6|A5 1 B5 1 A5 1 D6 3|- 6|B5 1 A5 1 G5 1 E5 3|E5 1 F#5 1 G#5 1 A5 3|D6 1 B5 1 G5 1 D5 3|- 6|C#6 1 A5 1 F#5 1 C#5 3|- 6|D6 1 B5 1 G5 1 B5 3|- 6|G5 1 A5 1 B5 1 C#6 3|D6 5 - 1',70),95)],
 'sperm':[(42,line('D3 3 A3 3|C#3 3 A3 3|B2 3 F#3 3|G2 3 D3 3|D3 3 F#3 3|G3 3 B3 3|E3 3 A3 3|A2 6|G3 3 D3 3|A3 3 E3 3|F#3 3 C#3 3|B2 3 F#3 3|G2 3 B2 3|F#3 3 A3 3|E3 3 A2 3|D3 6',94),110),('dr',[(b*6+t,n,.3,v) for b in range(16) for t,n,v in ([(0,77,88),(.5,77,70),(1,76,92),(3,77,80),(4,76,86)] if b%2 else [(3,76,80),(3.5,76,66),(4,77,90)])],100)],
 'narwhal':[(9,arp(74,[4,3,1,3,4,5],66,1.2),95)],
 'blue':[(58,bass(26,88,2.8),105),(52,[(t,q-12,l,v) for t,q,l,v in bass(50,74,2.9)],90),(43,bass(26,80,2.8),100)],
 'psitta':[('dr',drum([(0,82,1),(1,82,.5),(2,82,.7),(3,82,.9),(4,82,.5),(5,82,.7),(2,85,.7),(2.5,85,.6),(5,85,.8)],92),110)],
 'trike':[(116,[(b*6+t,q,2,v) for b in range(16) for t,q,v in ([(0,45,112),(3,45,84),(5,50,74)] if b%4!=3 else [(0,45,112),(2,50,78),(3,45,96),(4,50,86),(5,50,96)])],115)],
 'carno':[('dr',drum([(0,54,.6),(1,54,.35),(2,54,.5),(3,54,.95),(4,54,.35),(5,54,.5),(3,39,.9)],90),100)],
 'spino':[(13,arp(62,[0,3,2,3,1,3],78,.7),100)],
 'iguano':[(45,[(b*6+i,q,.6,80 if i!=2 and i!=5 else 64) for b in range(16) for i in (1,2,4,5) for q in tones(b,i//3,57,3)]+bass(38,92,.8),110)],
 'amarga':[(60,line('- 1 D4 1 F#4 1 A4 3|- 1 C#4 1 E4 1 A4 3|- 1 D4 1 F#4 1 B4 3|- 1 D4 1 G4 1 B4 3|- 1 D4 1 F#4 1 A4 3|- 1 D4 1 G4 1 B4 3|B4 3 C#5 3|A4 6|- 1 D4 1 G4 1 B4 3|- 1 E4 1 A4 1 C#5 3|- 1 C#4 1 F#4 1 A4 3|- 1 D4 1 F#4 1 B4 3|- 1 D4 1 G4 1 D5 3|- 1 D4 1 F#4 1 A4 3|G4 3 A4 3|F#4 6',86),110)],
 'orca':[(40,MEL(1,80),80),(48,MEL(0,84),100)],
 'trex':[(47,bass(38,100,2.4),115),('dr',[(0,49,3,70),(48,49,3,76)],90)],
}
def midi(tracks,f,reps=1,off=0,tr=0):
    m=mido.MidiFile(ticks_per_beat=480); c=0
    for prog,notes,vol in tracks:
        t=mido.MidiTrack(); m.tracks.append(t); k=9 if prog=='dr' else c
        if prog!='dr': c+=1; c+=c==9; t.append(mido.Message('program_change',program=prog,channel=k))
        t.append(mido.Message('control_change',control=7,value=min(127,vol),channel=k)); t.append(mido.Message('control_change',control=91,value=70,channel=k)); ev=[]
        for r in range(reps):
            for s,q,l,v in notes:
                q=int(q+(tr if prog!='dr' else 0)); a=round((s+r*96+off)*E+random.uniform(0,5)); ev+=[(a,1,q,max(1,min(127,int(v+random.uniform(-4,4))))),(a+max(20,round(l*E)),0,q,0)]
        ev.sort(key=lambda e:(e[0],e[1])); z=0
        for a,on,q,v in ev: t.append(mido.Message('note_on' if on else 'note_off',note=q,velocity=v,channel=k,time=a-z)); z=a
    m.save(f)
def render(n,mid,cut=None,ch=1,br='40k',gain=.7,af=''):
    w=TMP+n+'.wav'; subprocess.run(['fluidsynth','-ni','-q','-g',str(gain),'-r','44100','-o','synth.reverb.room-size=0.75','-o','synth.reverb.level=0.55','-F',w,SF,mid],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    a=['ffmpeg','-y','-loglevel','error']+(['-ss',str(cut[0]),'-t',str(cut[1])] if cut else [])+['-i',w]+(['-af',af] if af else [])+['-ac',str(ch),'-ar','24000' if br=='40k' else '32000','-b:a',br,'-compression_level','0',OUT+n+'.mp3']; subprocess.run(a,check=True); return n
def stem(n): f=TMP+n+'.mid'; midi(S[n],f,3); return render(n,f,(23.75,24.75))
def finale():
    T=[]; shift=lambda tr,b,a=0,z=96,tp=0,g=1: [(pr,[(s+b*6,q+(tp if pr!='dr' else 0),l,min(127,v*g)) for s,q,l,v in ns if a<=s<z],vol) for pr,ns,vol in tr]
    T+=[(10,[(s,q+12,l,v) for s,q,l,v in MEL(0,80) if s<24],110),(46,[(s,q,l,v) for s,q,l,v in arp(50,[0,2,3,4,5,4],60,2.4) if s<24],90)]
    order=['porpoise','psitta','humpback','trike','boto','carno','sperm','spino','narwhal','iguano','blue','amarga']
    for ps in (4,20): T+=shift(S['acc6'],ps)+shift(S['mel6'],ps,g=.9)
    for i,n in enumerate(order):
        at=4+i*2
        for ps in (4,20): T+=shift(S[n],ps,max(0,(at-ps)*6),96)
    T+=[('dr',[(35*6+i*.25,38,.2,30+i*3) for i in range(24)]+[(35*6,49,3,60)],90)]
    for n in ['acc6','acc2','orca','trex']+order: T+=shift(S[n],36,tp=2)
    T+=shift([(52,MEL(0,96),115),(61,MEL(0,80),95)],36,tp=2)
    e=52*6; T+=[(pr,[(e,p(x),22,v) for x in xs.split()],vol) for pr,xs,v,vol in [(48,'E3 B3 E4 G#4 B4 E5',90,110),(52,'E4 G#4 B4',90,110),(61,'E3 B3 E4',90,95),(47,'E2',115,120),(46,'E3 B3 E4 G#4 B4 E5 G#5 B5 E6',90,110)]]+[('dr',[(e,49,8,110),(e,57,8,90)],110),(10,[(e+6+i*1.5,p(x),3,70) for i,x in enumerate('B5 G#5 B5 E6'.split())],110)]
    return T
def big(n,tr,ln,**k):
    # 채널이 16개뿐이라 나눠 굽고 섞는다
    ps=[tr[i:i+13] for i in range(0,len(tr),13)]; ws=[]
    for i,q in enumerate(ps):
        f=TMP+n+str(i)+'.mid'; midi(q,f); w=TMP+n+str(i)+'.wav'; ws.append(w); subprocess.run(['fluidsynth','-ni','-q','-g','.45','-r','44100','-o','synth.reverb.room-size=0.8','-o','synth.reverb.level=0.6','-F',w,SF,f],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    subprocess.run(['ffmpeg','-y','-loglevel','error']+sum([['-i',w] for w in ws],[])+['-filter_complex','amix=inputs=%d:normalize=0,acompressor=threshold=-16dB:ratio=3:attack=15:release=250,loudnorm=I=-16:TP=-1.5'%len(ws),'-t',str(ln),'-ar','32000','-b:a','80k','-compression_level','0',OUT+n+'.mp3'],check=True); return n
def ones():
    J={'mari':[(12,[(0,74,3,110)],120)],'bell':[(9,[(0,86,4,100)],110),(10,[(0,86,4,80)],100)],'taiko':[(116,[(0,45,4,120)],127)],'harp':[(46,[(i*.22,p(x),6,70+i*3) for i,x in enumerate('D4 F#4 A4 B4 D5 F#5 A5 B5 D6 F#6 A6 D7'.split())],120)],
       'choir':[(52,[(0,p(x),9,v) for x,v in (('D4',95),('A4',95),('D5',100),('F#5',95))],120),(48,[(0,p(x),9,70) for x in 'D3 A3 D4 F#4'.split()],100),('dr',[(0,49,6,80)],90)],'clap':[('dr',[(0,39,1,110)],120)],'wood':[('dr',[(0,76,1,115)],127)]}
    for n,t in J.items(): f=TMP+n+'.mid'; midi(t,f); render(n,f,(0,{'choir':5,'harp':5,'bell':3.5}.get(n,2)),br='64k',af='afade=t=out:st=%s:d=0.4'%({'choir':4.6,'harp':4.6,'bell':3.1}.get(n,1.6)))
    return 'ones'
if __name__=='__main__':
    with ThreadPoolExecutor(4) as x:
        fs=[x.submit(stem,n) for n in S]+[x.submit(big,'finale',finale(),88),x.submit(ones)]
        # 제목 노래: 하프 전주 + 오카리나 가락, 뒤에 합창
        T=[(46,[(s,q,l,v) for s,q,l,v in arp(50,[0,2,3,4,5,4],70,2.4)],105),(48,pad(57,3,48),80),(79,[z for z in MEL(0,84)],100),(52,[z for z in line(M,70) if z[0]>=48],90),(43,bass(38,60),90),(10,[(s,q+12,l,60) for s,q,l,v in MEL() if s>=48],80)]
        fs.append(x.submit(lambda:(midi(T,TMP+'title.mid',3),render('title',TMP+'title.mid',(23.75,24.75),2,'72k'))))
        for f in fs: f.result()
    print(sorted(os.listdir(OUT)))
