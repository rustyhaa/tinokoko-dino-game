# 티노코코 색칠 놀이 (coloring/)

기존 게임과 독립된 한 장짜리 페이지. 다른 폴더·파일을 쓰지 않는다(공용 shared/ 도 안 씀).

- 주소: https://rustyhaa.github.io/tinokoko-dino-game/coloring/
- 밑그림: `pages/*.png` (1000×1000, 투명 배경 위 선만). 칠하기는 선을 벽으로 보고 칸을 채운다.
- 밑그림 만들기: `tools/extract.py`(캐릭터 그림 → 선화) → `tools/compose.py`(한 장으로 배치, 칸 새는지 검사) → `tools/og.py`(링크 미리보기 og.png, icon.png). 원본은 `art/library/*_v2.webp`(claude/tinokoko-games-pack 브랜치).
- 배포: gh-pages 브랜치에 `coloring/` 폴더만 복사해 커밋. 12-23부터 놀이터 카드로도 들어가서 `common/deploy_pages.sh` 가 이 폴더도 함께 옮긴다.
- 놀이터 카드는 `coloring/?from=play` 로 연다. 이때만 고르기 화면에 집 버튼이 보인다.

## 12-16 리뉴얼
- 밑그림 v2: `tools/compose2.py` (칸 나누기 `extract2.py` → 뼈대 따라 매끈한 선 `vec.py`). 원본 그림은 저장소 밖(/tmp/art)에 있다.
  - 선은 굵기 일정(1000px 기준 7px), 끝이 둥글다. 칠이 바탕으로 새는 곳이 없는지 스크립트가 확인한다.
- 디자인 원칙 "모든 디자인에는 이유가 있다": UI 색은 바탕·잉크·버튼 바닥 세 가지뿐. 선택 표시는 잉크로 채우기 하나. 아이 도구 3개는 크게, 어른 도구 4개는 작게. 색은 한 줄 10개라 세로로 길게(알약). 글자 없음.

## 12-26 흰색·원본 보기
- 색은 그림마다 다르다(16개): 그 그림의 원본에 실제로 있는 색 + 남는 자리는 기본 색. `make_pages.py` 가 원본에서 뽑아 `index.html` 의 `PAL` 에 적는다. 세로 화면은 8개씩 두 줄.
- `refs/<이름>.webp` = 옆에 늘 보이는 색 있는 원본. 밑그림 12장 추가. 둘 다 `make_pages.py` 로 만든다(처음 4장의 밑그림은 건드리지 않음).
- 티노·코코 밑그림 8장은 `art/library` 그림에서 색만 뺀 것(`whiten`). 그림그리기(`draw/`)도 `pages/` 를 밑그림 종이로 쓴다.
