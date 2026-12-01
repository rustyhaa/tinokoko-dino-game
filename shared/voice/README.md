# 번들 음성 (2026-12-01)

- 생성: ElevenLabs Sohyun (`M9gWmENQQETCivh0gUnA`), 모델 `eleven_v4`
- 정본 목록: `common/voice_lines.json` (a 단어 45 · b 음절 69 · c 자음 이름 14) + 기본 단어 사전에만 있던 6개(딸기·당근·호박·튤립·해바라기·벌) = 134개
- 연결: `manifest.json`이 글자(단어·음절·자음 글자) → 파일을 잇고, `shared/hangul.js`가 시작할 때 `H.voices`에 등록한다. 부모 녹음(IndexedDB)이 있으면 그쪽이 항상 우선한다.
- 파일명: `a01~a45` 단어, `b01~b69` 음절, `c01~c14` 자음(키는 자음 글자, 내용은 이름), `x01~x06` 추가 단어
- 추가 단어 37개 (`y01~y37`): 그림 사전(PIC_FILES) 대조로 찾은 누락분 — 공룡·고래 추가 32종 + 물고기·별·병아리·부엉이·불가사리. 매니페스트 키 총 197개
- `phrases/p01~p28`은 게임 문장 (안녕!·잘 자!·출발!·찾았다!·색깔 7개·시범 안내 16개·가나다라마바사!): `H.speak`가 문장과 똑같은 키를 먼저 찾아 재생한다
- `phrases/01~20`은 초기 안내·칭찬 문장 (미연결 보관)
- `jingle_hello.mp3`·`jingle_sleep.mp3`는 ElevenLabs Music 오르골 징글: frame.js의 홈 인사·생일·잘 시간 전자음을 대신함
