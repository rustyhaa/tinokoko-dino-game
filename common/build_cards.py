#!/usr/bin/env python3
"""놀이터 첫 화면 카드 그림: 손그림 배경·물건을 모아 shared/cards/<id>_bg.webp(배경) + <id>.webp(튀어나오는 그림, 투명).
작게 구워 두어 첫 화면이 가볍다. 카드 그림을 바꿀 때만 다시 실행: python3 common/build_cards.py [id ...]
그 뒤 python3 common/build_games.py (오프라인 저장 목록)."""
import io, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fontTools.ttLib import TTFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W, H = 420, 330
P = lambda *a: os.path.join(ROOT, *a)
_f = TTFont(P('shared', 'fonts', 'Pretendard-ExtraBold.woff2')); _f.flavor = None; _b = io.BytesIO(); _f.save(_b)
font = lambda n: ImageFont.truetype(io.BytesIO(_b.getvalue()), n)
INK = (74, 50, 38, 255)


def art(name):
    for p in (P('shared', 'pics', name + '.webp'), P('shared', 'assets', name + '_v2.webp')):
        if os.path.exists(p):
            im = Image.open(p).convert('RGBA'); return im.crop(im.getbbox())
    raise SystemExit('그림 없음: ' + name)


def letter(ch, n, col, a=0, shape='bubble'):
    S = 3; w = n * S; im = Image.new('RGBA', (w, w)); d = ImageDraw.Draw(im); m = w * .04
    if shape == 'bubble':
        d.ellipse([m, m, w - m, w - m], fill=col + (235,), outline=(255, 255, 255, 255), width=int(w * .035))
        d.ellipse([w * .2, w * .14, w * .46, w * .32], fill=(255, 255, 255, 170))
    else:
        d.rounded_rectangle([m, m, w - m, w - m], w * .2, fill=(255, 238, 205, 255), outline=INK, width=int(w * .035))
    f = font(int(w * (.52 if shape == 'bubble' else .82))); c = (255, 255, 255, 255) if shape == 'bubble' else col + (255,)
    d.text((w / 2, w * .5), ch, font=f, anchor='mm', fill=c, stroke_width=int(w * .03) if shape == 'bubble' else 0, stroke_fill=INK)
    return im.resize((n, n), Image.LANCZOS).rotate(a, Image.BICUBIC, expand=True)


# id: (배경, 배경에서 보일 세로 위치 0~1, [(그림, 가운데 x, 밑 y, 키, 좌우 뒤집기)])  좌표는 420×330
R, O, Y, G, B, V = (255, 90, 95), (255, 159, 67), (246, 196, 40), (76, 200, 100), (58, 157, 255), (166, 92, 235)
C = {
    'peekaboo': ('bg_pk_beach', .5, [('토끼', 150, 215, 170, 0), ('게', 330, 245, 110, 0), ('o_shell', 175, 292, 165, 0)]),
    'shapes': ('bg_shapes', .7, [(letter('ㄱ', 135, R, 12, 'tile'), 118, 215, 0, 0), (letter('ㅇ', 125, G, -10, 'tile'), 318, 205, 0, 0), (letter('ㄴ', 150, B, -4, 'tile'), 222, 290, 0, 0)]),
    'stars': ('bg_stars', .6, [('범고래', 215, 245, 185, 0), ('o_star', 80, 140, 90, 0), ('o_star', 350, 110, 66, 0), ('o_star', 345, 285, 76, 0)]),
    'steps': ('bg_steps', .6, [('벨루가', 318, 180, 120, 1), ('o_foot', 330, 285, 88, 0), ('tino_walkright', 140, 292, 235, 0)]),
    'run': ('bg_pk_beach', .75, [('o_balloon_r', 335, 190, 165, 0), ('coco_walkright', 160, 292, 230, 0), ('o_mushroom', 335, 292, 95, 0)]),
    'book': ('bg_pk_forest', .6, [('브라키오사우루스', 105, 280, 235, 0), ('티라노사우루스', 255, 294, 235, 0)]),
    'meet': ('bg_pk_forest', .5, [('파라사우롤로푸스', 235, 240, 200, 0), ('o_tent', 170, 292, 170, 0)]),
    'band': ('bg_band', .6, [('o_drum', 110, 250, 150, 0), ('o_horn', 325, 200, 115, 0), ('o_xylo', 230, 294, 130, 0)]),
    'draw': (((255, 246, 226), (255, 214, 170)), 0, []),
    'coloring': (((214, 240, 255), (170, 214, 255)), 0, []),
    'bath': ('bg_bath', .8, [('tino_cheer^', 145, 225, 150, 0), ('coco_cheer^', 280, 225, 150, 0), ('o_tub', 212, 298, 135, 0), ('o_duck', 352, 298, 78, 0)]),
    'boat': ('bg_sea', .35, []),
    'garden': ('bg_garden', .75, [('o_dinoegg', 110, 285, 150, 0), ('딸기', 225, 210, 110, 0), ('당근', 300, 215, 130, 0), ('o_basket', 262, 294, 165, 0)]),
    'blow': ('bg_sky', .7, [('coco_present', 130, 294, 215, 0), (letter('하', 120, B), 300, 170, 0, 0), (letter('늘', 92, V), 345, 262, 0, 0)]),
    'rainbow': ('bg_sea', .8, [(letter('가', 128, R), 105, 170, 0, 0), (letter('나', 112, Y), 350, 270, 0, 0), (letter('다', 96, G), 95, 285, 0, 0), ('돌고래', 235, 285, 215, 0)]),
    'voyage': (((38, 72, 142), (150, 205, 232)), 0, []),   # 대항해: 배경 지구본·거북배는 make 안에서 voyage/img 그림으로
    'runner': ('bg_pk_beach', .6, [('o_rock', 320, 292, 95, 0), ('tino_jump', 165, 270, 225, 0)]),
}


def globe(b):   # 대항해 카드 배경: 별밤에 뜬 지구 (voyage/img/world.webp 를 둥글게)
    import numpy as np
    m = np.asarray(Image.open(P('voyage', 'img', 'world.webp')).convert('RGB')).astype(float); S = 2; R, cx, cy, lon0, lat0 = 232 * S, 210 * S, 318 * S, 3.0, .3
    y, x = np.mgrid[0:H * S, 0:W * S].astype(float); u, v = (x - cx) / R, (cy - y) / R; r2 = u * u + v * v; z = np.sqrt(np.clip(1 - r2, 0, 1))
    lat = np.arcsin(np.clip(v * np.cos(lat0) + z * np.sin(lat0), -1, 1)); lon = lon0 + np.arctan2(u, z * np.cos(lat0) - v * np.sin(lat0))
    c = m[np.clip(((.5 - lat / np.pi) * m.shape[0]).astype(int), 0, m.shape[0] - 1), ((lon / (2 * np.pi) + .5) % 1 * m.shape[1]).astype(int)] * (.72 + .34 * z)[..., None]
    o = np.asarray(b.resize((W * S, H * S))).astype(float); d = np.sqrt(r2); g = np.clip(1 - (d - 1) / .26, 0, 1)[..., None] ** 2 * .75; o = o * (1 - g) + np.array([190, 232, 255.]) * g
    a = np.clip((1 - d) * R / 2, 0, 1)[..., None]; im = Image.fromarray(np.clip(o * (1 - a) + c * a, 0, 255).astype('uint8')); dr = ImageDraw.Draw(im)
    for sx, sy, s in ((40, 44, 3), (92, 98, 2), (24, 150, 2), (150, 26, 2), (392, 60, 3), (352, 22, 2), (398, 150, 2), (300, 44, 2), (66, 18, 2)): dr.ellipse([(sx - s) * S, (sy - s) * S, (sx + s) * S, (sy + s) * S], fill=(255, 250, 225))
    return im.resize((W, H), Image.LANCZOS)


def put(im, what, x, yb, h, flip):
    a = art(what.rstrip('^')) if isinstance(what, str) else what
    if isinstance(what, str) and what[-1] == '^': a = a.crop((0, 0, a.width, round(a.height * .7)))   # ^ = 윗몸만 (통에 들어간 모습)
    if h: a = a.resize((max(1, round(a.width * h / a.height)), h), Image.LANCZOS)
    if flip: a = a.transpose(Image.FLIP_LEFT_RIGHT)
    pos = (round(x - a.width / 2), round(yb - a.height))
    sh = Image.new('RGBA', im.size); sh.paste((60, 36, 20, 90), (pos[0] + 3, pos[1] + 6), a.getchannel('A').point(lambda v: v * 90 // 255)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
    t = Image.new('RGBA', im.size); t.paste(a, pos); im.alpha_composite(t)


def crayon(c):
    S = 4; w, h = 34 * S, 132 * S; a = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(a); k = (74, 48, 32, 255); dk = tuple(int(v * .78) for v in c)
    d.polygon([(w * .5, 6), (w - 14, 34 * S), (14, 34 * S)], fill=c + (255,), outline=k, width=3 * S); d.rounded_rectangle([6, 32 * S, w - 6, h - 6], 5 * S, fill=c + (255,), outline=k, width=3 * S)
    for y in (46, 108): d.rectangle([6 + 3 * S, y * S, w - 6 - 3 * S, (y + 7) * S], fill=dk + (255,))
    return a.resize((34, 132), Image.LANCZOS)


def make(id):
    bg, ay, items = C[id]
    if isinstance(bg, str):
        b = Image.open(P('shared', 'pics', bg + '.webp')).convert('RGB'); k = max(W / b.width, H / b.height) * 1.02
        b = b.resize((round(b.width * k), round(b.height * k)), Image.LANCZOS); x, y = (b.width - W) // 2, round((b.height - H) * ay); b = b.crop((x, y, x + W, y + H))
    else:
        b = Image.new('RGB', (W, H)); d = ImageDraw.Draw(b)
        for y in range(H): d.line([(0, y), (W, y)], fill=tuple(round(bg[0][i] + (bg[1][i] - bg[0][i]) * y / H) for i in range(3)))
    if id == 'voyage': b = globe(b)
    os.makedirs(P('shared', 'cards'), exist_ok=True); b.save(P('shared', 'cards', id + '_bg.webp'), 'WEBP', quality=80, method=4)
    im = Image.new('RGBA', (W, H))
    if id == 'coloring':   # 반은 칠하고 반은 아직 선만 있는 그림 + 크레용
        q = 262; a = Image.open(P('coloring', 'refs', 'hello.webp')).convert('RGBA').resize((q, q), Image.LANCZOS); l = Image.new('RGBA', (q, q), (255, 255, 255, 255)); l.alpha_composite(Image.open(P('coloring', 'pages', 'hello.png')).convert('RGBA').resize((q, q), Image.LANCZOS))
        m = Image.new('L', (q * 2, q * 2)); ImageDraw.Draw(m).polygon([(0, 0), (q * 1.08, 0), (q * 1.0, q), (q * 1.08, q * 2), (0, q * 2)], fill=255); l.paste(a, (0, 0), m.resize((q, q), Image.LANCZOS)); r = Image.new('L', (q, q)); ImageDraw.Draw(r).rounded_rectangle([0, 0, q - 1, q - 1], 24, fill=255)
        f = Image.new('RGBA', (q + 20, q + 20)); ImageDraw.Draw(f).rounded_rectangle([0, 0, q + 19, q + 19], 32, fill=(255, 255, 255, 255)); f.paste(l, (10, 10), r); put(im, f.rotate(4, Image.BICUBIC, expand=True), 196, 314, 0, 0)
        put(im, crayon((242, 102, 90)).rotate(-28, Image.BICUBIC, expand=True), 356, 268, 0, 0); put(im, crayon((58, 120, 214)).rotate(-8, Image.BICUBIC, expand=True), 392, 286, 0, 0)
    if id == 'draw':   # 티노와 코코가 그린 무지개와 별
        d = Image.new('RGBA', (W * 2, H * 2)); g = ImageDraw.Draw(d)
        for k, c in enumerate(('#F2665A', '#FF9F43', '#FFD84D', '#7BCB6A', '#5BC0EB', '#A274DC')): e = 330 - k * 30; g.arc([W - e, 330 - e, W + e, 330 + e], 180, 360, fill=c, width=32)
        im.alpha_composite(d.resize((W, H), Image.LANCZOS)); put(im, 'o_star', 48, 86, 60, 0); put(im, 'o_star', W - 46, 100, 52, 0); put(im, 'o_heart', W / 2, 176, 50, 0)
        for n, x in (('tino', .27), ('coco', .73)): a = Image.open(P('art', 'library', n + '_cheer_v2.webp')).convert('RGBA'); put(im, a.crop(a.getbbox()), W * x, 300, 196, 0)
        put(im, crayon((242, 102, 90)).rotate(24, Image.BICUBIC, expand=True), W / 2, 300, 0, 0)
    if id == 'boat':
        put(im, 'o_boat_sail', 215, 215, 195, 0); put(im, '고래', 330, 190, 100, 0); put(im, '사자', 105, 215, 95, 0); put(im, 'o_boat_hull', 212, 294, 118, 0)
    if id == 'voyage':   # 거북배에 탄 티노와 코코 + 뛰어오르는 혹등고래
        v = lambda n: Image.open(P('voyage', 'img', n + '.webp')).convert('RGBA')
        put(im, v('humpback'), 338, 150, 118, 0); put(im, v('sail'), 188, 178, 150, 0); put(im, v('tino_cheer'), 122, 214, 142, 0); put(im, v('coco_cheer'), 258, 214, 142, 0); put(im, v('ship'), 200, 296, 176, 0)
    for it in items: put(im, *it)
    im.save(P('shared', 'cards', id + '.webp'), 'WEBP', quality=84, method=4)


if __name__ == '__main__':
    for i in sys.argv[1:] or C: make(i)
    n = os.listdir(P('shared', 'cards')); print(len(n), '장', sum(os.path.getsize(P('shared', 'cards', f)) for f in n) // 1024, 'KB')
