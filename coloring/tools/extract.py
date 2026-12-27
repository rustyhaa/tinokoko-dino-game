import sys, numpy as np, cv2
from PIL import Image
from skimage.morphology import skeletonize, remove_small_objects, disk, binary_dilation, binary_opening
from skimage.measure import label, regionprops
from scipy import ndimage as ndi

def extract(src, dst, k=9, merge_t=28, dark_region_L=90, blob_t=60, chroma_min=12, blob_passes=((4,110,0.01),), gmed=5, min_sk=25, min_frac=0.0025, dark_t=70, lw=3, scale=1.0, debug=None):
    im = Image.open(src).convert('RGBA')
    if scale!=1.0: im = im.resize((int(im.width*scale), int(im.height*scale)), Image.LANCZOS)
    a = np.array(im)
    alpha = a[...,3] > 128
    rgb = a[...,:3].astype(np.float32)
    w = a[...,3:4].astype(np.float32)/255
    rgb = (rgb*w + 255*(1-w)).astype(np.uint8)
    H,W = alpha.shape
    sm = cv2.bilateralFilter(rgb, 9, 60, 9)
    sm = cv2.medianBlur(sm, 7)
    lab = cv2.cvtColor(sm, cv2.COLOR_RGB2LAB).astype(np.float32)
    gray = cv2.medianBlur(cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY), gmed)
    # dark strokes (original outline): dark & thin
    labf = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    chroma = np.hypot(labf[...,1]-128, labf[...,2]-128)
    dark = (gray < dark_t) & alpha & (chroma < 22)
    thick = binary_opening(dark, disk(5))
    thin = dark & ~binary_dilation(thick, disk(1))
    # segmentation
    pts = lab[alpha]
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5)
    _, lbl, cen = cv2.kmeans(pts, k, None, crit, 4, cv2.KMEANS_PP_CENTERS)
    # merge clusters with close centers (shading variants)
    lbl = lbl.ravel(); cen = cen.copy()
    par = list(range(k))
    def find(x):
        while par[x]!=x: x=par[x]
        return x
    def de(a,b):
        d = cen[a]-cen[b]
        ca = np.hypot(cen[a][1]-128, cen[a][2]-128); cb = np.hypot(cen[b][1]-128, cen[b][2]-128)
        wl = 0.25 if min(ca,cb) > chroma_min else 0.6
        return np.sqrt((d[0]*wl)**2 + d[1]**2 + d[2]**2)
    while True:
        roots = sorted(set(find(i) for i in range(k)))
        best=None
        for i in roots:
            for j in roots:
                if i<j:
                    d=de(i,j)
                    if best is None or d<best[0]: best=(d,i,j)
        if best is None or best[0] > merge_t: break
        _,i,j = best
        ni=(lbl==i).sum(); nj=(lbl==j).sum()
        cen[i] = (cen[i]*ni+cen[j]*nj)/(ni+nj); par[j]=i
        lbl = np.where(lbl==j, i, lbl)
    L = np.full((H,W), -1, np.int32); L[alpha] = lbl
    # treat dark-stroke pixels as unknown, fill from neighbors
    L[thin] = -2
    # merge small components iteratively
    area_min = int(min_frac * alpha.sum())
    for it in range(3):
        out = L.copy()
        for c in range(k):
            comp, n = ndi.label(L==c)
            if n==0: continue
            sizes = ndi.sum(np.ones_like(comp), comp, range(1,n+1))
            for i,s in enumerate(sizes,1):
                if s < area_min:
                    out[comp==i] = -2
        L = out
        # fill -2 by nearest valid label
        unk = L==-2
        if unk.any():
            valid = L>=0
            idx = ndi.distance_transform_edt(~valid, return_distances=False, return_indices=True)
            L2 = L[idx[0], idx[1]]
            L = np.where(unk, L2, L)
    # drop thin strokes inside big dark regions (e.g. Coco body texture)
    darkc = [c for c in range(k) if cen[c][0] < dark_region_L]
    if darkc:
        dr = np.isin(L, darkc)
        dr = ndi.binary_erosion(dr, structure=disk(6))
        thin = thin & ~dr
    # boundaries
    b = np.zeros_like(alpha)
    b[:,1:] |= L[:,1:]!=L[:,:-1]; b[1:,:] |= L[1:,:]!=L[:-1,:]
    lines = b | thin
    lines = ndi.binary_closing(lines, structure=disk(3))
    sk = skeletonize(lines)
    sk = remove_small_objects(sk, min_sk, connectivity=2)
    out = binary_dilation(sk, disk(lw))
    # solid dark blobs (pupils, nose) kept black if small
    for (br, rt, amax) in blob_passes:
        blobs = binary_opening((gray < blob_t) & alpha, disk(br))
        lab_b = label(blobs)
        for r in regionprops(lab_b):
            if r.area < amax*alpha.sum():
                m = lab_b==r.label
                ring = ndi.binary_dilation(m, structure=disk(5)) & ~ndi.binary_dilation(m, structure=disk(1))
                if np.median(gray[ring]) > rt:
                    out[m] = True
    img = np.full((H,W,4), 0, np.uint8)
    img[out] = (40,32,28,255)
    Image.fromarray(img).save(dst)
    if debug:
        pal = (np.random.RandomState(1).rand(k+3,3)*255).astype(np.uint8)
        Image.fromarray(pal[L+2]).save(debug)

if __name__=='__main__':
    kw = eval('dict('+sys.argv[4]+')') if len(sys.argv)>4 else {}
    extract(sys.argv[1], sys.argv[2], debug=sys.argv[3], **kw)
