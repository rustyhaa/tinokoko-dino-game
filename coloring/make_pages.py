#!/usr/bin/env python3
"""색칠 밑그림 만들기: voyage/img 친구 그림에서 굵은 선만 뽑아 coloring/pages/<이름>.png (투명 바탕, 1000x1000).
해·구름·땅·물방울은 기존 밑그림(hello, coco)에서 오려 쓴다. 옆에 띄우는 원본(색 있는 그림)은 coloring/refs/<이름>.webp. 실행: python3 coloring/make_pages.py  (numpy scipy pillow)"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as N
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); C = (40, 32, 28)
LAND = {'trex': 700, 'trike': 740, 'spino': 850, 'iguano': 740, 'amarga': 840, 'ptera': 760}
SEA = {'plesio': 820, 'narwhal': 800, 'beluga': 800, 'sperm': 820, 'dolphin': 740, 'jelly': 700}
def line(name, size):
    im = Image.open(os.path.join(R, 'voyage', 'img', name + '.webp')).convert('RGBA'); im = im.crop(im.getbbox()); k = min(size / im.width, 700 / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); a = np.pad(np.asarray(im).astype(float), ((14, 14), (14, 14), (0, 0))); al = a[..., 3:] / 255
    g = N.gaussian_filter((a[..., :3] * al + 255 * (1 - al)) @ [.3, .59, .11], 1.5); m = (g < 95) | ((g < N.gaussian_filter(g, 22) - 34) & (g < 150))
    L, n = N.label(m, np.ones((3, 3))); s = N.sum(m, L, range(1, n + 1)); m = np.isin(L, 1 + np.flatnonzero(s > 260))
    m = N.binary_closing(m, iterations=2); d = N.distance_transform_edt(~m); return np.clip(2.6 - N.gaussian_filter(d, .7), 0, 1)   # 기존 밑그림만큼 굵게
def part(page, y0, y1): a = np.asarray(Image.open(os.path.join(R, 'coloring', 'pages', page + '.png')))[..., 3] / 255.; b = np.zeros_like(a); b[y0:y1] = a[y0:y1]; return b
def bubbles():
    a = np.asarray(Image.open(os.path.join(R, 'coloring', 'pages', 'coco.png')))[..., 3] / 255.; b = np.zeros_like(a)
    for x, y, w, h in ((179, 124, 52, 52), (810, 140, 100, 100), (96, 196, 88, 88), (881, 306, 48, 48)): b[y - 2:y + h + 2, x - 2:x + w + 2] = a[y - 2:y + h + 2, x - 2:x + w + 2]
    return np.roll(b, -95, 0)
# 처음 넉 장의 원본: 그림 자리(x0, y0, x1, y1)에 같은 자세의 그림을 얹는다
FIRST = {'hello': [('tino_waveboth', 40, 300, 484, 921), ('coco_waveboth', 582, 299, 962, 922)], 'yay': [('tino_jumpwave', 21, 250, 505, 891), ('coco_jumpwave', 569, 249, 980, 891)],
         'tino': [('tino_stand', 222, 154, 703, 946)], 'coco': [('coco_stand', 319, 154, 770, 946)]}
def ref(name, back, art, sea, extra=()):   # back: 배경 선(0~1), art: [(그림, x0, y0, x1, y1)]. 배경은 팔레트 색을 옅게
    light = lambda h, k=.6: np.array([int(h[i:i + 2], 16) * k + 255 * (1 - k) for i in (1, 3, 5)])
    img = np.zeros((1000, 1000, 3)) + 255; L, n = N.label(N.binary_dilation(back > .3) == 0); big = np.argmax(np.bincount(L.ravel(), minlength=n + 1)[1:]) + 1
    for i, s in enumerate(N.find_objects(L), 1):
        w, h, cy = s[1].stop - s[1].start, s[0].stop - s[0].start, (s[0].stop + s[0].start) / 2
        if i == big: c = light('#5BC0EB', .5)
        elif w > 900: c = light('#FFD84D', .45) if sea else light('#7BCB6A', .8)
        elif name in ('fingerheart', 'thumbsup') or (cy > 400 and not sea): c = light('#FF94B8', 1)
        elif sea or w > h * 1.35: c = np.array([255., 255, 255])
        else: c = light('#FFD84D', 1)
        img[N.binary_dilation(L == i, iterations=3)] = c
    b = back[..., None]; out = Image.fromarray((img * (1 - b) + np.array(C) * b).astype('uint8')).convert('RGBA')
    for f, x0, y0, x1, y1 in art:
        im = Image.open(os.path.join(R, f)).convert('RGBA'); im = im.crop(im.getbbox()).resize((round(x1 - x0), round(y1 - y0)), Image.LANCZOS); out.alpha_composite(im, (round(x0), round(y0)))
    os.makedirs(os.path.join(R, 'coloring', 'refs'), exist_ok=True); out.convert('RGB').resize((480, 480), Image.LANCZOS).save(os.path.join(R, 'coloring', 'refs', name + '.webp'), quality=82, method=6)
# ---- 물감 16색: 모든 그림이 같은 색·같은 자리. 원본에만 있는 색은 팔레트에 늘리지 않고, 화면에서 원본을 짚어 그 색 그대로 고른다
# 12-27: 원본에서 뽑은 색으로 팔레트를 채우면 탁한 남색이 파랑 자리에 와서 "이 파란색이 아니래". 반대로 원본(refs)을 물감에 맞춰 다시 칠하는 것도 안 된다(사용자가 되돌리라고 함)
PAINT = ['#EF4338', '#FF8F2B', '#FFD23C', '#B9D84C', '#3DB54A', '#92CFFA', '#2E6BE0', '#4A78A6',
         '#8B52D6', '#CDB2EC', '#FF86B6', '#9B5E33', '#A79C50', '#2E2E32', '#A0AAB5', '#FFFFFF']
def wide(b):   # 땅 줄만 (발끝 조각은 뺀다)
    L, n = N.label(b > .1, np.ones((3, 3))); return np.where(np.isin(L, [i for i, s in enumerate(N.find_objects(L), 1) if s[1].stop - s[1].start > 900]), b, 0)
# ---- 티노·코코 그림을 흰색으로 칠해 선만 남기기 (12-26 사용자 생각). 코코는 몸이 검어서 몸 덩어리는 테두리만 남긴다. art/library 원본은 읽기만 한다
def parts(m): return N.label(m,np.ones((3,3)))
def drop(m,k): L,n=parts(m); c=N.sum(m,L,range(1,n+1)); return np.isin(L,1+np.flatnonzero(np.asarray(c)>k))
def whiten(name, H):
    im=Image.open(os.path.join(R, 'art', 'library', name + '_v2.webp')).convert('RGBA'); im=im.crop(im.getbbox()); k=H/im.height; u=H/900; im=im.resize((round(im.width*k),H),Image.LANCZOS); a=np.pad(np.asarray(im).astype(float),((14,14),(14,14),(0,0)))
    al=a[...,3:]/255; rgb=a[...,:3]*al+255*(1-al); rgb=np.stack([N.gaussian_filter(rgb[...,i],1.1*u) for i in range(3)],-1); g=rgb@[.3,.59,.11]; blue=rgb[...,2]-rgb[...,0]
    r=lambda v:max(1,round(v*u)); out=a[...,3]<120; dark=(g<92)&(blue<np.where(g>58,30,60))
    thick=N.binary_opening(dark,iterations=r(8)); L,n=parts(thick); near=N.binary_dilation(out,iterations=r(12)); big=np.zeros_like(dark)
    for i,s in enumerate(N.find_objects(L),1):
        c=L[s]==i; big[s]|=c&(c.sum()>9000*u*u or (near[s]&c).any())
    body=N.binary_dilation(big,iterations=r(10))&dark; body=N.binary_closing(body,iterations=r(9))&~out&(g<125)&(blue<45); L,n=parts(~body); c=np.bincount(L.ravel()); hole=(c<2200*u*u)[L]&~body; body|=hole      # 머리의 작은 흰 점은 메운다
    thin=dark&~body; edge=body&~N.binary_erosion(body,iterations=r(6)); w=body.astype(float)
    loc=N.gaussian_filter(np.where(body,g,0),12*u)/np.maximum(N.gaussian_filter(w,12*u),.05); inner=N.binary_erosion(body,iterations=r(26))&(g<loc-8); inner=drop(inner&~N.binary_dilation(hole,iterations=r(8)),330*u*u); inner=N.binary_closing(inner,iterations=r(3))
    soft=(~dark)&(g<N.gaussian_filter(g,20*u)-np.where(blue>30,42,30))&(g<150)&~N.binary_dilation(body,iterations=r(3)); m=drop(thin|edge|soft,190*u*u)|inner
    L, n = parts(m)   # 검은 몸 한가운데 외따로 남은 작은 자국(흰 점 자리)은 지운다
    deep = N.binary_erosion(body, iterations=r(9))
    for i, q in enumerate(N.find_objects(L), 1):
        if max(q[0].stop - q[0].start, q[1].stop - q[1].start) < 80 * u and deep[q][L[q] == i].mean() > .5: m[q] &= L[q] != i
    if 'coco' in name:   # 티셔츠 물결: 파란 바탕 속 작은 흰 무늬의 테두리
        wh=(g>205)&(blue<34)&~out; L,n=parts(wh); shirt=N.binary_dilation((blue>45)&(g>120),iterations=r(3))
        for i,s in enumerate(N.find_objects(L),1):
            q=L==i; ar=q.sum()
            if 350*u*u<ar<9000*u*u:
                ring=N.binary_dilation(q,iterations=r(6))&~q
                if shirt[ring].mean()>.8: m|=N.binary_dilation(q,iterations=r(4))&~N.binary_erosion(q,iterations=1)
    return m
# 이름: (배경, 그림 높이). 둘이 같은 자세로 나란히
DUO = {'dance': ('star', 660), 'sit': ('bubble', 600), 'fingerheart': ('heart', 640), 'run': ('sun', 600), 'clap': ('star', 640), 'proud': ('sun', 640), 'thumbsup': ('heart', 640), 'present': ('bubble', 640)}
def back_of(kind):
    if kind == 'sun': return part('hello', 0, 240)
    if kind == 'star': a = part('yay', 0, 220); L, n = N.label(a > .2, np.ones((3, 3))); return np.where(np.isin(L, [i for i, q in enumerate(N.find_objects(L), 1) if q[0].stop < 205]), a, 0)
    if kind == 'bubble': return bubbles()
    a = part('tino', 0, 1000); L, n = N.label(a > .1, np.ones((3, 3))); q = next(q for q in N.find_objects(L) if 60 < q[1].stop - q[1].start < 130 and 440 < q[0].start < 620 and q[1].start > 740); h = Image.fromarray((a[q] * 255).astype('uint8')); o = Image.new('L', (1000, 1000))
    for x, y, w in ((90, 60, 84), (300, 120, 62), (460, 36, 96), (668, 122, 62), (824, 58, 84)): o.paste(h.resize((w, w), Image.LANCZOS), (x, y))
    return np.asarray(o) / 255.
def duo(pose, kind, H):
    fig = np.zeros((1000, 1000)); art = []; hole = np.zeros((1000, 1000), bool); ms = [whiten('%s_%s' % (n, pose), H) for n in ('tino', 'coco')]; k = min(1, 960 / sum(m.shape[1] for m in ms))
    if k < 1: ms = [whiten('%s_%s' % (n, pose), int(H * k)) for n in ('tino', 'coco')]
    gap = (1000 - sum(m.shape[1] for m in ms)) / 3; x = gap
    for n, m in zip(('tino', 'coco'), ms):
        h, w = m.shape; xi, y = round(x), 936 - h; f = np.clip(N.gaussian_filter(N.binary_dilation(m).astype(float), .8) * 1.25, 0, 1); fig[y:y + h, xi:xi + w] = np.maximum(fig[y:y + h, xi:xi + w], f)
        art.append(('art/library/%s_%s_v2.webp' % (n, pose), xi + 14, y + 14, xi + w - 14, y + h - 14)); x += w + gap
    hole = N.binary_dilation(N.binary_fill_holes(fig > .4), iterations=14); b = np.maximum(back_of(kind), wide(part('yay', 928, 965))); L, n = N.label(b > .2, np.ones((3, 3)))
    for i, q in enumerate(N.find_objects(L), 1):
        if q[1].stop - q[1].start < 900 and (hole & (L == i)).any(): b = np.where(L == i, 0, b)
    gr = wide(part('yay', 928, 965)); b = np.where(hole, 0, b); shown = np.maximum(b, np.where(N.binary_fill_holes(fig > .4), 0, gr)); b = np.maximum(b, gr); im = np.zeros((1000, 1000, 4), 'uint8'); im[..., :3] = C; im[..., 3] = (np.maximum(fig, shown) * 255).astype('uint8')
    Image.fromarray(im).quantize(32, method=Image.Quantize.FASTOCTREE).save(os.path.join(R, 'coloring', 'pages', pose + '.png'), optimize=True); ref(pose, b, art, kind == 'bubble')
if __name__ == '__main__':
    for n, (kind, H) in DUO.items(): duo(n, kind, H)
    for n, who in FIRST.items():
        a = np.maximum(part(n, 0, 960 if n in ('hello', 'yay') else 0), 0); fig = np.zeros((1000, 1000), bool)
        for _, x0, y0, x1, y1 in who: fig[y0:y1, x0:x1] = True
        if n in ('hello', 'yay'): L, k = N.label(a > .2, np.ones((3, 3))); a = np.where(np.isin(L, [i for i, s in enumerate(N.find_objects(L), 1) if not fig[(s[0].start + s[0].stop) // 2, (s[1].start + s[1].stop) // 2] or s[1].stop - s[1].start > 900]), a, 0)
        else:   # 큰 그림과 땅이 이어져 있어 배경만 따로: 위쪽 소품 + hello 의 땅
            a = part(n, 0, 1000).copy(); L, k = N.label(a > .2, np.ones((3, 3))); a = np.where(np.isin(L, [i for i, s in enumerate(N.find_objects(L), 1) if s[1].stop - s[1].start < 900 and not fig[(s[0].start + s[0].stop) // 2, (s[1].start + s[1].stop) // 2]]), a, 0); a = np.maximum(a, np.roll(wide(part('yay', 928, 965)), -38, 0))
        ref(n, a, [('art/library/%s_v2.webp' % f, *p) for f, *p in who], n == 'coco')
    for names, back in ((LAND, part('hello', 0, 240)), (SEA, bubbles())):
        for n, size in names.items():
            m = line(n, size); h, w = m.shape; x = (1000 - w) // 2; y = (930 if names is LAND and n != 'ptera' else 575 + h // 2) - h
            if y + h > 950: y = 950 - h
            fig = np.zeros((1000, 1000)); fig[y:y + h, x:x + w] = m; hole = N.binary_dilation(N.binary_fill_holes(fig > .4), iterations=16)   # 친구 뒤의 해·구름·땅은 가린다
            b = np.maximum(back, wide(part('yay', 928, 965)) if names is LAND else part('yay', 928, 965)) if names is LAND or n != 'jelly' else back
            L, k = N.label(b > .2, np.ones((3, 3)))
            for i, s in enumerate(N.find_objects(L), 1):
                if s[1].stop - s[1].start < 900 and (hole & (L == i)).any(): b = np.where(L == i, 0, b)
            a = np.maximum(fig, np.where(hole, 0, b)); im = np.zeros((1000, 1000, 4), 'uint8'); im[..., :3] = C; im[..., 3] = (a * 255).astype('uint8')
            Image.fromarray(im).quantize(32, method=Image.Quantize.FASTOCTREE).save(os.path.join(R, 'coloring', 'pages', n + '.png'), optimize=True)
            ref(n, np.where(hole, 0, b), [('voyage/img/%s.webp' % n, x + 14, y + 14, x + w - 14, y + h - 14)], names is SEA)
    import re
    line16 = '[' + ', '.join("'%s'" % h for h in PAINT) + ']'
    for f in ('coloring/index.html', 'draw/draw.js'):   # 두 놀이가 같은 물감을 쓴다
        t = open(os.path.join(R, f), encoding='utf-8').read(); t, k = re.subn(r'/\*PAINT\*/.*?/\*END\*/', '/*PAINT*/' + line16 + '/*END*/', t, flags=re.S); assert k == 1, f; open(os.path.join(R, f), 'w', encoding='utf-8').write(t)
