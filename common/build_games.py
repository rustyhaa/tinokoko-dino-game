#!/usr/bin/env python3
"""티노코코 놀이터 조립기 (저장소 루트에서 실행: python3 common/build_games.py)

구조
  shared/tk.js, shared/frame.js   공통 엔진 / 공통 틀(집 버튼·별 시범·잘 시간·인사·모바일 보정)  ← 직접 작성
  shared/assets/*.png             저장소 assets/ 의 *_v2 스프라이트 5장을 원본 그대로 복사         ← 이 스크립트
  shared/assets/<승인 포즈>.webp  art/library 원본(1024)에서 LIB_POSES 만 높이 512 로 줄여 넣음   ← 이 스크립트
  shared/icons/icon-*.png         놀이터 앱 아이콘 (코드로 그림)                                    ← 이 스크립트
  <게임>/game.js                  게임 규칙                                                           ← 직접 작성
  <게임>/index.html               공통 틀 HTML (tk.js + frame.js + game.js)                           ← 이 스크립트
  <게임>/icons/icon-192.png       놀이터 카드용 그림                                                  ← 이 스크립트
  rainbow-bubbles/, peekaboo/     엔진 이전에 만든 단독 게임 (index.html 직접 작성, frame.js 연결)
  <게임>/sw.js                    예전 게임별 오프라인 저장을 지우는 정리용                          ← 이 스크립트
  games/index.html                놀이터(게임 고르기·부모 도움말·잘 시간)                             ← 직접 작성
  games/manifest.webmanifest      놀이터 앱 정보 (앱은 이것 하나)                                    ← 이 스크립트
  sw.js (사이트 맨 위)            놀이터 전체 오프라인 저장                                           ← 이 스크립트
"""
import hashlib, json, math, os, re, shutil
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITES = []   # 예전: 저장소 assets/ 의 *_v2 PNG 5장 복사 → 2026-12 라이브러리 승인 포즈(LIB_POSES)로 교체. assets/ PNG 는 러너가 직접 씀
# 디자인 에셋 라이브러리(art/library, 승인 포즈 원본 높이 1024)에서 게임에 쓰는 것만 높이 512 WebP 로 줄여 shared/assets/ 에.
# 원본은 사이트·오프라인 목록에 넣지 않는다. 쌍둥이는 같은 포즈를 같은 높이로 쓰므로 키가 맞는다.
LIB_POSES = ['wave', 'waveboth',   # 나갈 때 인사 (frame.js)
             'sit', 'sitcross',    # 잘 시간 (frame.js)
             'stand', 'present',   # 놀이터 머리 그림 (games/index.html, wave 와 함께)
             'run', 'jump', 'jumpwave',   # 게임 속 기본 자세 (tk.js idle·jump·happy)
             'clap', 'cheer', 'dance',    # 축하 (tk.js partyPose, 배 도착 파티)
             'point', 'surprise', 'thumbsup', 'curious',   # 시범·놀람·칭찬·호기심 (tk.js)
             'peek',               # 글자 까꿍 (peekaboo)
             'walkright', 'oops']  # 예전 동시점프 러너(맨 위 index.html): 걷기 발, 부딪힘 (놀람은 surprise)
# tino_laugh 는 라이브러리 원본의 머리가 비어 있는 결함 파일이라 쓰지 않는다
LIB_SPRITES = ['%s_%s_v2' % (k, p) for p in LIB_POSES for k in ('tino', 'coco')]
LIB_H = 512
GAMES = {   # 엔진(tk.js)으로 만든 게임
    'bath':   ('티노코코 글자 목욕',   '#d8f1ff'),
    'boat':   ('티노코코 첫소리 배',   '#9fdcff'),
    'shapes': ('티노코코 자음 짝꿍',   '#fff3d6'),
    'stars':  ('티노코코 글자 별자리', '#1c2656'),
    'garden': ('티노코코 글자 정원',   '#bfe9ff'),
    'band':   ('티노코코 가나다 실로폰', '#5a2a6e'),
    'blow':   ('티노코코 내 이름 방울', '#a8e0ff'),
    'steps':  ('티노코코 공룡 발자국 길', '#f6dfa4'),
    'run':    ('티노코코 글자 달리기', '#bfe6fb'),
    'book':   ('티노코코 공룡·고래 그림책', '#cdeccf'),
    'meet':   ('티노코코 공룡·고래 만나기', '#bfe9ff'),
}
EXTRA_JS = {'meet': ['play.js']}   # 공통 놀이 틀(shared/play.js)을 쓰는 게임
COLORING = ['coloring/', 'coloring/index.html', 'coloring/icon.png'] + sorted('coloring/%s/%s' % (d, f) for d in ('pages', 'refs') for f in os.listdir(os.path.join(ROOT, 'coloring', d)) if f.endswith(('.png', '.webp')))   # 색칠 놀이: 직접 작성, 오프라인 저장 목록에만 넣음
# 대항해: 직접 작성. 저장 목록 맨 뒤에 둬 놀이터가 먼저 채워진다 (안 쓰는 그림 두 장은 뺌)
VOYAGE = ['voyage/'] + sorted('voyage/' + f for f in os.listdir(os.path.join(ROOT, 'voyage')) if f.endswith(('.html', '.js', '.woff2'))) + sorted('voyage/%s/%s' % (d, f) for d in ('img', 'snd') for f in os.listdir(os.path.join(ROOT, 'voyage', d)) if f not in ('cloudy.webp', 'drum.webp'))
# 첫 화면(games/index.html)이 바로 부르는 그림. 새 버전은 이것과 카드·글꼴·공통 js 만 받으면 바로 바뀐다
CORE_FILES = {'shared/voice/manifest.json'} | {'shared/assets/%s_%s_v2.webp' % (w, a) for w in ('tino', 'coco') for a in ('stand', 'wave', 'present')} | {'shared/pics/%s.webp' % n for n in (
    'bg_sky', 'o_gull', 'o_flowers', 'o_bush', 'o_dinoegg', '나무', '나비', '프테라노돈', '브라키오사우루스', '스테고사우루스', '디플로도쿠스', '트리케라톱스', '파라사우롤로푸스', '안킬로사우루스', '벨로키랍토르', '티라노사우루스')}
STANDALONE = ['rainbow-bubbles', 'peekaboo', 'draw']   # draw: 그림그리기 (엔진 없이 혼자 도는 그림판)
THREE_D = []   # three.js 3D 판 — 2026-11-08 느려서 폐기 (기록: docs/three-review/)

HTML = """<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>{title}</title>
<link rel="manifest" href="../games/manifest.webmanifest">
<meta name="theme-color" content="{color}">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="한글 놀이터">
<link rel="apple-touch-icon" href="../shared/icons/icon-180.png">
<style>
  html,body{{margin:0;height:100%;overflow:hidden;background:{color};touch-action:none;
    -webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}}
  canvas{{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}}
</style>
</head>
<body>
<canvas id="c"></canvas>
<script src="../shared/tk.js"></script>
<script src="../shared/hangul.js"></script>
<script src="../shared/life.js"></script>
<script src="../shared/finale.js"></script>
<script src="../shared/music.js"></script>
{extra}<script src="game.js"></script>
<script src="../shared/frame.js"></script>
</body>
</html>
"""

KILL_SW = """// 예전 게임별 오프라인 저장을 정리하는 파일.
// 지금은 놀이터 앱 하나(사이트 맨 위 sw.js)로 합쳤다. 예전에 이 게임만 따로 설치한 기기에서
// 이 파일을 받으면 옛 저장을 지우고 스스로 물러난 뒤 화면을 새로 연다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => !/^(playground|tkplay)-/.test(k)).map(k => caches.delete(k)));
    await self.registration.unregister();
    const cs = await self.clients.matchAll({ type: 'window' });
    cs.forEach(c => c.navigate(c.url));
  })());
});
"""

ROOT_SW = """// 티노코코 놀이터 오프라인 저장 (사이트 맨 위에 하나). 한 번 열면 인터넷 없이도 모든 게임이 열린다.
// 파일마다 내용 지문(sha256 앞 12자)을 달아 두고, 새 버전이 나오면 지문이 달라진 파일만 받는다.
//  1) 설치 = 첫 화면에 필요한 앞쪽 CORE 개만 채우고 바로 새 버전으로 바뀐다 (몇 초)
//  2) 나머지는 화면이 열릴 때마다 뒤에서 이어 받는다 (받다 끊겨도 받은 것은 남는다)
//  3) 옛 파일은 다 채운 뒤 버전마다 딱 한 번만 지운다 (옛 버전이 받는 중인 새 버전을 지우던 문제, 2026-12-26)
// 이 파일은 common/build_games.py 가 만든다. 게임 파일만 바꿔 올리고 이 파일을 안 바꾸면 설치된 기기에는 안 보인다
//  → 배포는 반드시 common/deploy_pages.sh 로.
const VERSION = '__VERSION__';
const CORE = __CORE__;
const FILES = __FILES__;
const STORE = 'tkplay-files', SEEN = 'tkplay-seen', SCOPE = self.registration.scope;   // 'playground-' 로 시작하면 예전 버전이 지워 버린다
const at = p => new URL(p, SCOPE).href, key = p => at(p) + '?h=' + FILES[p], PATHS = Object.keys(FILES), MARK = SCOPE + '__tidy?h=' + VERSION;
const same = async (p, r) => { const d = await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()); return [...new Uint8Array(d).slice(0, 6)].map(x => x.toString(16).padStart(2, '0')).join('') === FILES[p]; };
const olds = async () => Promise.all((await caches.keys()).filter(k => k.startsWith('playground-')).map(k => caches.open(k)));   // 예전 방식 저장소
// 한 파일 채우기: 이미 있음 → 예전 저장소에 같은 내용이 있으면 옮김 → 서버. 1 채움, 0 인터넷 끊김, -1 서버 파일이 지문과 다름(배포가 퍼지는 중)
const grab = async (s, old, p) => {
  if (await s.match(key(p))) return 1;
  for (const c of old) { const r = await c.match(at(p), { ignoreSearch: true }); if (r && await same(p, r)) { await s.put(key(p), r); return 1; } }
  let r; try { r = await fetch(at(p) + '?v=' + FILES[p]); if (!r.ok || !(await same(p, r))) return -1; } catch (e) { return 0; }
  await s.put(key(p), r); return 1;
};
const fill = async paths => {
  const s = await caches.open(STORE), old = await olds(), have = new Set((await s.keys()).map(r => r.url)), todo = paths.filter(p => !have.has(key(p))); let worst = 1;
  await Promise.all(Array.from({ length: 8 }, async () => { while (todo.length) { let g = 0; try { g = await grab(s, old, todo.shift()); } catch (e) {} if (g < 1) worst = g === 0 || worst === 0 ? 0 : -1; } }));
  return worst;
};
let filling = null; const fillAll = () => filling = filling || fill(PATHS).finally(() => { filling = null; });
const tidy = async () => {
  const s = await caches.open(STORE); if (self.registration.installing || self.registration.waiting || await s.match(MARK)) return;
  const keep = new Set(PATHS.map(key)); for (const r of await s.keys()) if (!keep.has(r.url)) await s.delete(r);
  for (const k of await caches.keys()) if (k.startsWith('playground-')) await caches.delete(k);
  await s.put(MARK, new Response('1'));
};
self.addEventListener('install', e => {
  const core = PATHS.slice(0, CORE);   // 인터넷이 끊겨 못 채우면 설치를 미루고 옛 버전을 그대로 쓴다 (다음에 열 때 이어 받음)
  e.waitUntil(fill(core).then(g => g === 1 ? 1 : fill(core)).then(g => { if (g === 0) throw new Error('offline'); return self.skipWaiting(); }));
});
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
// 화면(games/index.html, shared/frame.js)이 열릴 때마다 'fill' 을 보냄 → 빠진 파일 이어 받기(retry)
self.addEventListener('message', e => { if (e.data === 'fill') e.waitUntil(fillAll().then(g => g === 1 && tidy())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(SCOPE)) return;
  let p = decodeURIComponent(u.pathname.slice(new URL(SCOPE).pathname.length)); if (!p || p.endsWith('/')) p += 'index.html';
  e.respondWith((async () => {
    const s = await caches.open(STORE), hit = FILES[p] && await s.match(key(p)); if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r.status === 200 && r.type === 'basic') { const c = r.clone(); e.waitUntil((async () => { if (!FILES[p]) (await caches.open(SEEN)).put(at(p), c); else if (await same(p, c)) await s.put(key(p), c); })().catch(() => {})); }
      return r;
    } catch (err) {   // 인터넷 없음: 아직 못 받은 파일은 옛 버전이라도
      const r = await s.match(at(p), { ignoreSearch: true }) || await caches.match(at(p), { ignoreSearch: true }); if (r) return r; throw err;
    }
  })());
});
"""


def hexrgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# 놀이터 카드 그림: 손그림 배경을 정사각형으로 자르고 그림을 얹음 (그림 파일이 없으면 아래 코드 그림)
#  이름 → (배경, 가로 기준 0~1, [(그림 파일, 가운데 x, 밑변 y, 키) …])  좌표는 카드 폭에 대한 비율
ICON_ART = {
    'meet':  ('bg_pk_forest', .5, [('pics/트리케라톱스', .6, .74, .46), ('pics/o_bush', .42, .97, .42)]),
    'book':  ('bg_sea', .5, [('pics/혹등고래', .66, .55, .3), ('pics/티라노사우루스', .34, .94, .52)]),
    'boat':  ('bg_sea', .55, [('pics/o_boat_sail', .5, .58, .42), ('pics/o_boat_hull', .5, .8, .26), ('pics/돌고래', .82, .97, .2)]),
    'steps': ('bg_steps', .3, [('pics/브라키오사우루스', .5, .95, .7)]),
    'run':   ('bg_pk_beach', .5, [('pics/o_balloon_r', .5, .42, .3), ('assets/tino_jumpwave_v2', .27, .97, .48), ('assets/coco_jumpwave_v2', .74, .97, .48)]),
    # 예전 동시점프 러너(맨 위 index.html): 글자 달리기와 헷갈리지 않게 모랫길 + 옆으로 달리는 티노 + 돌멩이 → shared/icons/runner-192.png
    'runner': ('bg_steps', .35, [('pics/o_rock', .2, .93, .2), ('assets/tino_run_v2', .62, .95, .6)]),
    'band':  ('bg_band', .5, [('assets/coco_dance_v2', .5, .95, .62)]),
    'stars': ('bg_stars', .7, [('pics/별', .5, .62, .42)]),
    'shapes': ('bg_shapes', .5, [('pics/사과', .32, .72, .36), ('pics/바나나', .7, .74, .34)]),
    'garden': ('bg_garden', .5, [('pics/해바라기', .33, .95, .6), ('pics/딸기', .7, .93, .3), ('pics/벌', .72, .42, .2)]),
    'bath':   ('bg_bath', .5, [('pics/o_tub', .5, .97, .42), ('pics/o_duck', .74, .62, .2), ('pics/o_foam', .3, .6, .16)]),
    'blow':   ('bg_sky', .5, [('assets/tino_cheer_v2', .5, .97, .55)]),
}


def art_icon(name, n):
    bg, ax, items = ICON_ART[name]; S = 2; W = n * S
    bp = os.path.join(ROOT, 'shared', 'pics', bg + '.webp')
    if not os.path.exists(bp) or not all(os.path.exists(os.path.join(ROOT, 'shared', f + '.webp')) for f, *_ in items): return None
    b = Image.open(bp).convert('RGB'); k = W / b.height; b = b.resize((max(W, round(b.width * k)), W), Image.LANCZOS)
    x0 = round((b.width - W) * ax); im = b.crop((x0, 0, x0 + W, W)).convert('RGBA')
    for f, cx, by, h in items:
        o = Image.open(os.path.join(ROOT, 'shared', f + '.webp')).convert('RGBA')
        hh = round(h * W); ww = round(o.width * hh / o.height)
        if ww > W * .9: ww = round(W * .9); hh = round(o.height * ww / o.width)
        o = o.resize((ww, hh), Image.LANCZOS); im.alpha_composite(o, (round(cx * W - ww / 2), round(by * W - hh)))
    return im.convert('RGB').resize((n, n), Image.LANCZOS)


def game_icon(name, color, n):
    if name in ICON_ART:
        a = art_icon(name, n)
        if a: return a
    S = 4; W = n * S
    im = Image.new('RGB', (W, W), hexrgb(color)); d = ImageDraw.Draw(im)
    c = lambda x, y, r, f, o=None, w=0: d.ellipse([x - r, y - r, x + r, y + r], fill=f, outline=o, width=w)
    if name == 'bath':
        d.rectangle([0, W * .7, W, W], fill=(191, 224, 242))
        for k in range(6): c(W * (.22 + k * .11), W * .5, W * .07, (255, 255, 255))
        d.rounded_rectangle([W * .12, W * .52, W * .88, W * .8], radius=W * .1, fill=(255, 255, 255), outline=(200, 225, 240), width=int(W * .01))
        c(W * .72, W * .42, W * .09, (255, 216, 74)); c(W * .62, W * .33, W * .06, (255, 216, 74))
        d.polygon([(W * .56, W * .33), (W * .5, W * .35), (W * .56, W * .37)], fill=(255, 154, 60))
    elif name == 'boat':
        d.rectangle([0, W * .62, W, W], fill=(63, 176, 232))
        d.polygon([(W * .15, W * .55), (W * .85, W * .55), (W * .72, W * .75), (W * .28, W * .75)], fill=(233, 100, 80))
        d.rectangle([W * .48, W * .2, W * .52, W * .55], fill=(140, 90, 60))
        d.polygon([(W * .52, W * .22), (W * .52, W * .5), (W * .78, W * .5)], fill=(255, 255, 255))
    elif name == 'shapes':
        c(W * .32, W * .35, W * .14, (255, 90, 95)); d.rectangle([W * .3, W * .16, W * .34, W * .23], fill=(120, 80, 40))
        pts = [(W * .7 + math.cos(-math.pi / 2 + i * math.pi / 5) * (W * .15 if i % 2 == 0 else W * .065), W * .35 + math.sin(-math.pi / 2 + i * math.pi / 5) * (W * .15 if i % 2 == 0 else W * .065)) for i in range(10)]
        d.polygon(pts, fill=(255, 214, 50)); c(W * .5, W * .72, W * .15, (60, 50, 60))
    elif name == 'stars':
        P = [(.2, .3), (.38, .22), (.55, .35), (.75, .28), (.68, .55), (.42, .62)]
        d.line([(x * W, y * W) for x, y in P] + [(P[0][0] * W, P[0][1] * W)], fill=(255, 240, 160), width=int(W * .015))
        for x, y in P: c(x * W, y * W, W * .035, (255, 250, 200))
        d.rectangle([0, W * .8, W, W], fill=(47, 93, 90))
    elif name == 'garden':
        d.rectangle([0, W * .65, W, W], fill=(140, 96, 60)); d.rectangle([W * .48, W * .4, W * .52, W * .66], fill=(80, 170, 85))
        for k in range(6): a = k * math.pi / 3; c(W * .5 + math.cos(a) * W * .1, W * .34 + math.sin(a) * W * .1, W * .08, (255, 120, 160))
        c(W * .5, W * .34, W * .07, (255, 220, 80))
    elif name == 'band':
        d.rectangle([W * .2, W * .45, W * .8, W * .78], fill=(233, 80, 80)); d.ellipse([W * .2, W * .68, W * .8, W * .88], fill=(200, 60, 60))
        d.ellipse([W * .2, W * .35, W * .8, W * .55], fill=(255, 240, 215), outline=(200, 180, 150), width=int(W * .01))
    elif name == 'blow':
        c(W * .58, W * .42, W * .25, (190, 230, 255), (255, 255, 255), int(W * .02)); c(W * .5, W * .34, W * .06, (255, 255, 255))
        d.line([(W * .2, W * .85), (W * .38, W * .62)], fill=(255, 160, 80), width=int(W * .04)); c(W * .4, W * .6, W * .07, None, (255, 160, 80), int(W * .025))
    elif name == 'run':
        d.rectangle([0, W * .72, W, W], fill=(236, 206, 150))
        for k, (x, col) in enumerate([(.3, (255, 90, 95)), (.55, (58, 167, 255)), (.78, (76, 210, 100))]):
            d.line([(x * W, W * (.42 + k * .03)), (x * W, W * (.62 + k * .03))], fill=(90, 70, 60), width=int(W * .01))
            c(x * W, W * (.32 + k * .03), W * .1, col)
        c(W * .18, W * .66, W * .08, (250, 214, 90))
    elif name == 'steps':
        d.rectangle([0, 0, W, W * .38], fill=(143, 212, 255))
        d.polygon([(W * .72, W), (W * .8, W * .55), (W, W * .55), (W, W)], fill=(70, 160, 225))
        for k, (x, y) in enumerate([(.16, .78), (.36, .66), (.56, .74)]):
            x, y, s = x * W, y * W, W * .075
            c(x - s * .1, y, s * .6, (217, 181, 116))
            for a in (-0.55, 0, 0.55): c(x + math.cos(a) * s * .8, y + math.sin(a) * s * .62, s * .26, (217, 181, 116))
        c(W * .86, W * .5, W * .1, (91, 155, 240)); d.line([(W * .84, W * .38), (W * .8, W * .26)], fill=(255, 255, 255), width=int(W * .02))
        d.line([(W * .84, W * .38), (W * .9, W * .26)], fill=(255, 255, 255), width=int(W * .02))
    return im.resize((n, n), Image.LANCZOS)


def playground_icon(n):
    """놀이터 앱 아이콘: 하늘 + 무지개 + 티노(노란 머리·주황 등뼈)와 코코(검은 머리·흰 얼굴·흰 패치)."""
    S = 4; W = n * S
    im = Image.new('RGB', (W, W)); d = ImageDraw.Draw(im)
    for y in range(W):
        t = y / W; d.line([(0, y), (W, y)], fill=(int(143 + 80 * t), int(212 + 30 * t), 255))
    d.rectangle([0, W * .74, W, W], fill=(111, 191, 90))
    cols = [(255, 90, 95), (255, 159, 67), (255, 214, 50), (76, 210, 100), (58, 167, 255), (100, 100, 225), (176, 92, 240)]
    cx, cy, R = W / 2, W * .74, W * .44
    for i, col in enumerate(cols):
        r = R - i * W * .03; d.pieslice([cx - r, cy - r, cx + r, cy + r], 180, 360, fill=col)
    r = R - 7 * W * .03; d.pieslice([cx - r, cy - r, cx + r, cy + r], 180, 360, fill=(200, 235, 255))
    c = lambda x, y, r, f: d.ellipse([x - r, y - r, x + r, y + r], fill=f)
    tx, ty, hr = W * .32, W * .66, W * .16   # 티노
    for a in (200, 235, 270, 305):
        rad = a * math.pi / 180; c(tx + math.cos(rad) * hr, ty + math.sin(rad) * hr, W * .045, (255, 154, 46))
    c(tx, ty, hr, (250, 214, 90))
    kx, ky = W * .68, W * .66   # 코코
    d.polygon([(kx - W * .02, ky - hr * .9), (kx + W * .05, ky - hr * 1.45), (kx + W * .06, ky - hr * .85)], fill=(35, 40, 56))
    c(kx, ky, hr, (35, 40, 56)); d.pieslice([kx - hr, ky - hr, kx + hr, ky + hr], 10, 170, fill=(251, 251, 247))
    d.ellipse([kx + hr * .25, ky - hr * .7, kx + hr * .8, ky - hr * .3], fill=(251, 251, 247))
    for x, y in ((tx - W * .05, ty), (tx + W * .05, ty), (kx - W * .05, ky + W * .005), (kx + W * .05, ky + W * .005)):
        c(x, y, W * .022, (25, 20, 30)); c(x + W * .007, y - W * .008, W * .007, (255, 255, 255))
    return im.resize((n, n), Image.LANCZOS)


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)


def fresh(src, out):
    """이미 만든 webp 가 원본보다 새로우면 다시 만들지 않음 (다시 인코딩하면 바이트가 달라져 배포 확인이 멈춤)"""
    return os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src)


def fill_sprite_holes(im):
    """원본 PNG 는 그대로 두고 사본에서만: 테두리로 둘러싸인 투명 구멍(티노 점프 꼬리 안쪽 등)을 몸 색으로 채움.
    바깥과 이어진 투명 부분은 그대로. 50px 보다 작은 틈은 무시."""
    import numpy as np
    from collections import deque
    a = np.asarray(im.convert('RGBA')).copy(); h, w = a.shape[:2]; tr = a[..., 3] < 40
    seen = np.zeros((h, w), bool); q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if tr[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if tr[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and tr[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; q.append((yy, xx))
    hole = tr & ~seen
    if hole.sum() < 50: return im
    body = (a[..., 3] > 200) & (a[..., 0] > 215) & (a[..., 1] > 175) & (a[..., 2] < 150)   # 노란 몸 색
    col = np.median(a[body][:, :3], axis=0) if body.any() else np.array([243, 210, 110])
    rng = np.random.default_rng(1); noise = rng.normal(0, 6, (h, w, 1))   # 크레용 결처럼 살짝 얼룩
    fill = np.clip(col[None, None, :] + noise, 0, 255)
    a[hole, :3] = fill[hole]; a[hole, 3] = 255
    return Image.fromarray(a, 'RGBA')


def build_pics():
    """art/cut/{w,d,h,f}_이름.png (cut_sheets.py 결과) → shared/pics/이름.webp, 목록을 hangul.js 에 써 넣음."""
    src, dst = os.path.join(ROOT, 'art', 'cut'), os.path.join(ROOT, 'shared', 'pics')
    names = []
    if not os.path.isdir(src):   # 자른 원본(art/cut, git 제외)이 없으면 이미 만든 webp 그대로
        names = sorted(f[:-5] for f in os.listdir(dst) if f.endswith('.webp') and not f.startswith(('bg_', 'o_'))) if os.path.isdir(dst) else []
    else:
        os.makedirs(dst, exist_ok=True)
        for f in sorted(os.listdir(src)):
            if f[:2] in ('w_', 'd_', 'h_', 'f_') and f.endswith('.png'):
                n = f[2:-4]; names.append(n)
                out = os.path.join(dst, n + '.webp')
                if not fresh(os.path.join(src, f), out): Image.open(os.path.join(src, f)).save(out, 'WEBP', quality=82, method=6)
            elif f.startswith(('bg_', 'o_')) and f.endswith('.png'):   # 배경·까꿍 물건: 필요할 때만 읽음 (목록엔 안 넣음)
                out = os.path.join(dst, f[:-4] + '.webp')
                if fresh(os.path.join(src, f), out): continue
                im = Image.open(os.path.join(src, f)); im = im.convert('RGB') if f.startswith('bg_') else im   # 물건은 투명 유지
                im.save(out, 'WEBP', quality=85, method=6)
    hj = os.path.join(ROOT, 'shared', 'hangul.js')
    with open(hj, encoding='utf-8') as fh: s = fh.read()
    a, b = s.index('/*PICS*/'), s.index('/*END*/')
    s = s[:a] + '/*PICS*/' + json.dumps(names, ensure_ascii=False) + s[b:]
    with open(os.path.join(ROOT, 'shared', 'voice', 'manifest.json'), encoding='utf-8') as fh: man = json.load(fh)
    a, b = s.index('/*SYL*/'), s.index('/*ENDSYL*/')   # 낱글자 음성이 있는 음절
    s = s[:a] + '/*SYL*/' + json.dumps(sorted(k for k in man if len(k) == 1 and '가' <= k <= '힣'), ensure_ascii=False) + s[b:]
    write(hj, s)
    bgs = sorted(f for f in os.listdir(dst) if f.startswith(('bg_', 'o_'))) if os.path.isdir(dst) else []
    return ['shared/pics/%s.webp' % n for n in names] + ['shared/pics/' + f for f in bgs]


def build():
    pics = build_pics()
    os.makedirs(os.path.join(ROOT, 'shared', 'assets'), exist_ok=True)
    for s in SPRITES:   # 원본 PNG(assets/)는 그대로, 게임용은 같은 크기 WebP 사본 (5장 1.1MB → 약 0.19MB)
        src, out = os.path.join(ROOT, 'assets', s + '.png'), os.path.join(ROOT, 'shared', 'assets', s + '.webp')
        if not fresh(src, out) or os.path.getmtime(__file__) > os.path.getmtime(out): fill_sprite_holes(Image.open(src)).save(out, 'WEBP', quality=88, method=6)
        old = os.path.join(ROOT, 'shared', 'assets', s + '.png')
        if os.path.exists(old): os.remove(old)
    for s in LIB_SPRITES:
        src, out = os.path.join(ROOT, 'art', 'library', s + '.webp'), os.path.join(ROOT, 'shared', 'assets', s + '.webp')
        if not fresh(src, out) or os.path.getmtime(__file__) > os.path.getmtime(out):
            im = Image.open(src).convert('RGBA')
            im.resize((round(im.width * LIB_H / im.height), LIB_H), Image.LANCZOS).save(out, 'WEBP', quality=88, method=6)
    os.makedirs(os.path.join(ROOT, 'shared', 'icons'), exist_ok=True)
    art_icon('runner', 192).save(os.path.join(ROOT, 'shared', 'icons', 'runner-192.png'))   # 놀이터 카드용 (예전 러너)
    for n in (180, 192, 512):
        os.makedirs(os.path.join(ROOT, 'shared', 'icons'), exist_ok=True)
        playground_icon(n).save(os.path.join(ROOT, 'shared', 'icons', 'icon-%d.png' % n))
    for name, (title, color) in GAMES.items():
        out = os.path.join(ROOT, name)
        assert os.path.exists(os.path.join(out, 'game.js')), name + '/game.js 가 없습니다'
        write(os.path.join(out, 'index.html'), HTML.format(title=title, color=color, extra=''.join('<script src="../shared/%s"></script>\n' % j for j in EXTRA_JS.get(name, []))))
        os.makedirs(os.path.join(out, 'icons'), exist_ok=True)
        game_icon(name, color, 192).save(os.path.join(out, 'icons', 'icon-192.png'))
        p512 = os.path.join(out, 'icons', 'icon-512.png')
        if os.path.exists(p512): os.remove(p512)
        write(os.path.join(out, 'sw.js'), KILL_SW)
    for name in STANDALONE:
        write(os.path.join(ROOT, name, 'sw.js'), KILL_SW)
        p512 = os.path.join(ROOT, name, 'icons', 'icon-512.png')
        if os.path.exists(p512): os.remove(p512)
    man = {'name': '티노코코 한글 놀이터', 'short_name': '한글 놀이터', 'lang': 'ko', 'start_url': './', 'scope': '../', 'id': './',
           'display': 'fullscreen', 'display_override': ['fullscreen', 'standalone'], 'orientation': 'any',
           'background_color': '#eaf7ff', 'theme_color': '#8fd4ff',
           'icons': [{'src': '../shared/icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
                     {'src': '../shared/icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
                     {'src': '../shared/icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
    write(os.path.join(ROOT, 'games', 'manifest.webmanifest'), json.dumps(man, ensure_ascii=False, indent=2) + '\n')
    # 사이트 맨 위 sw.js: 놀이터에 필요한 파일 전부
    files = ['index.html', 'games/', 'games/index.html', 'games/manifest.webmanifest', 'shared/tk.js', 'shared/frame.js', 'shared/hangul.js', 'shared/life.js', 'shared/finale.js', 'shared/music.js', 'shared/play.js']
    files += ['shared/fonts/Pretendard-Medium.woff2', 'shared/fonts/Pretendard-ExtraBold.woff2']   # 놀이터·그림그리기 글씨
    vdir = os.path.join(ROOT, 'shared', 'voice')   # 번들 음성(문장·징글 포함)도 오프라인 저장에 포함
    if os.path.isdir(vdir):
        files += ['shared/voice/manifest.json']
        for dp, dn, fn in os.walk(vdir):
            for f in sorted(fn):
                if f.endswith('.mp3') and not re.match(r'\d\d_', f): files.append(os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, '/'))   # 01_hello 같은 옛 문장은 아무 게임도 안 씀
    with open(os.path.join(ROOT, 'index.html'), encoding='utf-8') as fh: files += sorted(set(re.findall(r'assets/\w+\.png', fh.read())))   # 러너가 실제로 쓰는 그림만
    files += pics + ['shared/assets/%s.webp' % s for s in SPRITES + LIB_SPRITES] + ['shared/icons/icon-%d.png' % n for n in (180, 192, 512)] + ['shared/icons/runner-192.png']
    files += sorted('shared/cards/' + f for f in os.listdir(os.path.join(ROOT, 'shared', 'cards')) if f.endswith('.webp'))   # 첫 화면 카드 그림 (common/build_cards.py)
    for name in THREE_D:
        files += [name + '/', name + '/index.html', name + '/game.js']
    vend = os.path.join(ROOT, 'shared', 'vendor', 'three')
    for dp, dn, fn in os.walk(vend):
        for f in sorted(fn):
            if f.endswith('.js'): files.append(os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, '/'))
    for name in list(GAMES) + STANDALONE:
        files += [name + '/', name + '/index.html']
        if name in GAMES: files.append(name + '/game.js')
        if name == 'draw': files.append('draw/draw.js')
    files += COLORING + VOYAGE
    files = list(dict.fromkeys(f + 'index.html' if f.endswith('/') else f for f in files))
    core = [f for f in files if f in CORE_FILES or re.match(r'games/|shared/[a-z]+\.js$|shared/(cards|fonts)/', f)]   # 첫 화면이 바로 뜨는 데 필요한 것
    files = core + [f for f in files if f not in set(core)]
    sums = {}
    for f in files:
        with open(os.path.join(ROOT, f), 'rb') as fh: sums[f] = hashlib.sha256(fh.read()).hexdigest()[:12]
    version = 'playground-' + hashlib.md5((json.dumps(sums) + ROOT_SW).encode('utf-8')).hexdigest()[:10]
    write(os.path.join(ROOT, 'sw.js'), ROOT_SW.replace('__VERSION__', version).replace('__CORE__', str(len(core))).replace('__FILES__', json.dumps(sums, ensure_ascii=False, indent=1)))
    print('built', len(GAMES), 'engine games +', len(STANDALONE), 'standalone,', len(files), 'precached files,', version)


if __name__ == '__main__':
    build()
