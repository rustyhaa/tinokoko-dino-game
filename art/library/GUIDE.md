# 게임 적용 가이드 (디자인 에셋 라이브러리)

- 위치: `art/library/` — 배포 경로(deploy_pages.sh의 PATHS)에 없어 사이트·오프라인 목록에 영향 없음. 쓸 것만 골라 `shared/assets/` 등으로 복사해 쓸 것.
- 내용: 승인 포즈 96개 (티노 48 + 코코 48), 전부 **투명 배경 컷아웃** WebP (높이 최대 1024, 품질 90). 원본 PNG(158MB)는 Muse 로컬 라이브러리에 있고, 필요하면 요청할 것.
- 정본: `ref_105882.webp`가 캐릭터 기준 이미지, `MANIFEST.md`가 포즈별 승인 상태와 캐릭터 스펙(티노 민노랑·점 없음, 코코 옆면 큰 흰 타원 패치 2개 등)의 정본.
- 주의: 코코 작은 흰 점은 승인본 기준 그대로 둘 것 (솔로 자산 한정으로 점 제거본 사용 금지 이력 있음). 티노에 반점·얼룩이 있는 자산은 스펙 위반이라 쓰지 말 것.

## 적용 후보 (사용자 지적: 현재 게임 캐릭터가 예전 것이라 후져 보임)

| 장면 | 지금 | 후보 포즈 |
|---|---|---|
| 홈 나갈 때 인사 (frame.js goodbye) | jump·laugh 흔들기 | wave, waveboth |
| 잘 시간 (frame.js sleep) | run 포즈 눕히기 | sit, sitcross (+졸린 계열 think·worried 중 고르기) |
| 배 게임 도착 파티 (boat) | hop 애니메이션 | cheer, clap, dance, jumpwave |
| 까꿍 찾았다 파티 (peekaboo) | 기존 포즈 | peek, cheer, laugh |
| 시범·칭찬 순간 | — | point (시범), thumbsup·clap (칭찬) |
| 놀이터 허브 (games/index.html) | 기존 그림 | stand, wave, present |

포즈 전체 목록은 MANIFEST.md 표를 볼 것. 게임 스프라이트(shared/assets/*_v2.webp, 높이 512)는 이 라이브러리에서 새로 뽑아 교체하는 게 원칙.
