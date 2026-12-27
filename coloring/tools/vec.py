# 1px 뼈대 -> 그래프 -> 잔가지 제거 -> 매끈한 곡선 -> 굵기 일정, 끝 둥근 선으로 다시 그림
import numpy as np
from scipy import ndimage as ndi
from scipy.ndimage import gaussian_filter1d
from skimage.morphology import skeletonize
from PIL import Image, ImageDraw
K8 = np.array([[1,1,1],[1,0,1],[1,1,1]])
OFF = [(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]
def trace(sk):
    H,W = sk.shape
    nb = ndi.convolve(sk.astype(int), K8, mode='constant') * sk
    node = sk & (nb != 2)
    nlab, nn = ndi.label(node, structure=np.ones((3,3)))
    cent = ndi.center_of_mass(node, nlab, range(1, nn+1))
    cent = [(c[1], c[0]) for c in cent]  # x,y
    visited = np.zeros_like(sk)
    edges = []
    ys, xs = np.nonzero(node)
    for y, x in zip(ys, xs):
        for dy, dx in OFF:
            y1, x1 = y+dy, x+dx
            if not (0<=y1<H and 0<=x1<W) or not sk[y1,x1] or node[y1,x1] or visited[y1,x1]: continue
            path = [(x, y)]; py, px = y, x; cy, cx = y1, x1; end = None
            while True:
                visited[cy,cx] = True; path.append((cx, cy))
                nxt = None
                for ey, ex in OFF:
                    ny, nx_ = cy+ey, cx+ex
                    if not (0<=ny<H and 0<=nx_<W) or not sk[ny,nx_] or (ny==py and nx_==px): continue
                    if node[ny,nx_]:
                        if nlab[ny,nx_] != nlab[y,x] or len(path) > 2: end = (nx_, ny); break
                        continue
                    if not visited[ny,nx_]: nxt = (ny, nx_); break
                if end is not None or nxt is None: break
                py, px = cy, cx; cy, cx = nxt
            a = nlab[y,x]-1
            if end is not None:
                b = nlab[end[1], end[0]]-1; path.append(end)
            else:
                b = None
            edges.append([a, b, path])
    # 남은 것은 닫힌 고리
    rest = sk & ~node & ~visited
    rl, rn = ndi.label(rest, structure=np.ones((3,3)))
    loops = []
    for i in range(1, rn+1):
        m = rl == i; ys2, xs2 = np.nonzero(m)
        y, x = ys2[0], xs2[0]; path=[(x,y)]; seen={(y,x)}; py,px=None,None
        while True:
            nxt=None
            for ey,ex in OFF:
                ny,nx_=y+ey,x+ex
                if 0<=ny<H and 0<=nx_<W and m[ny,nx_] and (ny,nx_) not in seen: nxt=(ny,nx_); break
            if nxt is None: break
            seen.add(nxt); y,x=nxt; path.append((x,y))
        loops.append(path)
    return edges, loops, cent

def clean(mask, spur=34, iso=45, rounds=3, hole=520):
    # 선 사이에 낀 아주 작은 틈(이중선)은 메워서 한 줄로 만든다
    lab, n = ndi.label(~mask)
    if n:
        sz = np.bincount(lab.ravel()); small = sz < hole; small[0] = False
        mask = mask | small[lab]
    sk = skeletonize(mask)
    for _ in range(rounds):
        edges, loops, cent = trace(sk)
        deg = {}
        for a,b,p in edges:
            deg[a] = deg.get(a,0)+1
            if b is not None: deg[b] = deg.get(b,0)+1
        keep = np.zeros_like(sk); changed = False
        for a,b,p in edges:
            free_a = deg.get(a,0) == 1; free_b = (b is None) or deg.get(b,0) == 1
            n = len(p)
            if (free_a != free_b) and n < spur: changed = True; continue     # 잔가지
            if free_a and free_b and n < iso: changed = True; continue       # 외톨이 짧은 선
            for x,y in p: keep[y,x] = True
        for p in loops:
            if len(p) < iso: changed = True; continue
            for x,y in p: keep[y,x] = True
        for i,(cx,cy) in enumerate(cent):
            if deg.get(i,0) >= 2: keep[int(round(cy)), int(round(cx))] = True
        sk = skeletonize(ndi.binary_dilation(keep, structure=np.ones((3,3))))
        if not changed: break
    return trace(sk)

def smooth(p, closed, sigma):
    a = np.array(p, float)
    if len(a) < 5: return a
    if closed:
        return np.stack([gaussian_filter1d(a[:,0], sigma, mode='wrap'), gaussian_filter1d(a[:,1], sigma, mode='wrap')], 1)
    s = np.stack([gaussian_filter1d(a[:,0], sigma, mode='nearest'), gaussian_filter1d(a[:,1], sigma, mode='nearest')], 1)
    s[0] = a[0]; s[-1] = a[-1]
    return s

def render(mask, S, lw, sigma=3.0, ss=4, extra=None, blobs=None):
    edges, loops, cent = clean(mask)
    im = Image.new('L', (S*ss, S*ss), 0); d = ImageDraw.Draw(im)
    W = lw*ss; r = W/2
    def poly(pts, closed=False):
        q = [(float(x)*ss+ss/2, float(y)*ss+ss/2) for x,y in pts]
        if closed: q = q + q[:1]
        if len(q) == 1: q = q*2
        d.line(q, fill=255, width=int(W), joint='curve')
        for x,y in (q[0], q[-1]): d.ellipse([x-r, y-r, x+r, y+r], fill=255)
    for a,b,p in edges: poly(smooth(p, False, sigma))
    for p in loops: poly(smooth(p, True, sigma), closed=True)
    if extra: extra(d, ss)
    if blobs is not None:
        bl = ndi.gaussian_filter(blobs.astype(np.float32), 1.2) > 0.5
        bi = Image.fromarray((bl*255).astype(np.uint8)).resize((S*ss,S*ss), Image.BILINEAR)
        im = Image.fromarray(np.maximum(np.array(im), (np.array(bi)>127)*255).astype(np.uint8))
    return im.resize((S,S), Image.LANCZOS)
