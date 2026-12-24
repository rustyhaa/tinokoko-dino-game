# 원본 그림 -> 부드러운 칸 경계선(1px 뼈대용 마스크) + 눈동자 같은 검은 덩어리
import numpy as np, cv2
from PIL import Image
from skimage.morphology import skeletonize, remove_small_objects, disk, binary_dilation, binary_opening
from skimage.measure import label, regionprops
from scipy import ndimage as ndi

def extract(src, k=12, merge_t=22, dark_region_L=90, blob_t=60, chroma_min=12, blob_passes=((4,110,0.01),),
            gmed=5, min_sk=60, min_frac=0.004, dark_t=70, mode_sigma=4.0, feat_min=40, edge_band=6, thin_r=0, **_):
    im = Image.open(src).convert('RGBA')
    a = np.array(im)
    al_soft = ndi.gaussian_filter(a[...,3].astype(np.float32)/255, 2.0)
    alpha = al_soft > 0.5
    rgb = a[...,:3].astype(np.float32); w = a[...,3:4].astype(np.float32)/255
    rgb = (rgb*w + 255*(1-w)).astype(np.uint8)
    H,W = alpha.shape
    sm = cv2.medianBlur(cv2.bilateralFilter(rgb, 9, 60, 9), 7)
    lab = cv2.cvtColor(sm, cv2.COLOR_RGB2LAB).astype(np.float32)
    gray = cv2.medianBlur(cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY), gmed)
    labf = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    chroma = np.hypot(labf[...,1]-128, labf[...,2]-128)
    dark = (gray < dark_t) & alpha & (chroma < 22)
    thick = binary_opening(dark, disk(5))
    thin = dark & ~binary_dilation(thick, disk(1))
    pts = lab[alpha]
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5)
    cv2.setRNGSeed(7)
    _, lbl, cen = cv2.kmeans(pts, k, None, crit, 4, cv2.KMEANS_PP_CENTERS)
    lbl = lbl.ravel(); cen = cen.copy(); par = list(range(k))
    def find(x):
        while par[x]!=x: x=par[x]
        return x
    def de(a,b):
        d = cen[a]-cen[b]
        ca = np.hypot(cen[a][1]-128, cen[a][2]-128); cb = np.hypot(cen[b][1]-128, cen[b][2]-128)
        wl = 0.25 if min(ca,cb) > chroma_min else 0.6
        return np.sqrt((d[0]*wl)**2 + d[1]**2 + d[2]**2)
    while True:
        roots = sorted(set(find(i) for i in range(k))); best=None
        for i in roots:
            for j in roots:
                if i<j:
                    d=de(i,j)
                    if best is None or d<best[0]: best=(d,i,j)
        if best is None or best[0] > merge_t: break
        _,i,j = best; ni=(lbl==i).sum(); nj=(lbl==j).sum()
        cen[i] = (cen[i]*ni+cen[j]*nj)/(ni+nj); par[j]=i; lbl = np.where(lbl==j, i, lbl)
    L = np.full((H,W), -1, np.int32); L[alpha] = lbl
    L[thin] = -2
    area_min = int(min_frac * alpha.sum())
    def fill_unknown(L):
        unk = L==-2
        if unk.any():
            valid = L>=0
            idx = ndi.distance_transform_edt(~valid, return_distances=False, return_indices=True)
            L = np.where(unk, L[idx[0], idx[1]], L)
        return L
    def drop_small(L):
        out = L.copy()
        for c in range(k):
            comp, n = ndi.label(L==c)
            if n==0: continue
            sizes = ndi.sum(np.ones_like(comp), comp, range(1,n+1))
            for i,s in enumerate(sizes,1):
                if s < area_min: out[comp==i] = -2
        return out
    for _ in range(3): L = fill_unknown(drop_small(L))
    # 다수결로 칸 경계를 매끈하게 (떨림 제거)
    labs = [c for c in range(k) if (L==c).any()]
    acc = np.stack([ndi.gaussian_filter((L==c).astype(np.float32), mode_sigma) for c in labs])
    L2 = np.array(labs)[acc.argmax(0)]; L2[~alpha] = -1
    L2[alpha & (L2<0)] = -2
    L = L2
    for _ in range(2): L = fill_unknown(drop_small(L)); L[~alpha] = -1
    # 가는 초승달 칸(하이라이트)은 이웃 칸에 합쳐 이중선을 없앤다
    if thin_r:
        for _ in range(2):
            for c in range(k):
                comp, n = ndi.label(L==c)
                for i in range(1, n+1):
                    m = comp==i
                    if ndi.distance_transform_edt(np.pad(m,1))[1:-1,1:-1].max() < thin_r: L[m] = -2
            L = fill_unknown(L); L[~alpha] = -1
    # 바깥선 바로 안쪽 띠(원본 테두리 잉크)를 안쪽 칸 색으로 채워 이중선을 없앤다
    band = alpha & ~ndi.binary_erosion(alpha, structure=disk(edge_band))
    L[band] = -2; L = fill_unknown(L); L[~alpha] = -1
    # 큰 검은 칸 안의 잔선 제거
    darkc = [c for c in range(k) if cen[c][0] < dark_region_L]
    if darkc:
        dr = ndi.binary_erosion(np.isin(L, darkc), structure=disk(6)); thin = thin & ~dr
    # 경계에서 떨어진 안쪽 특징선(입·코)만 남김
    b = np.zeros_like(alpha)
    b[:,1:] |= L[:,1:]!=L[:,:-1]; b[1:,:] |= L[1:,:]!=L[:-1,:]
    feat = thin & ~binary_dilation(b, disk(6)) & ndi.binary_erosion(alpha, structure=disk(14))
    feat = remove_small_objects(feat, feat_min, connectivity=2)
    lines = b | feat
    lines = ndi.binary_closing(lines, structure=disk(3))
    blobs_out = np.zeros_like(alpha)
    deep = ndi.binary_erosion(alpha, structure=disk(10))
    for (br, rt, amax) in blob_passes:
        blobs = binary_opening((gray < blob_t) & alpha, disk(br))
        lab_b = label(blobs)
        for r in regionprops(lab_b):
            if r.area < amax*alpha.sum():
                m = lab_b==r.label
                if (m & ~deep).any(): continue   # 바깥선에 붙은 검은 띠는 눈동자가 아님
                ring = ndi.binary_dilation(m, structure=disk(5)) & ~ndi.binary_dilation(m, structure=disk(1))
                if np.median(gray[ring]) > rt: blobs_out |= m
    # 작은 점은 두 눈 사이·아래(코)에 있을 때만 남긴다 (몸의 얼룩 점 제거)
    lb, nb = ndi.label(blobs_out)
    if nb > 2:
        areas = ndi.sum(np.ones_like(lb), lb, range(1, nb+1)); order = np.argsort(areas)[::-1]
        eyes = [order[0]+1, order[1]+1]; ea = areas[order[1]]
        cs = ndi.center_of_mass(blobs_out, lb, eyes)
        x0, x1 = sorted([cs[0][1], cs[1][1]]); y0 = min(cs[0][0], cs[1][0]); dx = x1 - x0
        for i in range(1, nb+1):
            if i in eyes or areas[i-1] >= 0.3*ea: continue
            cy, cx = ndi.center_of_mass(blobs_out, lb, i)
            if not (x0 < cx < x1 and y0 - 0.1*dx < cy < y0 + 0.7*dx): blobs_out[lb == i] = False
    lines &= ~ndi.binary_erosion(blobs_out, structure=disk(2))
    return lines, blobs_out, alpha
