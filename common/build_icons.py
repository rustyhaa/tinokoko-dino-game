#!/usr/bin/env python3
"""앱 아이콘: 진짜 티노·코코 그림(art/library 사본)으로. 실행: python3 common/build_icons.py
  shared/icons/app-512.png·app-192.png·app-180.png(아이폰), app-mask-512.png(안드로이드가 동그랗게 잘라도 얼굴이 남게 가운데로 모은 것), coloring/icon.png
이름을 icon-* 에서 app-* 로 바꾼 까닭: 주소가 같으면 이미 설치된 기기가 새 아이콘을 잘 안 받는다."""
import os, math
from PIL import Image, ImageDraw, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); P = lambda *a: os.path.join(R, *a); N = 1024
def head(n, cut):
    a = Image.open(P('art', 'library', n + '_v2.webp')).convert('RGBA'); a = a.crop(a.getbbox()); return a.crop((0, 0, a.width, round(a.height * cut)))
def base(rays, top, bot):
    b = Image.new('RGBA', (N * 2, N * 2)); d = ImageDraw.Draw(b); c = (N, N * 1.35)
    for y in range(N * 2): t = y / N / 2; d.line([(0, y), (N * 2, y)], fill=tuple(round(top[i] + (bot[i] - top[i]) * t) for i in range(3)) + (255,))
    o = Image.new('RGBA', b.size); e = ImageDraw.Draw(o)
    for k in range(18): a, w = k * math.tau / 18, math.tau / 72; e.polygon([c, (c[0] + 4000 * math.cos(a - w), c[1] + 4000 * math.sin(a - w)), (c[0] + 4000 * math.cos(a + w), c[1] + 4000 * math.sin(a + w))], fill=(255, 255, 255, rays))
    b.alpha_composite(o); return b.resize((N, N), Image.LANCZOS)
def place(im, a, x, yb, w, rot=0):
    a = a.resize((round(w), round(a.height * w / a.width)), Image.LANCZOS).rotate(rot, Image.BICUBIC, expand=True); al = a.getchannel('A'); p = 26
    big = Image.new('L', (a.width + p * 2, a.height + p * 2)); big.paste(al, (p, p)); edge = big.filter(ImageFilter.MaxFilter(23)).filter(ImageFilter.GaussianBlur(2)); pos = (round(x - big.width / 2), round(yb - big.height + p))   # 흰 테두리: 작은 크기에서도 또렷하게
    L = Image.new('RGBA', im.size); L.paste((40, 60, 90, 80), (pos[0], pos[1] + 14), edge); im.alpha_composite(L.filter(ImageFilter.GaussianBlur(14)))
    L = Image.new('RGBA', im.size); L.paste((255, 255, 255, 255), pos, edge); im.alpha_composite(L); L = Image.new('RGBA', im.size); L.paste(a, (pos[0] + p, pos[1] + p), al); im.alpha_composite(L)
def bow(im, k):   # 두 얼굴 뒤 무지개
    S = 2; L = Image.new('RGBA', (N * S, N * S)); d = ImageDraw.Draw(L); cx, cy = N / 2 * S, N * S * (.5 + .13 * k)
    for i, c in enumerate(('#FFFFFF', '#F2665A', '#FF9F43', '#FFD84D', '#7BCB6A', '#4AA8E8', '#A274DC')):
        r = (572 - i * 46 + (24 if i == 0 else 46)) * k * S; d.pieslice([cx - r, cy - r, cx + r, cy + r], 180, 360, fill=c)
    im.alpha_composite(L.resize((N, N), Image.LANCZOS))
def duo(im, k):   # k: 크기 (1 = 꽉 차게)
    m = N / 2; w = 610 * k; top = N / 2 - 300 * k; bow(im, k)
    for n, dx, q, r, dy in (('coco_stand', 222, .985, -5, 16), ('tino_stand', -222, 1.05, 5, 0)):
        a = head(n, .985); h = a.height * w * q / a.width; place(im, a, m + dx * k, top + dy * k + h, w * q, r)
def app(k): im = base(80, (72, 180, 240), (170, 228, 255)); duo(im, k); return im.convert('RGB')
def paint(k): im = base(120, (255, 190, 90), (255, 228, 150)); duo(im, k); return im.convert('RGB')
if __name__ == '__main__':
    a = app(1); save = lambda im, n, *f: im.resize((n, n), Image.LANCZOS).save(P(*f), optimize=True)
    for n in (180, 192, 512): save(a, n, 'shared', 'icons', 'app-%d.png' % n)
    save(app(.72), 512, 'shared', 'icons', 'app-mask-512.png'); save(paint(1), 180, 'coloring', 'icon.png')
