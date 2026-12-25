# 핸드오프: 티노코코 한글 놀이터 — 다음 단계(docs/next-plan.md) 진행

## 다음 한 걸음 (2026-11-08 갱신)
사용자 지시: "외부 연결·도움 없이 할 수 있는 개선을 알아서 진행, 모든 권한". 테스트는 짧게(열림·오류만), 끝나면 커밋·푸시·배포 한 번에 (`bash common/deploy_pages.sh`).
- **3D 는 폐기** (실기기에서 너무 느림). 기록만 `docs/three-review/`. 다시 제안하지 말 것.
- 2026-11-08 끝: 3D 제거, 티노·코코 WebP 사본(1.1MB→0.19MB), 부모 '이번 주 리포트'(7일 기록 `tk-hangul-week`, 적게 본 자음 3개 추천 → 이번 주 글자로).
- 다음 후보 (2D, 코드만):
  1. ~~실로폰 악기~~ 완료(2026-11-08: band/game.js inkFill — 진한 갈색 테두리·크레용 질감·바닥 그림자·반짝임, 나팔 위치). 글자 목욕·정원도 완료(TK.ink 공용 테두리 모드)
  2. ~~계절·생일 장식~~ 완료(2026-11-08: tk.js drawDeco — 생일 cfg.bday 'MM-DD' 깃발·케이크·축하 말 하루 1회, 계절 tk-season 눈·꽃잎·낙엽. 확인용 ?date=YYYY-MM-DD. 11-08 에 frame.js 덧그림으로 옮겨 까꿍·방울 포함 모든 게임)
  - 공룡 발자국 길 발자국 새 디자인(11-08): 둥근 콩 발가락(시안 A, 발톱 없음), 모래 자국/다음 차례 숨 쉬는 빛/밟으면 금빛, 사이 작은 발자국, 단어 카드
  3. ~~쌍둥이 나란히 모드~~ — 사용자가 하지 말라고 함
- 2026-11-12: 첫소리 배 '같은 자음만' 제한 삭제(누구나 탐, 각자 첫소리로 읽기 — 자음 배 코드는 남김). 새 러너 '글자 달리기'(run/): 왼쪽 톡=티노·오른쪽 톡=코코 점프, 글자 풍선 모아 단어, 놓친 풍선 다시, 돌멩이는 쿵만, 단어 3개마다 결승선·다음 길(바닷가→숲→밤). 예전 러너(루트 index.html)는 '다른 게임'에 그대로.
- 사용자 결정 대기: 음성 갈아엎기(대본 `docs/voice-script.md` / Google 키) — 보류.
- 주의: 엔진 코드에서 지역 변수 이름 `H`(높이)를 쓰면 한글 모듈 `window.H` 를 가림 → 높이는 `Hh`/`H2`.
- 하지 말 것: '후~ 불기'(내 이름 방울 마이크) 삭제 금지 — 유지(기본 꺼짐).

## 작업 위치
- 저장소: `rustyhaa/tinokoko-dino-game`, 클론 `/home/user/tinokoko-dino-game` (새 세션이면 `git clone` 후 `git checkout claude/tinokoko-games-pack`)
- 원본 브랜치: `claude/tinokoko-games-pack` (이 문서 커밋 시점 기준 최신)
- 배포: `gh-pages` = 루트 러너(index.html, assets/) + 게임 폴더들. 갱신 방법: 별도 worktree에서 `git checkout gh-pages` 후 `git checkout claude/tinokoko-games-pack -- index.html sw.js shared games common docs bath boat shapes stars garden band blow rainbow-bubbles peekaboo` → 커밋·푸시
- 사이트: https://rustyhaa.github.io/tinokoko-dino-game/games/ (이 세션 네트워크에선 github.io 접속 불가, 로컬 http.server로 확인함)
- 백업(건드리지 말 것): `backup/playground-20261101`(한글 전 코드 9ea35fc), `backup/gh-pages-20261101`(한글 전 배포 c052520)

## 끝난 것 (Playwright Chromium으로 확인, 콘솔 오류 0)
- 2026-11-07: 메인 5개+숨김 카드, 손그림 그림 48·배경 7·까꿍 물건 14(`art/sheets` → `common/cut_sheets.py` → `shared/pics`), 공룡 7·고래 7종,
  음성 통일(H.speakSeq: 같은 목소리·빠르기 0.9·높이 1.0, 글자마다 따로 읽기), 짝꿍 손 뗄 때 읽기(H.readOnRelease), 코드 배경음악(`shared/music.js`),
  첫소리 배(boat), 내 이름 방울(blow, 마이크 '후~'는 부모 설정에서만), 배포 스크립트 `common/deploy_pages.sh`(게임 목록 자동·폐기 폴더 삭제), 스프라이트 WebP, 이번 주 리포트
- 9개 게임 한글 전환 + 부모 설정(아이 이름·단계①②③·이번 주 글자·녹음·기기 음성 시험·오늘 본 글자·잘 시간) — `tests/play.js`, `hangul_test.js`
- 공룡·고래 반영(좋아하는 것 설정, 별자리·공룡알·장난감 고래·실로폰 친구, 단어 3배) — `tests/fav_test.js`
- 집 버튼 톡 한 번(러너 포함), 별 시범, 잘 시간, 놀이터 앱 하나+오프라인 — `frame_test.js`, `home_test.js`
- 다음 기획 `docs/next-plan.md` 작성
- 글자 별자리 '긋기' 판(자음 판 두 번에 한 번, 이벤트 사이 보간으로 빠른 손가락도 인정), 새 게임 `steps/` 공룡 발자국 길(톡마다 티노·코코 번갈아 넘어 뛰기, 끝에 고래), 화면 가려지면 소리 멈춤(`TK.suspend`, `H.hush`), 놀이터 화면 업데이트 띠(`#upd`, controllerchange)

## 남은 것
1. 사용자 실기기 점검(A) 결과 반영 — iOS Safari 음성·녹음·설치 전부 **미확인**
2. B-2 녹음 마법사(games/index.html) — 음절 포함
3. C-2 그림 캐시·C-3 스프라이트 축소는 실기기에서 느릴 때만 (지금 근거 없음). C-1 테스트 정리는 사용자가 보류

## 알아둘 것
- 구조: `shared/tk.js`(엔진) + `shared/hangul.js`(단어 사전·그림·자음 획·읽기·녹음·설정) + `shared/frame.js`(집 버튼·별 시범·잘 시간·모바일 보정·SW 등록) + 게임별 `game.js`. `rainbow-bubbles/`, `peekaboo/` 는 엔진 이전 단독 HTML.
- 빌드: `python3 common/build_games.py` — 게임 index.html·아이콘·`shared/assets` 복사·루트 `sw.js`(파일 해시로 버전) 생성. 게임 파일 바꾸면 반드시 다시 실행.
- 게임 약속: `window.__demo()`(별 시범 내용), `window.__g.actions()`(자동 테스트용 다음 입력), `window.__paused`(잘 시간·나갈 때 멈춤).
- 게임 파일 안의 `H` 는 화면 높이인 곳이 있어 한글 모듈은 `HG = window.H` 로 씀(boat·garden·blow·band·rainbow·peekaboo).
- 사용자 규칙: 스프라이트 원본 PNG 수정 금지(사본만), 실패·점수·수집 금지, 아이 화면 안내 글자 금지. 커밋 끝에 Co-Authored-By/Claude-Session 줄.
- **규칙(같은 실수 2회)**: 한 줄짜리 코드 중간에 `//` 주석을 넣지 말 것 — 뒤가 통째로 주석이 되어 문법 오류. 줄 중간 설명은 `/* */`. (steps, garden3d 에서 깨짐) 수정 뒤엔 `node --check`(모듈은 .mjs 로 복사) 로 확인.
- 헛다리: frame.js 경로를 `../` 고정으로 했다가 루트 러너에서 깨짐 → `document.currentScript.src` 기준으로 바꿈. 무지개 줄 끝 글자는 너무 작아 무지개 위 일곱 칸 줄로 옮김. `pkill -f http.server` 는 실행 중인 셸까지 죽이니 `pgrep -f "^python3 -m http.server"` 로 골라 kill.
- 이 세션 GitHub Pages 설정 API는 막혀 있음(사용자가 직접 설정 완료함).

## 2026-11-12 추가
- 공룡·고래 각 23종 (sheet6·7). cut_sheets: 칸이 겹친 줄은 덩어리별 배정(own_blobs).
- 새 게임 `book/` 공룡·고래 그림책 (메인 카드). 놀이터 카드 그림은 build_games.ICON_ART (손그림 배경+그림).
- 그림은 처음 쓰일 때 받음(H.preload, pick 이 미리 부름). 단어 전체 강조는 1.06배(겹침 방지). 목욕 이름표 폭 맞춤.
- 정원·목욕·이름 방울 손그림 연결 (sheet8·9, bgsheet3). H.drawObj(o_ 물건). 새 단어 딸기·당근·호박·튤립·해바라기·벌.
- 고도화 1차: TK.flash(판 전환)·TK.wordPop(단어 완성)·TK.twin hop 찌그러짐. 실로폰 따라 치기(비행기 선율), 자음 짝꿍 그림 크게 튀어나오기. 예전 게임 2개는 놀이터 '예전 게임' 카드로.
- 동작 16(TK.twin 새 자세 clap·cheer·point·wow·splash·sniff·thumb·sleep, TK.partyPose)·부품(풍선·깃발·결승선·악기·음표·별·글자판·이름표 3분할·하트) 적용. 발자국(o_foot)·실로폰(o_xylo)·잠(sleep)은 아직 안 씀.

## 2026-12-23 쉬운 단어·되풀이·녹음 (브랜치 claude/busy-mendel-xmba0y, 배포 전)
- `H.pick` 이 짧은 단어만 냄(`H.isEasy`: 1단계 두 글자까지·받침 없음, 2·3단계 세 글자까지). 예전엔 5글자 이상이 48%였음. 예외: 부모 설정 '긴 이름도 섞기'(cfg.long), 까꿍은 넷 중 하나만 긴 친구(`treat`), 발자국 길은 네 판에 한 번 긴 이름.
- `H.weekWords()`: 이번 주 글자로 시작하는 단어 최대 5개를 한 주 동안 고정. `H.pick` 의 절반쯤이 이 단어.
- 낱글자 음성이 없는 음절은 `voiced: true` 로 피함 (달리기·발자국 길·실로폰·가나다 방울). 목록은 빌드가 `/*SYL*/` 에 써 넣음. 만들 음성: `docs/voice-todo.md`.
- 녹음: `H.recs` 가 직접 녹음한 것만 셈(전엔 기본 음성까지 197개로 셈). 지우면 기본 음성으로 돌아감. '차례로 녹음하기'(next-plan B-2) 추가.
- 새 카드 2개: `meet/`(리뉴얼 브랜치에서 가져옴, 공통 틀 `shared/play.js`), `coloring/`(놀이터에서 열 때만 `?from=play` 로 집 버튼). 카드 16개, 가로 1100px 이상은 6칸.
- `common/deploy_pages.sh` 가 이제 `coloring/` 도 함께 옮김.
- 테스트: `node tests/words_test.js`(약 10초, 서버 자동). `play.js` 는 `VIEW=land|port` 로 나눠 돌릴 수 있음.
- 빌드 주의: 새로 clone 하면 첫 빌드가 그림을 다시 압축해 2분 넘게 걸림.

## 2026-12-23 테스트·오프라인·음성 47개 (브랜치 claude/busy-mendel-xmba0y, 배포 전)
- 테스트: `node tests/run_all.js` 한 줄(38조각, 약 6분). 서버·경로는 `tests/_kit.js` 가 처리하고 합격/실패를 가린다. 게임 목록은 build_games.py 에서 읽는다.
- 오프라인 저장(`sw.js`): 화면을 열 때마다 빠진 파일만 다시 받는다('fill' 메시지). 옛 버전 저장은 새 버전이 다 채워진 뒤 지운다.
- 낱글자 음성 47개 추가: 당근·딸기·호박·튤립 등이 달리기·발자국 길·실로폰·가나다 방울에도 나온다. 들어 볼 글자는 `docs/voice-todo.md`.
- 가족 단어(할머니·이모 등)는 하지 않기로 함(본인 결정).
- 할 일 찾기: `python3 common/next_tasks.py`. 빌드는 build_games.py 를 고치면 그림을 다시 압축해 2~3분 걸린다. 중간에 끊으면 그림이 깨질 수 있다.

## 2026-12-24 화면·연출 전면 개선 (브랜치 claude/jolly-darwin-v4wq2m, 배포됨 gh-pages c102c8d)
규칙(한 손가락·실패 없음·글 안내 없음·2D)은 그대로 두고 보이는 것·들리는 것·반응만 키움.
- `shared/life.js`(새 파일): 손그림 배경에 빛·나비·갈매기·고래·오로라 등을 얹고, 화면 전환을 별 모양으로. 느리면 스스로 품질 2→1→0 (0 은 예전과 비슷한 무게). 확인용 `?q=0|1|2`. 배경별 목록은 THEMES.
- `shared/tk.js`: 단어 완성 때 축포·빛줄기·화면 움직임(`TK.punch/shake/celebrate`), 울림 있는 소리, 쌍둥이 숨쉬기·딴짓, `TK.twin` 의 `run`(달리기)·`shadow`(그림자).
- 놀이별: 달리기(풍경·버섯 점프·무지개 질주·같이 달리는 친구), 발자국 길(고래 솟구침), 별자리(별똥별), 정원(무지개), 그림책(톡 할 때마다 크아앙·빙글·폴짝), 실로폰(친 색 조명), 가나다 방울(손그림 배경), 그림그리기(무지개 펜·별 펜).
- 첫 화면: 걷는 공룡 뒷무대(시간대별, `?time=day|dusk|night`), 그림 카드 `shared/cards` ← `python3 common/build_cards.py`(카드 그림을 바꿀 때만).
- 실제 갤럭시탭·아이폰 확인은 아직 안 함.

## 2026-12-24 절정 장면 (사용자 승인 뒤 배포)
- `shared/finale.js`(새 파일): 한 판을 마치면 방금 만난 친구들과 7초짜리 놀이 장면. 첫 판과 그 뒤 한 판 걸러 나옴(`?fin=1` 매번, `?fin=0` 끔).
  첫소리 배=항해, 목욕=욕조 서핑, 자음 짝꿍=글자 기차, 이름 방울=방울 비행, 별자리=고래 타고 밤하늘, 만나기=행진. 친구를 톡 하면 뛰고 이름을 읽음.
- 새 장면은 SCN 에 { start, update, draw, tap } 을 넣고 게임에서 `FIN.run(이름, { friends }, 끝나면)`. 파일을 못 읽어도 tk.js 의 빈 FIN 이 바로 다음 판으로 넘김.
- 글자 까꿍: 다 찾으면 풍선 + 숨었던 친구들 공중제비.
- 밤하늘 장면이 느렸던 원인은 배경 오로라(화면 폭을 덮는 빛 겹치기). 이 장면에선 빼고 화질 1단계에선 한 겹만: PC 초당 32 → 49장.
- 글자 가림 정리: 발자국 길 완성 글자는 아이들이 없는 자리에, 자음 짝꿍 그림은 타일 모서리에, 까꿍 이름표는 머리 위 자리가 없으면 옆에.

## 2026-12-25 새 게임 `voyage/` 티노코코 대항해 (사이트에 올림, 놀이터 첫 화면 카드 있음)
- 지구본에서 바다를 골라 1분~1분 20초씩 항해, 바다마다 공룡·고래 하나씩 만나 놀고 악기가 하나씩 더해짐 → 여섯 바다 뒤 합주 → 잠드는 밤. 자세한 건 `voyage/README.md`.
- 놀이터와 따로 도는 폴더: `games/` 카드·`sw.js` 미리 받기 목록·`build_games.py` 에는 안 넣었고, `deploy_pages.sh` 의 PATHS 에만 있음(사용자 승인 12-25). 카드를 넣을지는 사용자 결정.
- 3D 모델 없음(종이 그림 + 물결 한 장). 갤럭시탭 실기기 속도와 소리는 **미확인**.
- 사용자 반응(12-25): "좋은데" → "근데 뭐하는 게임인지 모르겠음". 원인은 첫 25초 동안 목표가 안 보인 것. 첫 장면(빈자리 열둘)·찾을 친구 자리·음표 고리·지구본 열두 자리를 넣고 첫 만남을 27초→13초로 당김. 새 게임은 켜고 10초 안에 '무엇을 하러 가는지'가 그림으로 보여야 한다.
- 놀이터 카드(12-25, 사용자 요청): 17번째 '대항해'. 기존 카드 자리는 안 바꿈. `?from=play` 로 열 때만 제목·첫 장면·지구본 왼쪽 위에 집 버튼. 오프라인 저장 목록 맨 뒤에 `VOYAGE`(약 10MB, `common/build_games.py`) → 놀이터 전체 저장이 약 14MB에서 24MB로 늘었다. 카드 그림은 `common/build_cards.py voyage`.
