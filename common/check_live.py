"""사이트에 올라간 파일이 이 저장소의 것과 같은지 대조한다: python3 common/check_live.py
sw.js 의 지문(FILES)과 사이트에서 받은 내용을 비교한다. 새 판이 퍼지는 데 몇 분 걸릴 수 있어 최대 5분 기다린다."""
import hashlib, json, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
SITE = 'https://rustyhaa.github.io/tinokoko-dino-game/'
SW = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sw.js'), encoding='utf-8').read()
VERSION = re.search(r"VERSION = '([^']+)'", SW)[1]; FILES = json.loads(re.search(r'FILES = (\{.*?\});', SW, re.S)[1])
def get(p): return urllib.request.urlopen(SITE + p, timeout=20).read()
def check(f):
    try: return None if hashlib.sha256(get(urllib.parse.quote(f) + '?v=' + FILES[f])).hexdigest()[:12] == FILES[f] else f
    except Exception as e: return '%s (%s)' % (f, e)
def live():
    try: return re.search(r"VERSION = '([^']+)'", get('sw.js?x=%d' % time.time()).decode())[1]
    except Exception: return ''
end = time.time() + 300
while live() != VERSION:
    if time.time() > end: sys.exit('사이트가 아직 새 판이 아닙니다: ' + VERSION)
    time.sleep(5)
bad = list(FILES)
for _ in range(4):   # 막 퍼지는 중이면 몇 개가 늦을 수 있어 다른 것만 다시
    bad = [b.split(' (')[0] for b in ThreadPoolExecutor(12).map(check, bad) if b]
    if not bad: break
    time.sleep(8)
print('사이트 확인:', VERSION, len(FILES), '개 대조, 다름', len(bad), bad[:8]); sys.exit(1 if bad else 0)
