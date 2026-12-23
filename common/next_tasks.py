#!/usr/bin/env python3
"""Claude 가 혼자 할 수 있는 일을 저장소에서 찾아 보여준다. 읽기만 하고 아무것도 고치지 않는다.
   저장소 루트에서:  python3 common/next_tasks.py
사람이 해야 하는 일(실기기 확인, 부모 녹음, 이름 넣기)과 새 게임은 넣지 않는다.
일이 끝나면 근거가 사라져서 '할 일'에서 '끝남'으로 저절로 옮겨 간다."""
import json, os, re, subprocess, sys
from urllib.parse import unquote
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); os.chdir(ROOT)
sys.path.insert(0, 'common'); sys.dont_write_bytecode = True
import build_games as b

def read(p):
    with open(p, encoding='utf-8') as fh: return fh.read()
def git(*a): return subprocess.run(['git', *a], capture_output=True, text=True).stdout.strip()

todo, wait, done = [], [], []
def task(name, evidence, plan, state):   # state: 할 일 / 기다림 / 끝남
    {'할 일': todo, '기다림': wait, '끝남': done}[state].append((name, evidence, plan))

hj, sw, man = read('shared/hangul.js'), read('sw.js'), json.loads(read('shared/voice/manifest.json'))
games = list(b.GAMES) + b.STANDALONE

# 1. 고장 난 테스트: 없는 경로를 여는 것
broken = []
for f in sorted(os.listdir('tests')):
    if not f.endswith('.js'): continue
    for p in set(re.findall(r"(?:file://)?(/(?:root|home)/[\w./-]+)", read('tests/' + f))):
        if not os.path.exists(p): broken.append(f'{f} → {p}')
task('고장 난 테스트 고치기', f'없는 경로를 여는 테스트 {len(broken)}건: ' + ', '.join(broken), '지금 폴더를 스스로 찾게 바꾸고, 전체를 한 줄 명령으로 나눠 돌리기', '할 일' if broken else '끝남')

# 2. 별 시범·잘 시간·오프라인 확인에서 빠진 게임
m = re.search(r'const GAMES = (\[[^\]]*\])', read('tests/frame_test.js'))
seen = json.loads(m.group(1).replace("'", '"')) if m else games
miss = [g for g in games if g not in seen]
task('빠진 게임까지 공통 기능 확인', f'별 시범·잘 시간·오프라인 확인에 게임 {len(games)}개 중 {len(miss)}개가 없음: ' + ', '.join(miss), '목록을 GAMES 에서 자동으로 읽게 하고, 나온 문제 고치기', '할 일' if miss else '끝남')

# 3. 오프라인 저장: 받다 실패한 파일을 다시 받는지
silent = 'Promise.allSettled(PRECACHE' in sw and 'retry' not in sw
n = len(re.findall(r'\.(?:mp3|png|webp|js|html|woff2|json|webmanifest)["\']', sw))
task('비행기 모드에서 빠지는 파일 막기', f'첫 설치 때 파일 {n}개 중 일부를 못 받아도 그대로 설치 완료로 처리함. 인터넷이 될 때 그 파일을 쓰는 게임을 열어야만 채워짐', '빠진 파일을 다음 실행 때 다시 받기(retry), 일부러 끊어서 확인', '할 일' if silent else '끝남')

# 4. 가족 단어
fam = ['할머니', '할아버지', '이모', '삼촌', '고모']
have = [w for w in fam if f"['{w}'" in hj]
task('가족 단어 켜기', f"지금 가족 단어는 엄마·아빠뿐. 사전에 없는 단어 {len(fam) - len(have)}개: " + ', '.join(w for w in fam if w not in have), '부모 설정에 켜기 단추를 만들고 부모 녹음도 되게 하기. 기본 목소리는 뮤즈에게 부탁', '끝남' if len(have) == len(fam) else '할 일')

# 5. 받침 맛보기 (docs/next-plan.md B-5)
stages = sorted(set(re.findall(r'data-v="(\d)"', re.search(r'id="stageSeg".*?</div>', read('games/index.html'), re.S).group(0))))
task('받침 맛보기 단계', f'지금 단계는 {"·".join(stages)}뿐. 기획에는 있지만 3단계가 익숙해진 뒤로 미뤄 둠', '"고"에 ㅇ을 끼우면 "공"이 되는 판을 자음 짝꿍에 추가', '끝남' if '4' in stages else '기다림')

# 6. 낱글자 음성
words = set(re.findall(r"\['([가-힣]+)', '(?:name|animal|food|thing)'\]", hj))
for k in ('MORE_DINOS', 'MORE_WHALES'):
    i = hj.index('const ' + k); words |= set(re.findall(r"'([가-힣]+)'", hj[i:hj.index('];', i)]))
gap = sorted({c for w in words for c in w if c not in man})
subprocess.run(['git', 'fetch', '-q', 'origin', '+refs/heads/muse/*:refs/remotes/origin/muse/*'], capture_output=True)
came = [x for x in git('ls-tree', '-r', '--name-only', 'origin/muse/voice-syllables', 'shared/voice').splitlines() if re.search(r'/b(\d+)\.mp3$', x) and int(re.search(r'/b(\d+)', x).group(1)) >= 70]
task('뮤즈 음성 연결', f'낱글자 음성 {len(gap)}개 없음. 뮤즈가 올린 파일 {len(came)}개', '길이·소리 크기 검사 → manifest 연결 → 빌드 → 테스트', '끝남' if not gap else ('할 일' if came else '기다림'))

# 이미 있는 것 (다시 제안하지 않게)
hub = read('games/index.html')
if "id = 'upd'" in hub: done.append(('새 버전 알림', '첫 화면에 "새 버전이 준비됐어요" 띠가 이미 있음', ''))
if 'tk-hangul-week' in hj: done.append(('부모용 주간 기록', '7일 기록이 이미 있음 (설정의 이번 주 리포트)', ''))

for title, l in (('지금 할 수 있는 일 (추천순)', todo), ('기다렸다 할 일', wait), ('이미 끝난 일', done)):
    print(f'\n■ {title}')
    for i, (a, e, p) in enumerate(l, 1):
        print(f'{i}. {a}\n   근거: {e}' + (f'\n   할 것: {p}' if p and l is not done else ''))
    if not l: print('   없음')
