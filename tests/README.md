# 자동 확인 스크립트 (Playwright, 저장소에 있는 Chromium 사용)

전부 돌리기: `node tests/run_all.js` (3조각씩 동시에, 약 8분). 일부만: `node tests/run_all.js sleep meet`. 바뀐 것만: `node tests/run_all.js changed` (배포 전에는 전부 돌린다).
저장소 위치와 서버는 `_kit.js` 가 알아서 처리한다(따로 서버를 띄울 필요 없음). 실패가 있으면 종료 코드 1. 스크린샷은 `tests/shots/`(git 제외).

| 파일 | 확인 내용 | 서버 |
|---|---|---|
| `play.js <게임...>` | 엔진 게임(bath boat shapes stars garden band blow)을 `__g.actions()` 대로 실제 입력해 한 판 끝까지, 가로·세로 | 자동 |
| `words_test.js` | 쉬운 단어·이번 주 단어·녹음 표시·차례로 녹음·색칠 놀이 집 버튼 | 자동 |
| `rainbow_test.js` | 가나다 방울 데스크톱·폰·태블릿, 터치 드래그 | 자동 |
| `pk1.js` | 글자 까꿍 세 장면 순환 | 자동 |
| `frame_test.js` | 모든 게임(목록은 build_games.py) × 기기 6종 별 시범, 잘 시간, 놀이터 화면, 비행기 모드, 끊긴 파일 다시 받기. `PART` 로 나눠 돌림 | 자동 |
| `home_test.js` | 집 버튼 톡 → 놀이터 (러너·게임) | 자동 |
| `hangul_test.js` | 부모 설정(이름·단계·이번 주 글자), 가짜 마이크 녹음, 단계별 동작 | 자동 |
| `fav_test.js` | 공룡·고래: 별자리·공룡알·장난감 고래·실로폰 친구, 단어 빈도 | 자동 |
| `shot.js <폴더> [게임...]` | (눈으로 보기) 모든 화면을 가로·세로 한 장씩 | 자동 |
| `finale.js <폴더> [장면...]` | (눈으로 보기) 절정 장면 여섯 가지, 가로·세로 | 자동 |
| `party.js <폴더> land\|port <게임...>` | (눈으로 보기) 자동으로 놀아 잔치 장면 세 장 | 자동 |

빌드는 먼저: `python3 common/build_games.py`
