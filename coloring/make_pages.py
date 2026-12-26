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
        elif cy > 400 and not sea: c = light('#FF94B8', 1)
        elif sea or w > h * 1.35: c = np.array([255., 255, 255])
        else: c = light('#FFD84D', 1)
        img[N.binary_dilation(L == i, iterations=3)] = c
    PAL[name] = palette([f for f, *_ in art], ['#%02X%02X%02X' % tuple(int(round(v)) for v in c) for c in ([light('#5BC0EB', .5)] + ([light('#FFD84D', .45)] if sea and name != 'jelly' else []) + ([light('#7BCB6A', .8)] if not sea else []) + ([rgb('#FFD84D')] if not sea else []) + ([rgb('#FF94B8')] if name == 'tino' else []))])[0]
    b = back[..., None]; out = Image.fromarray((img * (1 - b) + np.array(C) * b).astype('uint8')).convert('RGBA')
    for f, x0, y0, x1, y1 in art:
        im = Image.open(os.path.join(R, f)).convert('RGBA'); im = im.crop(im.getbbox()).resize((round(x1 - x0), round(y1 - y0)), Image.LANCZOS); out.alpha_composite(im, (round(x0), round(y0)))
    os.makedirs(os.path.join(R, 'coloring', 'refs'), exist_ok=True); out.convert('RGB').resize((480, 480), Image.LANCZOS).save(os.path.join(R, 'coloring', 'refs', name + '.webp'), quality=82, method=6)
# ---- 팔레트: 그림마다 원본에 실제로 있는 색을 뽑아 넣고, 남는 자리는 기본 색으로 채운다 (모두 16색)
BASIC = ['#F2665A', '#FF9F43', '#FFD84D', '#7BCB6A', '#5BC0EB', '#3A78D6', '#A274DC', '#FF94B8', '#A57A52', '#3D3A3A', '#A9B4BE', '#FFFFFF']
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def lab(c):
    c = np.asarray(c, float) / 255; c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92); x = c @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / [.9505, 1, 1.089]
    f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116); return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def palette(arts, bg):
    from scipy.cluster.vq import kmeans2
    got = [rgb(h) for h in bg] + [rgb('#3D3A3A'), rgb('#FFFFFF')]; cand = []
    for f in arts:
        im = Image.open(os.path.join(R, f)).convert('RGBA'); im.thumbnail((300, 300)); a = np.asarray(im).astype(float); rgbs = np.stack([N.median_filter(a[..., i], 3) for i in range(3)], -1)
        p = rgbs[N.binary_erosion(a[..., 3] > 250, iterations=2)]; p = p[p @ [.3, .59, .11] > 72]; q = lab(p); c, l = kmeans2(q, 14, minit='++', seed=3)
        for i in range(14):
            m = l == i
            if m.mean() <= .008: continue
            col = np.median(p[m], 0); L, x, y = lab(col)
            if np.hypot(x, y) < 16 and L < 66 and m.mean() < .1: continue   # 외곽선이 섞인 탁한 색은 뺀다
            cand.append((m.mean(), col))
    for w, c in sorted(cand, key=lambda t: -t[0]):   # 많이 쓰인 색부터. 이미 넣은 색과 눈에 띄게 다를 때만
        d = np.linalg.norm(lab(c) - lab(np.array(got)), axis=1).min()
        if d > (11 if w > .05 else 17) and len(got) < 14: got.append(c)
    n0 = len(got); rest = [rgb(h) for h in BASIC]
    if np.linalg.norm(lab(rest[0]) - lab(np.array(got)), axis=1).min() > 18: got.append(rest.pop(0))   # 빨강은 어느 그림에서나
    while len(got) < 16: d = [np.linalg.norm(lab(r) - lab(np.array(got)), axis=1).min() for r in rest]; got.append(rest.pop(int(np.argmax(d))))
    def key(c):   # 놓는 차례: 빨강 → 보라·분홍, 그다음 갈색·검정·회색·흰색
        L, a, b = lab(c); ch = np.hypot(a, b)
        return (1, L) if ch < 14 else (0, (np.degrees(np.arctan2(b, a)) - 15) % 360)
    return ['#%02X%02X%02X' % tuple(int(round(v)) for v in c) for c in sorted(got, key=key)], n0
PAL = {}
def wide(b):   # 땅 줄만 (발끝 조각은 뺀다)
    L, n = N.label(b > .1, np.ones((3, 3))); return np.where(np.isin(L, [i for i, s in enumerate(N.find_objects(L), 1) if s[1].stop - s[1].start > 900]), b, 0)
if __name__ == '__main__':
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
    import json, re
    h = os.path.join(R, 'coloring', 'index.html'); t = open(h, encoding='utf-8').read()
    t, k = re.subn(r'/\*PAL\*/.*?/\*END\*/', lambda m: '/*PAL*/' + json.dumps(PAL).replace('], ', '],\n    ') + '/*END*/', t, flags=re.S); assert k == 1; open(h, 'w', encoding='utf-8').write(t)
