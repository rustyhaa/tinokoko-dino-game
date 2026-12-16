# 티노코코 색칠 놀이 (coloring/)

기존 게임과 독립된 한 장짜리 페이지. 다른 폴더·파일을 쓰지 않는다(공용 shared/ 도 안 씀).

- 주소: https://rustyhaa.github.io/tinokoko-dino-game/coloring/
- 밑그림: `pages/*.png` (1000×1000, 투명 배경 위 선만). 칠하기는 선을 벽으로 보고 칸을 채운다.
- 밑그림 만들기: `tools/extract.py`(캐릭터 그림 → 선화) → `tools/compose.py`(한 장으로 배치, 칸 새는지 검사) → `tools/og.py`(링크 미리보기 og.png, icon.png). 원본은 `art/library/*_v2.webp`(claude/tinokoko-games-pack 브랜치).
- 배포: gh-pages 브랜치에 `coloring/` 폴더만 복사해 커밋. `common/deploy_pages.sh` 는 이 폴더를 건드리지 않는다.
