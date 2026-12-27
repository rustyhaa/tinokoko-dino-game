# 티노코코 한글 놀이터

노란 아기 공룡 **티노**와 아기 범고래 **코코**, 쌍둥이 형제와 함께 노는 웹 놀이터예요. 세 살 안팎 아이가 손가락 하나로 누르고 문지르며 글자와 소리, 그림과 바다 친구를 만나요.

**▶ [놀이터 열기](https://rustyhaa.github.io/tinokoko-dino-game/games/)** · [색칠 놀이](https://rustyhaa.github.io/tinokoko-dino-game/coloring/) · [대항해](https://rustyhaa.github.io/tinokoko-dino-game/voyage/) · [인스타그램 @tino.and.coco](https://www.instagram.com/tino.and.coco/)

![놀이터 첫 화면, 색칠 놀이, 그림그리기, 대항해](docs/readme.webp)

> **In English:** A free browser playground for toddlers, starring twin brothers Tino (a baby dinosaur) and Coco (a baby orca). It has 17 one-finger activities: Korean letters and sounds, drawing, coloring and a sea voyage. No ads, no sign-up, and it works offline after the first visit. The games speak Korean; the coloring pages need no words.

## 놀이 17가지

| | 놀이 |
|---|---|
| **글자와 소리** | 글자 까꿍 · 자음 짝꿍 · 글자 별자리 · 발자국 길 · 글자 달리기 · 실로폰 · 글자 목욕 · 첫소리 배 · 글자 정원 · 내 이름 방울 · 가나다 방울 |
| **공룡과 고래** | 그림책(공룡 23종, 고래 23종) · 만나기 |
| **그리기** | 그림그리기 · 색칠 놀이 |
| **모험** | 대항해 |
| **처음 만든 게임** | 예전 달리기 |

- **색칠 놀이:** 밑그림 24장을 완성 그림을 옆에 보면서 칠해요. 색을 고르면 연한 색부터 진한 색까지 나오고, 스포이드로 완성 그림의 색을 그대로 집을 수 있어요.
- **그림그리기:** 빈 종이나 밑그림 위에 크레용, 무지개, 도장, 페인트로 그려요. ✨를 누르면 그린 그림이 춤을 춰요.
- **대항해:** 거북배를 타고 여섯 바다를 돌며 고래와 공룡 친구 열둘을 찾아 함께 노래해요.

## 이런 점을 지켜요

- **틀려도 괜찮아요.** 점수도 시간제한도 없어요. (맨 처음 만든 '예전 달리기'만 달라요.)
- **광고, 결제, 회원가입이 없어요.** 아이 이름, 부모 목소리 녹음, 아이가 그린 그림은 쓰는 기기에만 저장돼요.
- **인터넷이 끊겨도 놀 수 있어요.** 처음 열었을 때 놀이를 기기에 모두 받아 두면 그다음부터는 인터넷 없이 열려요.

## 부모님께

**앱처럼 쓰기:** 아이폰과 아이패드는 Safari의 공유 버튼에서 '홈 화면에 추가', 안드로이드는 Chrome 메뉴에서 '앱 설치'를 누르세요.

**설정:** 놀이터 오른쪽 위 톱니를 누르면 열려요.

| 설정 | 하는 일 |
|---|---|
| 단계 | 듣고 보기, 자음 모양, 가나다 중에서 골라요 |
| 이번 주 글자 | 자음을 세 개까지 고르면 그 글자로 시작하는 단어가 자주 나와요 |
| 아빠·엄마 목소리 | 녹음해 두면 그 글자는 부모 목소리로 읽어 줘요 |
| 잘 시간 | 정한 시간이 되면 티노와 코코가 하품하고 잠들어요 |

그림은 브라우저에 저장되니, 사이트 데이터를 지우면 함께 사라져요. 간직할 그림은 저장 버튼으로 사진첩에 남겨 두세요.

## 코드를 보러 오셨다면

HTML, CSS, JavaScript로 만들었고 프레임워크는 쓰지 않았어요. 지금 서비스 중인 놀이터는 [`gh-pages` 브랜치](https://github.com/rustyhaa/tinokoko-dino-game/tree/gh-pages)에 있고, 이 `main` 브랜치에는 소개 글과 처음 만든 달리기 게임이 있어요.

```bash
git clone -b gh-pages --depth 1 https://github.com/rustyhaa/tinokoko-dino-game.git
cd tinokoko-dino-game
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/games/ 열기
```

| 폴더 | 내용 |
|---|---|
| `games/` | 놀이터 첫 화면 |
| `shared/` | 여러 놀이가 함께 쓰는 엔진, 한글 읽기, 음악, 그림, 음성 |
| `draw/` `coloring/` `voyage/` | 그림그리기, 색칠 놀이, 대항해 |
| `peekaboo/` `shapes/` `stars/` 등 | 놀이마다 폴더 하나 |
| `sw.js` | 인터넷 없이 열리게 하는 저장 목록 |
| `common/` | 놀이 화면과 저장 목록을 만드는 스크립트 |

## 권리 안내

© 2026 티노코코 (@tino.and.coco)

놀이터는 누구나 무료로 즐길 수 있어요. 티노와 코코 캐릭터, 그림, 글, 코드를 복사하거나 고쳐서 다시 쓰려면 먼저 허락을 받아 주세요. 자세한 내용은 [LICENSE](LICENSE)에 있어요.

다른 분들이 만든 것도 쓰고 있어요: 글꼴 Pretendard와 Jua(SIL OFL 1.1), 악기 소리 FluidR3 GM(MIT), 지도 Natural Earth(퍼블릭 도메인), 음성 ElevenLabs.

문의는 인스타그램 [@tino.and.coco](https://www.instagram.com/tino.and.coco/) 메시지로 보내 주세요.
