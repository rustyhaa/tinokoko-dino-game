// =====================================================================
// hangul.js — 한글 놀이터 공통 모듈 (모든 게임이 같은 파일을 씀)
//  · 단어 사전 30개 (받침 없는 쉬운 단어 위주) + 그림(코드로 그림)
//  · 자음 14개 획 데이터 (직접 만든 좌표 → 기기마다 모양이 같음, 따라 긋기 순서 그대로)
//  · 글자 그리기 + 음절 하나씩 커지며 읽기 ("나, 비. 나비!")
//  · 음성: 부모가 녹음한 목소리가 있으면 그것으로, 없으면 기기 한국어 음성
//  · 부모 설정(아이 이름·단계·이번 주 글자)과 오늘 본 글자 기록 — 이 기기 브라우저에만 저장
//  게임은 window.H 로 쓴다. 그리기 함수는 ctx 를 받아 엔진(tk.js)이 없어도 동작한다.
// =====================================================================
(function () {
'use strict';
const H = window.H = {};
const SRC = document.currentScript ? document.currentScript.src : location.href;
const SHARED = new URL('.', SRC).href;
const TAU = Math.PI * 2;
H.FONT = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic","Nanum Gothic",sans-serif';
const now = () => performance.now() / 1000;
// 아이폰 무음 스위치가 켜져 있어도 효과음(WebAudio)이 나오게: 미디어 재생으로 분류 (Safari 16.4+, 없으면 무시)
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}

// ---------- 부모 설정 ----------
// stage 1: 듣고 보기 / 2: + 자음 모양 (기본) / 3: + 가나다
const DEF = { names: ['', ''], stage: 2, focus: [], fav: ['공룡', '고래'], long: false };   // fav: 아이가 좋아하는 것 (켜 두면 관련 단어가 3배 자주)
H.cfg = () => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem('tk-hangul') || '{}')); } catch (e) { return Object.assign({}, DEF); } };
H.saveCfg = c => { try { localStorage.setItem('tk-hangul', JSON.stringify(c)); } catch (e) {} };

// ---------- 자모 ----------
const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const DOUBLE = { 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ' };
H.cho = s => { const c = (s || '').charCodeAt(0) - 0xAC00; if (!(c >= 0 && c <= 11171)) return ''; const j = CHO[Math.floor(c / 588)]; return DOUBLE[j] || j; };
H.JAMO = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
H.JAMO_NAME = { 'ㄱ': '기역', 'ㄴ': '니은', 'ㄷ': '디귿', 'ㄹ': '리을', 'ㅁ': '미음', 'ㅂ': '비읍', 'ㅅ': '시옷', 'ㅇ': '이응', 'ㅈ': '지읒', 'ㅊ': '치읓', 'ㅋ': '키읔', 'ㅌ': '티읕', 'ㅍ': '피읖', 'ㅎ': '히읗' };
H.GANA = ['가', '나', '다', '라', '마', '바', '사'];
const EASY = ['ㄱ', 'ㄴ', 'ㅁ', 'ㅇ'], BASIC = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ'];
// 지금 단계에서 쓰는 자음 묶음 (이번 주 글자는 항상 포함)
H.jamoSet = () => { const c = H.cfg(); const base = c.stage <= 1 ? EASY : c.stage === 2 ? BASIC : H.JAMO; return Array.from(new Set([...(c.focus || []), ...base])); };
// 자음 n개 고르기: 이번 주 글자를 먼저
H.pickJamo = n => { const c = H.cfg(), f = (c.focus || []).slice(), rest = shuffle(H.jamoSet().filter(j => !f.includes(j))); return shuffle(f.concat(rest)).sort((a, b) => (f.includes(b) ? 1 : 0) - (f.includes(a) ? 1 : 0)).slice(0, n); };

// 획 데이터: 0~1 상자 안 좌표, 획 순서대로. closed=true 는 동그라미(ㅇ)
const C = (cx, cy, r, n = 12) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 - i * TAU / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
H.STROKES = {
  'ㄱ': [[[.15, .18], [.82, .18], [.82, .86]]],
  'ㄴ': [[[.2, .14], [.2, .82], [.86, .82]]],
  'ㄷ': [[[.18, .18], [.82, .18]], [[.18, .18], [.18, .82], [.86, .82]]],
  'ㄹ': [[[.18, .15], [.8, .15], [.8, .48]], [[.2, .48], [.8, .48]], [[.2, .48], [.2, .85], [.86, .85]]],
  'ㅁ': [[[.2, .18], [.2, .85]], [[.2, .18], [.82, .18], [.82, .85]], [[.2, .85], [.82, .85]]],
  'ㅂ': [[[.22, .14], [.22, .86]], [[.78, .14], [.78, .86]], [[.22, .48], [.78, .48]], [[.22, .86], [.78, .86]]],
  'ㅅ': [[[.5, .14], [.14, .86]], [[.5, .42], [.86, .86]]],
  'ㅇ': [Object.assign(C(.5, .52, .34), { closed: true })],
  'ㅈ': [[[.16, .18], [.84, .18]], [[.5, .18], [.14, .86]], [[.5, .46], [.86, .86]]],
  'ㅊ': [[[.5, .04], [.5, .15]], [[.16, .25], [.84, .25]], [[.5, .25], [.14, .9]], [[.5, .5], [.86, .9]]],
  'ㅋ': [[[.15, .18], [.82, .18], [.82, .86]], [[.2, .5], [.8, .5]]],
  'ㅌ': [[[.2, .18], [.82, .18]], [[.2, .5], [.8, .5]], [[.2, .18], [.2, .84], [.86, .84]]],
  'ㅍ': [[[.14, .18], [.86, .18]], [[.36, .18], [.36, .82]], [[.64, .18], [.64, .82]], [[.14, .82], [.86, .82]]],
  'ㅎ': [[[.5, .03], [.5, .13]], [[.16, .23], [.84, .23]], [Object.assign(C(.5, .6, .26), { closed: true })][0]],
};
// 별자리용: 긴 선분 사이에 점을 채운 획 목록 [{pts, closed}]
H.starPoints = j => H.STROKES[j].map(s => {
  if (s.closed) return { pts: s.filter((_, i) => i % 2 === 0), closed: true };   // 동그라미는 점 6개
  const out = [s[0]];
  for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3)); for (let q = 1; q <= k; q++) out.push([a[0] + (b[0] - a[0]) * q / k, a[1] + (b[1] - a[1]) * q / k]); }
  return { pts: out, closed: false };
});
// 자음 그리기: 가운데 (x,y), 상자 크기 size. color 생략 시 칠하지 않음
H.drawJamo = (ctx, j, x, y, size, color, width = 0.17) => {
  ctx.save(); ctx.translate(x - size / 2, y - size / 2);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = size * width; ctx.strokeStyle = color;
  H.STROKES[j].forEach(s => { ctx.beginPath(); s.forEach((p, i) => i ? ctx.lineTo(p[0] * size, p[1] * size) : ctx.moveTo(p[0] * size, p[1] * size)); if (s.closed) ctx.closePath(); ctx.stroke(); });
  ctx.restore();
};

// ---------- 단어 사전 ----------
// cat: name 이름 / animal 동물 / food 먹을 것 / thing 물건·자연. 받침 없는 단어 위주
H.WORDS = [
  ['티노', 'name'], ['코코', 'name'], ['엄마', 'name'], ['아빠', 'name'],
  ['나비', 'animal'], ['토끼', 'animal'], ['개구리', 'animal'], ['해파리', 'animal'], ['게', 'animal'],
  ['오리', 'animal'], ['하마', 'animal'], ['고래', 'animal'], ['사자', 'animal'], ['거미', 'animal'],
  ['공룡', 'animal'],
  // 공룡 7종·고래 7종 (좋아하는 것 '공룡'·'고래'를 켜면 자주 나옴). 이름이 길어 글자 칸이 좁은 곳은 자동으로 작게 씀
  ['티라노사우루스', 'animal'], ['트리케라톱스', 'animal'], ['스테고사우루스', 'animal'], ['브라키오사우루스', 'animal'],
  ['안킬로사우루스', 'animal'], ['스피노사우루스', 'animal'], ['프테라노돈', 'animal'],
  ['혹등고래', 'animal'], ['대왕고래', 'animal'], ['범고래', 'animal'], ['향유고래', 'animal'], ['돌고래', 'animal'], ['벨루가', 'animal'], ['일각고래', 'animal'],
  ['사과', 'food'], ['바나나', 'food'], ['포도', 'food'], ['우유', 'food'], ['토마토', 'food'], ['오이', 'food'], ['피자', 'food'], ['치즈', 'food'], ['도토리', 'food'],
  ['딸기', 'food'], ['당근', 'food'], ['호박', 'food'], ['튤립', 'thing'], ['해바라기', 'thing'], ['벌', 'animal'],   // 글자 정원 그림 (sheet8)
  ['모자', 'thing'], ['바지', 'thing'], ['나무', 'thing'], ['해', 'thing'], ['기차', 'thing'], ['라디오', 'thing'], ['지구', 'thing'],
].map(([w, cat]) => ({ w, cat, syl: [...w], cho: H.cho(w) }));
// 좋아하는 것: 공룡·고래 묶음
H.DINOS = ['티라노사우루스', '트리케라톱스', '스테고사우루스', '브라키오사우루스', '안킬로사우루스', '스피노사우루스', '프테라노돈'];
H.WHALES = ['혹등고래', '대왕고래', '범고래', '향유고래', '돌고래', '벨루가', '일각고래'];
// 새 공룡 16·고래 16 (art/sheets/sheet6·7.png). 그림이 들어온 것만 아래 PIC_FILES 뒤에서 단어·묶음에 더함
const MORE_DINOS = ['파키케팔로사우루스', '파라사우롤로푸스', '벨로키랍토르', '디플로도쿠스', '이구아노돈', '알로사우루스', '모사사우루스', '플레시오사우루스',
  '카르노타우루스', '딜로포사우루스', '갈리미무스', '마이아사우라', '프시타코사우루스', '케찰코아틀루스', '아마르가사우루스', '테리지노사우루스'];   // sheet7
const MORE_WHALES = ['밍크고래', '귀신고래', '북극고래', '참고래', '상괭이', '들쇠고래', '분홍돌고래', '남방큰돌고래',
  '참돌고래', '낫돌고래', '고추돌고래', '쇠돌고래', '바키타', '꼬마향유고래', '민부리고래', '북방긴수염고래'];   // sheet7
H.FAV = { '공룡': ['공룡'].concat(H.DINOS), '고래': ['고래'].concat(H.WHALES) };
H.favWords = () => (H.cfg().fav || []).flatMap(k => H.FAV[k] || []);
H.likes = k => (H.cfg().fav || []).includes(k);
// 아이 이름(부모가 넣은 것)도 단어로
H.words = () => {
  const names = (H.cfg().names || []).map(s => (s || '').trim()).filter(Boolean).slice(0, 2);
  return names.map(w => ({ w, cat: 'name', syl: [...w], cho: H.cho(w), child: true })).concat(H.WORDS);
};
H.word = w => H.words().find(o => o.w === w) || { w, cat: 'thing', syl: [...w], cho: H.cho(w) };
// ---------- 쉬운 단어 먼저 ----------
// 글자를 배우는 놀이는 짧은 단어만 냄. 1단계: 두 글자까지·받침 없음 / 2·3단계: 세 글자까지. 아이 이름과 공룡·고래는 늘 나옴.
//  긴 공룡·고래 이름은 그림책(book)·만나기(meet)에서. 부모가 '긴 이름도 섞기'(cfg.long)를 켜면 예전처럼 전부 나옴
const hasBatchim = c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k <= 11171 && k % 28 > 0; };
H.isEasy = w => {
  const c = H.cfg(); if (c.long || w === '공룡' || w === '고래' || (c.names || []).includes(w)) return true;
  return c.stage <= 1 ? [...w].length <= 2 && ![...w].some(hasBatchim) : [...w].length <= 3;
};
// 낱글자 음성 파일이 있는 음절 (build_games.py 가 manifest.json 에서 써 넣음). 글자를 하나씩 읽는 놀이가 목소리를 섞지 않게
const VOICED = new Set(/*SYL*/["가", "각", "갈", "개", "거", "게", "고", "공", "과", "괭", "구", "귀", "극", "근", "기", "긴", "꼬", "끼", "나", "남", "낫", "노", "다", "당", "대", "도", "돈", "돌", "들", "등", "디", "딜", "딸", "라", "랍", "래", "레", "로", "롤", "룡", "루", "르", "리", "립", "마", "모", "무", "미", "민", "밍", "바", "박", "방", "벌", "범", "벨", "별", "부", "북", "분", "브", "비", "빠", "사", "상", "쇠", "수", "스", "시", "신", "아", "안", "알", "엄", "염", "오", "왕", "우", "유", "이", "일", "자", "즈", "지", "차", "찰", "참", "추", "치", "카", "케", "코", "쿠", "크", "큰", "키", "킬", "타", "테", "토", "톱", "튤", "트", "틀", "티", "파", "팔", "포", "푸", "프", "플", "피", "하", "해", "향", "호", "혹", "홍"]/*ENDSYL*/);
H.isVoiced = w => (H.cfg().names || []).includes(w) || [...w].every(c => VOICED.has(c) || H.voices.has(c));
// 이번 주 단어: 고른 자음으로 시작하는 쉬운 단어 최대 5개. 한 주 동안 같은 단어가 여러 놀이에 되풀이되고, 주가 바뀌면 새로 섞임
H.weekWords = () => {
  const f = H.cfg().focus || []; if (!f.length) return [];
  const wk = Math.floor((Date.now() / 864e5 + 3) / 7), hash = s => [...(s + wk)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const by = f.map(j => H.words().filter(x => x.cho === j && x.cat !== 'name' && H.isEasy(x.w) && H.hasPic(x.w)).map(x => x.w).sort((a, b) => hash(a) - hash(b)));
  const out = [];
  for (let i = 0; i < 5; i++) by.forEach(l => { if (l[i] && out.length < 5) out.push(l[i]); });   // 자음마다 돌아가며 하나씩
  return out;
};
// 단어 n개 고르기: 절반쯤은 이번 주 단어, 나머지는 섞어서 (아이 이름 2배, 좋아하는 것 3배)
//  o.voiced: 낱글자 음성이 다 있는 단어만 / o.treat: 긴 이름 공룡·고래를 한 친구만 끼워 줌 (그림이 주인공인 놀이용)
H.pick = (n, o = {}) => {
  const f = H.cfg().focus || [], fav = H.favWords(), wk = H.weekWords();
  const fit = x => (!o.cat || [].concat(o.cat).includes(x.cat)) && !(o.exclude || []).includes(x.w) && (!o.pic || H.hasPic(x.w));
  const all = H.words().filter(fit);
  let pool = all.filter(x => H.isEasy(x.w) && (!o.voiced || H.isVoiced(x.w)));
  if (pool.length < n) pool = all.slice();   // 모자라면 예전처럼 전부에서
  const out = []; let quota = Math.ceil(n / 2);
  while (out.length < n && pool.length) {
    const wp = quota > 0 && Math.random() < 0.6 ? pool.filter(x => wk.includes(x.w)) : [];
    const from = wp.length ? wp : pool; if (wp.length) quota--;
    const wts = from.map(x => (f.includes(x.cho) ? 3 : 1) * (x.child ? 2 : 1) * (fav.includes(x.w) ? 3 : 1));
    let r = Math.random() * wts.reduce((a, b) => a + b, 0), i = 0;
    while (i < wts.length - 1 && r > wts[i]) r -= wts[i++];
    const got = from[i]; out.push(got); pool = pool.filter(x => x !== got);
  }
  if (o.treat && out.length > 1) { const long = all.filter(x => fav.includes(x.w) && !H.isEasy(x.w)); if (long.length) out[out.length - 1] = long[(Math.random() * long.length) | 0]; }
  H.preload(out); return out;
};
// 자음의 보기 단어: 쉬운 것 먼저, 그중 좋아하는 것(공룡·고래) 먼저
H.example = j => {
  const fav = H.favWords(), score = x => (H.isEasy(x.w) ? 2 : 0) + (fav.includes(x.w) ? 1 : 0), all = H.WORDS.filter(x => x.cho === j);
  const c = all.filter(x => x.cat !== 'name').sort((a, b) => score(b) - score(a));
  return (c.length ? c : all)[0] || { w: '', syl: [] };
};
// 친구 그림 종류 → 이름
H.FRIEND_NAME = { crab: '게', fish: '물고기', starfish: '불가사리', jelly: '해파리', bunny: '토끼', frog: '개구리', chick: '병아리', butterfly: '나비', owl: '부엉이', skystar: '별' };

// ---------- 그림 (밑변 가운데가 원점, 키 h) ----------
const IMG = {};
['tino_stand_v2', 'coco_stand_v2'].forEach(n => { const im = new Image(); im.src = SHARED + 'assets/' + n + '.webp'; IMG[n] = im; });
function sprite(ctx, n, h) { const im = IMG[n]; if (!im.complete || !im.naturalWidth) return; const w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, -w / 2, -h, w, h); }
const PICS = {};
const P = (names, fn) => names.split(' ').forEach(n => PICS[n] = fn);
// 손그림 일러스트 (art/ 시트에서 잘라 build_games.py 가 shared/pics/ 에 넣음). 있으면 코드 그림 대신 이것
const PIC_FILES = /*PICS*/["갈리미무스", "개구리", "거미", "게", "고래", "고추돌고래", "공룡", "귀신고래", "기차", "꼬마향유고래", "나무", "나비", "남방큰돌고래", "낫돌고래", "당근", "대왕고래", "도토리", "돌고래", "들쇠고래", "디플로도쿠스", "딜로포사우루스", "딸기", "라디오", "마이아사우라", "모사사우루스", "모자", "물고기", "민부리고래", "밍크고래", "바나나", "바지", "바키타", "벌", "범고래", "벨로키랍토르", "벨루가", "별", "병아리", "부엉이", "북극고래", "북방긴수염고래", "분홍돌고래", "불가사리", "브라키오사우루스", "사과", "사자", "상괭이", "쇠돌고래", "스테고사우루스", "스피노사우루스", "아마르가사우루스", "아빠", "안킬로사우루스", "알로사우루스", "엄마", "오리", "오이", "우유", "이구아노돈", "일각고래", "지구", "참고래", "참돌고래", "치즈", "카르노타우루스", "케찰코아틀루스", "테리지노사우루스", "토끼", "토마토", "튤립", "트리케라톱스", "티라노사우루스", "파라사우롤로푸스", "파키케팔로사우루스", "포도", "프시타코사우루스", "프테라노돈", "플레시오사우루스", "피자", "하마", "해", "해바라기", "해파리", "향유고래", "호박", "혹등고래"]/*END*/;
const PIMG = {};
const PSET = new Set(PIC_FILES);   // 그림은 처음 쓰일 때 받음 (게임 하나 열 때 98장을 한꺼번에 받지 않게). 단어를 고를 때 미리 부름
const pload = n => { if (!PSET.has(n) || PIMG[n]) return PIMG[n]; const im = new Image(); im.decoding = 'async'; im.src = SHARED + 'pics/' + encodeURIComponent(n) + '.webp'; return PIMG[n] = im; };
H.preload = ws => [].concat(ws).forEach(w => pload(w && w.w || w));
[[MORE_DINOS, H.DINOS, '공룡'], [MORE_WHALES, H.WHALES, '고래']].forEach(([more, list, k]) => more.filter(n => PIC_FILES.includes(n) && !list.includes(n)).forEach(w => {
  list.push(w); H.FAV[k].push(w); H.WORDS.push({ w, cat: 'animal', syl: [...w], cho: H.cho(w) });
}));
H.picImg = w => { const im = pload(w); return im && im.complete && im.naturalWidth ? im : null; };
H.hasPic = w => !!PICS[w] || PSET.has(w);
// 배경 그림 (shared/pics/bg_*.webp): 처음 부를 때 읽음. 사각형 (x,y,w,h)를 빈틈없이 채우게 잘라 그림
//  ax, ay: 잘릴 때 어느 쪽을 남길지 (0 왼쪽/위 … 1 오른쪽/아래). 그렸으면 그림 좌표→화면 좌표 함수 반환, 아직 없으면 null
const BG = {};
H.bgFit = (name, x, y, w, h, ax = 0.5, ay = 0.5) => {
  let im = BG[name];
  if (!im) { im = BG[name] = new Image(); im.src = SHARED + 'pics/' + name + '.webp'; }
  if (!im.complete || !im.naturalWidth) return null;
  const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k;
  const dx = x + (w - dw) * ax, dy = y + (h - dh) * ay;
  return { im, dx, dy, dw, dh, pt: (u, v) => ({ x: dx + u * dw, y: dy + v * dh }) };
};
// 필요할 때만 읽는 그림 (까꿍 물건 o_rock 등): 다 읽혔으면 Image, 아니면 null
H.lazyImg = name => { let im = BG[name]; if (!im) { im = BG[name] = new Image(); im.src = SHARED + 'pics/' + name + '.webp'; } return im.complete && im.naturalWidth ? im : null; };
// 손그림 물건(o_…): 밑변 가운데 (x,yb), 키 h (폭이 maxW 를 넘으면 줄임). 아직 안 읽혔으면 false → 게임이 코드 그림으로
H.drawObj = (ctx, name, x, yb, h, maxW = 1e9) => {
  const im = H.lazyImg(name); if (!im) return false;
  let dh = h, dw = h * im.naturalWidth / im.naturalHeight; if (dw > maxW) { dh *= maxW / dw; dw = maxW; }
  ctx.drawImage(im, x - dw / 2, yb - dh, dw, dh); return true;
};
H.drawBg = (ctx, name, x, y, w, h, ax, ay) => {
  const f = H.bgFit(name, x, y, w, h, ax, ay); if (!f) return null;
  ctx.drawImage(f.im, f.dx, f.dy, f.dw, f.dh); return f;
};
H.drawPic = (ctx, w, h) => {
  const im = H.picImg(w);
  if (!im && PSET.has(w)) return;   // 손그림을 받는 중: 코드 그림이 잠깐 비쳤다 바뀌지 않게 비워 둠
  if (im) {   // 키 h 상자 안에 맞춤 (가로로 긴 고래는 폭 1.5h 까지), 밑변 가운데가 원점
    const k = Math.min(h / im.naturalHeight, h * 1.5 / im.naturalWidth), dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    ctx.drawImage(im, -dw / 2, -dh, dw, dh); return;
  }
  const f = PICS[w] || PICS['*'];
  const s = h / 2, T = now();
  const ell = (x, y, rx, ry, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(rx, .01), Math.max(ry, .01), rot, 0, TAU); };
  const fill = (c) => { ctx.fillStyle = c; ctx.fill(); };
  const eyes = (dx, y, r = s * .1) => { for (const sd of [-1, 1]) { ell(sd * dx, y, r, r * 1.1); fill('#fff'); ell(sd * dx, y + r * .1, r * .55, r * .6); fill('#222'); } };
  const smile = (y, w2) => { ctx.beginPath(); ctx.arc(0, y - w2 * .4, w2, .2 * Math.PI, .8 * Math.PI); ctx.strokeStyle = '#4a2a2a'; ctx.lineWidth = s * .06; ctx.lineCap = 'round'; ctx.stroke(); };
  const star = (x, y, r, c, rot = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); fill(c); ctx.restore(); };
  ctx.save(); f({ ctx, s, h, T, w, ell, fill, eyes, smile, star }); ctx.restore();
};
P('티노', ({ ctx, h }) => sprite(ctx, 'tino_stand_v2', h));
P('코코', ({ ctx, h }) => sprite(ctx, 'coco_stand_v2', h));
P('엄마 아빠', o => { const { ctx, s, ell, fill, eyes, smile } = o, mom = o.w === '엄마';
  ell(0, -s * .45, s * .75, s * .45); fill(mom ? '#ff9fb8' : '#7fb8ff');                 // 옷
  if (mom) { ell(0, -s * 1.3, s * .72, s * .72); fill('#5a3d2b'); }                       // 긴 머리
  ell(0, -s * 1.25, s * .58, s * .6); fill('#ffd9b8'); eyes(s * .22, -s * 1.3, s * .09); smile(-s * 1.05, s * .14);
  if (!mom) { ctx.beginPath(); ctx.arc(0, -s * 1.3, s * .62, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = s * .2; ctx.strokeStyle = '#3a2a20'; ctx.stroke();
    ctx.strokeStyle = '#333'; ctx.lineWidth = s * .05; for (const sd of [-1, 1]) { ell(sd * s * .22, -s * 1.3, s * .15, s * .13); ctx.stroke(); } } });
P('나비', ({ ctx, s, T, ell, fill, eyes }) => { const f = .7 + .3 * Math.abs(Math.sin(T * 9)); for (const sd of [-1, 1]) { ell(sd * s * .5 * f, -s * 1.25, s * .5 * f, s * .45); fill(sd < 0 ? '#ff8fd0' : '#8fb8ff'); ell(sd * s * .4 * f, -s * .65, s * .35 * f, s * .3); ctx.fill(); } ell(0, -s, s * .1, s * .6); fill('#5a3d2b'); eyes(s * .06, -s * 1.5, s * .06); });
P('토끼', ({ s, ell, fill, eyes, smile }) => { for (const sd of [-1, 1]) { ell(sd * s * .28, -s * 1.75, s * .18, s * .5, sd * .15); fill('#fff'); ell(sd * s * .28, -s * 1.75, s * .08, s * .35, sd * .15); fill('#ffc0cf'); } ell(0, -s * .9, s * .65, s * .6); fill('#fff'); eyes(s * .25, -s, s * .1); ell(0, -s * .8, s * .07, s * .05); fill('#ff8fa3'); smile(-s * .65, s * .12); });
P('개구리', ({ ctx, s, ell, fill, eyes }) => { for (const sd of [-1, 1]) { ell(sd * s * .4, -s * 1.35, s * .28, s * .28); fill('#5fc46a'); } ell(0, -s * .75, s * .85, s * .6); fill('#5fc46a'); eyes(s * .4, -s * 1.35, s * .15); ctx.beginPath(); ctx.arc(0, -s * .85, s * .45, .15 * Math.PI, .85 * Math.PI); ctx.strokeStyle = '#2f7a3a'; ctx.lineWidth = s * .07; ctx.stroke(); });
P('해파리', ({ ctx, s, T, fill, eyes, smile }) => { ctx.strokeStyle = 'rgba(190,140,255,.9)'; ctx.lineWidth = s * .12; ctx.lineCap = 'round'; for (let k = -1.5; k <= 1.5; k++) { ctx.beginPath(); ctx.moveTo(k * s * .3, -s * .8); ctx.quadraticCurveTo(k * s * .3 + Math.sin(T * 6 + k) * s * .25, -s * .4, k * s * .3, 0); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, -s * .8, s * .75, Math.PI, TAU); ctx.closePath(); fill('rgba(205,160,255,.95)'); eyes(s * .25, -s * 1.15, s * .1); smile(-s * .95, s * .12); });
P('게', ({ ctx, s, ell, fill, eyes, smile }) => { ctx.strokeStyle = '#d9483b'; ctx.lineWidth = s * .12; ctx.lineCap = 'round'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * s * .5, -s * .9); ctx.lineTo(sd * s * .9, -s * 1.5); ctx.stroke(); ell(sd * s * .95, -s * 1.65, s * .3, s * .22, sd * .6); fill('#ef5a4c'); } ell(0, -s * .7, s * .85, s * .6); fill('#ef5a4c'); eyes(s * .32, -s * .85); smile(-s * .45, s * .2); });
P('오리', ({ ctx, s, ell, fill, eyes }) => { ell(0, -s * .55, s * .8, s * .5); fill('#ffd84a'); ell(-s * .35, -s * 1.25, s * .45, s * .45); fill('#ffd84a'); ctx.beginPath(); ctx.moveTo(-s * .75, -s * 1.25); ctx.lineTo(-s * 1.15, -s * 1.12); ctx.lineTo(-s * .75, -s * 1.02); fill('#ff9a3c'); ell(-s * .45, -s * 1.35, s * .08, s * .09); fill('#222'); ell(s * .5, -s * .7, s * .3, s * .18, -.4); fill('#f2c230'); });
P('하마', ({ s, ell, fill, eyes }) => { ell(0, -s * .55, s * .9, s * .55); fill('#a99bd6'); ell(0, -s * 1.15, s * .7, s * .55); fill('#b8abe3'); ell(0, -s * .95, s * .6, s * .35); fill('#c9bff0'); for (const sd of [-1, 1]) { ell(sd * s * .2, -s * .95, s * .07, s * .09); fill('#6d5fa0'); ell(sd * s * .5, -s * 1.62, s * .14, s * .12); fill('#a99bd6'); } eyes(s * .28, -s * 1.38, s * .1); });
P('고래', ({ ctx, s, T, ell, fill, eyes, smile }) => { ctx.beginPath(); ctx.moveTo(s * .7, -s * .7); ctx.quadraticCurveTo(s * 1.1, -s * 1.1 - Math.sin(T * 3) * s * .1, s * 1.15, -s * 1.3); ctx.lineTo(s * .95, -s * .75); fill('#4a86d9'); ell(-s * .1, -s * .7, s * .9, s * .6); fill('#5b9bf0'); ell(-s * .2, -s * .5, s * .6, s * .3); fill('#cfe4ff'); eyes(s * .2, -s * .85, s * .09); smile(-s * .55, s * .14); for (let k = -1; k <= 1; k++) { ell(-s * .4 + k * s * .12, -s * 1.5 - Math.abs(k) * s * .1, s * .06, s * .12); fill('#9fd0ff'); } });
P('사자', ({ s, ell, fill, eyes, smile }) => { for (let k = 0; k < 12; k++) { const a = k * TAU / 12; ell(Math.cos(a) * s * .62, -s * 1.05 + Math.sin(a) * s * .62, s * .3, s * .3); fill('#d9822b'); } ell(0, -s * 1.05, s * .6, s * .6); fill('#ffc85a'); eyes(s * .22, -s * 1.15, s * .09); ell(0, -s * .95, s * .1, s * .07); fill('#7a4a20'); smile(-s * .78, s * .14); ell(0, -s * .2, s * .5, s * .25); fill('#ffc85a'); });
P('거미', ({ ctx, s, ell, fill, eyes, smile }) => { ctx.strokeStyle = '#333'; ctx.lineWidth = s * .08; ctx.lineCap = 'round'; for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sd * s * .4, -s * .9 + k * s * .15); ctx.quadraticCurveTo(sd * s * 1.0, -s * 1.3 + k * s * .3, sd * s * 1.1, -s * .2 + k * s * .1); ctx.stroke(); } ell(0, -s * .85, s * .55, s * .55); fill('#555'); eyes(s * .2, -s * .95, s * .12); smile(-s * .65, s * .14); });
P('사과', ({ ctx, s, ell, fill, eyes }) => { ctx.fillStyle = '#8a5a33'; ctx.fillRect(-s * .05, -s * 1.85, s * .1, s * .35); ell(s * .25, -s * 1.75, s * .25, s * .12, -.5); fill('#5fbf5a'); ell(-s * .33, -s * .85, s * .58, s * .7); fill('#ff5a5f'); ell(s * .33, -s * .85, s * .58, s * .7); fill('#ff5a5f'); eyes(s * .2, -s * .9, s * .08); });
P('바나나', ({ ctx, s, fill }) => { ctx.beginPath(); ctx.moveTo(-s * .9, -s * 1.3); ctx.quadraticCurveTo(-s * .5, -s * .1, s * .9, -s * .5); ctx.quadraticCurveTo(-s * .2, -s * .45, -s * .7, -s * 1.4); ctx.closePath(); fill('#ffd84a'); ctx.fillStyle = '#7a5a20'; ctx.fillRect(-s * .95, -s * 1.5, s * .15, s * .2); });
P('포도', ({ ctx, s, ell, fill }) => { [[0, -1.3], [-.3, -1.3], [.3, -1.3], [-.15, -1], [.15, -1], [-.45, -1], [.45, -1], [0, -.7], [-.3, -.7], [.3, -.7], [0, -.4]].forEach(([x, y]) => { ell(x * s, y * s, s * .2, s * .2); fill('#8a5ad9'); }); ctx.fillStyle = '#6b8a3a'; ctx.fillRect(-s * .04, -s * 1.75, s * .08, s * .3); ell(s * .25, -s * 1.65, s * .22, s * .1, -.3); fill('#5fbf5a'); });
P('우유', ({ ctx, s, fill }) => { ctx.fillStyle = '#fff'; ctx.fillRect(-s * .5, -s * 1.5, s * 1.0, s * 1.5); ctx.strokeStyle = '#9ac4f0'; ctx.lineWidth = s * .05; ctx.strokeRect(-s * .5, -s * 1.5, s * 1.0, s * 1.5); ctx.beginPath(); ctx.moveTo(-s * .5, -s * 1.5); ctx.lineTo(0, -s * 1.95); ctx.lineTo(s * .5, -s * 1.5); ctx.closePath(); fill('#cfe4ff'); ctx.stroke(); ctx.fillStyle = '#5b9bf0'; ctx.fillRect(-s * .5, -s * .9, s * 1.0, s * .3); });
P('토마토', ({ s, ell, fill, star, eyes }) => { ell(0, -s * .75, s * .8, s * .72); fill('#ff4b3e'); star(0, -s * 1.42, s * .32, '#3f9a45'); eyes(s * .22, -s * .8, s * .08); });
P('오이', ({ ctx, s, fill, ell }) => { ctx.save(); ctx.rotate(-.5); ell(0, -s * .8, s * .35, s * 1.0); fill('#4fae55'); for (let k = 0; k < 5; k++) { ell(0, -s * 1.5 + k * s * .35, s * .05, s * .05); fill('#c9f0b8'); } ctx.restore(); });
P('피자', ({ ctx, s, ell, fill }) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-s * .8, -s * 1.7); ctx.quadraticCurveTo(0, -s * 2.0, s * .8, -s * 1.7); ctx.closePath(); fill('#ffd36b'); ctx.beginPath(); ctx.moveTo(-s * .8, -s * 1.7); ctx.quadraticCurveTo(0, -s * 2.0, s * .8, -s * 1.7); ctx.lineWidth = s * .18; ctx.strokeStyle = '#d9934a'; ctx.stroke(); [[-.2, -1.3], [.2, -1.1], [0, -.7], [-.25, -.85]].forEach(([x, y]) => { ell(x * s, y * s, s * .12, s * .12); fill('#ff5a5f'); }); });
P('치즈', ({ ctx, s, ell, fill }) => { ctx.beginPath(); ctx.moveTo(-s * .9, 0); ctx.lineTo(s * .9, 0); ctx.lineTo(s * .9, -s * .9); ctx.lineTo(-s * .9, -s * .5); ctx.closePath(); fill('#ffd84a'); ctx.beginPath(); ctx.moveTo(-s * .9, -s * .5); ctx.lineTo(s * .9, -s * .9); ctx.lineTo(s * .2, -s * 1.3); ctx.closePath(); fill('#ffe680'); [[-.4, -.25], [.3, -.4], [.6, -.15]].forEach(([x, y]) => { ell(x * s, y * s, s * .12, s * .1); fill('#e8b820'); }); });
P('도토리', ({ ctx, s, ell, fill }) => { ell(0, -s * .7, s * .55, s * .7); fill('#c98a4a'); ctx.beginPath(); ctx.ellipse(0, -s * 1.15, s * .62, s * .38, 0, Math.PI, TAU); ctx.closePath(); fill('#8a5a33'); ctx.fillStyle = '#5a3d2b'; ctx.fillRect(-s * .05, -s * 1.7, s * .1, s * .25); });
P('모자', ({ ctx, s, ell, fill }) => { ell(0, -s * .25, s * .95, s * .22); fill('#e9644f'); ctx.beginPath(); ctx.ellipse(0, -s * .3, s * .58, s * .75, 0, Math.PI, TAU); ctx.closePath(); fill('#ff7a62'); ctx.fillStyle = '#ffd84a'; ctx.fillRect(-s * .58, -s * .55, s * 1.16, s * .18); });
P('바지', ({ ctx, s, fill }) => { ctx.beginPath(); ctx.moveTo(-s * .65, -s * 1.8); ctx.lineTo(s * .65, -s * 1.8); ctx.lineTo(s * .75, 0); ctx.lineTo(s * .12, 0); ctx.lineTo(0, -s * 1.1); ctx.lineTo(-s * .12, 0); ctx.lineTo(-s * .75, 0); ctx.closePath(); fill('#3d7fb8'); ctx.fillStyle = '#2f6496'; ctx.fillRect(-s * .65, -s * 1.8, s * 1.3, s * .2); });
P('나무', ({ ctx, s, ell, fill }) => { ctx.fillStyle = '#9c6b42'; ctx.fillRect(-s * .15, -s * .9, s * .3, s * .9); ell(0, -s * 1.3, s * .8, s * .7); fill('#4fae55'); [[-.3, -1.4], [.3, -1.2], [0, -1.65]].forEach(([x, y]) => { ell(x * s, y * s, s * .09, s * .09); fill('#ff5a5f'); }); });
P('해', ({ ctx, s, T, ell, fill, eyes }) => { for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + T * .5; ctx.save(); ctx.translate(0, -s); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(s * .6, -s * .15); ctx.lineTo(s * .95, 0); ctx.lineTo(s * .6, s * .15); ctx.closePath(); fill('#ff9f43'); ctx.restore(); } ell(0, -s, s * .6, s * .6); fill('#ffd84a'); eyes(s * .2, -s * 1.05, s * .08); });
P('기차', ({ ctx, s, ell, fill }) => { ctx.fillStyle = '#e9504f'; ctx.fillRect(-s * .95, -s * 1.1, s * 1.3, s * .8); ctx.fillStyle = '#3aa7ff'; ctx.fillRect(s * .35, -s * .9, s * .6, s * .6); ctx.fillStyle = '#333'; ctx.fillRect(-s * .7, -s * 1.55, s * .3, s * .45); ctx.fillStyle = '#d8f1ff'; ctx.fillRect(-s * .55, -s * .95, s * .45, s * .3); for (const x of [-.6, 0, .6]) { ell(x * s, -s * .22, s * .22, s * .22); fill('#444'); } ell(-s * .55, -s * 1.75, s * .15, s * .1); fill('rgba(200,200,200,.8)'); });
P('라디오', ({ ctx, s, ell, fill }) => { ctx.fillStyle = '#f0a04b'; ctx.fillRect(-s * .9, -s * 1.3, s * 1.8, s * 1.1); ell(-s * .35, -s * .75, s * .35, s * .35); fill('#6b4a2a'); ctx.fillStyle = '#fff3d6'; ctx.fillRect(s * .1, -s * 1.1, s * .6, s * .35); ell(s * .4, -s * .5, s * .1, s * .1); fill('#6b4a2a'); ctx.strokeStyle = '#555'; ctx.lineWidth = s * .05; ctx.beginPath(); ctx.moveTo(s * .5, -s * 1.3); ctx.lineTo(s * .8, -s * 1.85); ctx.stroke(); });
P('지구', ({ ctx, s, ell, fill, eyes, smile }) => { ell(0, -s, s * .85, s * .85); fill('#4aa3e8'); ell(-s * .3, -s * 1.3, s * .32, s * .2, .4); fill('#5fbf5a'); ell(s * .35, -s * .7, s * .3, s * .22, -.3); fill('#5fbf5a'); ell(-s * .2, -s * .55, s * .2, s * .12); fill('#5fbf5a'); eyes(s * .25, -s * 1.05, s * .08); smile(-s * .8, s * .14); });
P('공룡', ({ ctx, s, T, ell, fill, eyes, smile }) => {   // 목이 긴 아기 공룡
  ctx.beginPath(); ctx.moveTo(-s * .5, -s * .55); ctx.quadraticCurveTo(-s * 1.2, -s * .5, -s * 1.15, -s * .15); ctx.quadraticCurveTo(-s * .8, -s * .35, -s * .4, -s * .3); fill('#7cc576');
  for (const x of [-.45, -.15, .2, .45]) { ctx.fillStyle = '#6ab364'; ctx.fillRect(x * s - s * .1, -s * .45, s * .2, s * .45); }
  ell(0, -s * .6, s * .65, s * .4); fill('#7cc576');
  ctx.beginPath(); ctx.moveTo(s * .3, -s * .8); ctx.quadraticCurveTo(s * .55 + Math.sin(T * 2) * s * .03, -s * 1.4, s * .5, -s * 1.7); ctx.lineWidth = s * .28; ctx.lineCap = 'round'; ctx.strokeStyle = '#7cc576'; ctx.stroke();
  ell(s * .62, -s * 1.78, s * .3, s * .22, -.2); fill('#7cc576'); ell(s * .7, -s * 1.83, s * .06, s * .07); fill('#222'); ell(s * .72, -s * 1.85, s * .02, s * .02); fill('#fff');
  ctx.beginPath(); ctx.arc(s * .78, -s * 1.74, s * .1, .1 * Math.PI, .7 * Math.PI); ctx.strokeStyle = '#2f6a2f'; ctx.lineWidth = s * .04; ctx.stroke();
  for (const [x, y] of [[-.2, -.75], [.15, -.82], [-.35, -.55], [.3, -.55]]) { ell(x * s, y * s, s * .07, s * .07); fill('#9fdc7c'); } });
P('티라노', ({ ctx, s, ell, fill }) => {   // 초록 아기 티라노 (서 있는 모습)
  ctx.beginPath(); ctx.moveTo(-s * .3, -s * .7); ctx.quadraticCurveTo(-s * 1.0, -s * .55, -s * 1.1, -s * .1); ctx.quadraticCurveTo(-s * .7, -s * .3, -s * .25, -s * .35); fill('#5fb85f');
  ell(-s * .25, -s * .12, s * .2, s * .12); fill('#4fa84f'); ell(s * .25, -s * .12, s * .2, s * .12); fill('#4fa84f');
  ell(0, -s * .7, s * .5, s * .55); fill('#5fb85f'); ell(s * .1, -s * .62, s * .3, s * .38); fill('#c9eba8');
  ell(s * .2, -s * 1.45, s * .55, s * .42); fill('#5fb85f');
  ctx.beginPath(); ctx.moveTo(s * .2, -s * 1.25); ctx.lineTo(s * .72, -s * 1.28); ctx.strokeStyle = '#2f6a2f'; ctx.lineWidth = s * .05; ctx.lineCap = 'round'; ctx.stroke();
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(s * (.32 + k * .14), -s * 1.27); ctx.lineTo(s * (.38 + k * .14), -s * 1.19); ctx.lineTo(s * (.44 + k * .14), -s * 1.27); fill('#fff'); }
  ell(s * .35, -s * 1.6, s * .09, s * .1); fill('#fff'); ell(s * .37, -s * 1.59, s * .05, s * .06); fill('#222');
  ctx.strokeStyle = '#5fb85f'; ctx.lineWidth = s * .1; ctx.beginPath(); ctx.moveTo(s * .3, -s * .9); ctx.lineTo(s * .5, -s * .82); ctx.stroke();
  for (const y of [-1.75, -1.35, -1.0]) { ctx.beginPath(); ctx.moveTo(-s * .25, y * s); ctx.lineTo(-s * .45, y * s + s * .1); ctx.lineTo(-s * .25, y * s + s * .2); fill('#ff9a2e'); } });
P('범고래', ({ ctx, s, T, ell, fill, smile }) => {   // 검은 등·흰 배·눈 옆 흰 타원
  ctx.beginPath(); ctx.moveTo(s * .7, -s * .7); ctx.quadraticCurveTo(s * 1.1, -s * 1.05 - Math.sin(T * 3) * s * .1, s * 1.2, -s * 1.25); ctx.lineTo(s * .95, -s * .72); fill('#222838');
  ctx.beginPath(); ctx.moveTo(-s * .05, -s * 1.2); ctx.lineTo(s * .1, -s * 1.75); ctx.lineTo(s * .3, -s * 1.2); fill('#222838');
  ell(-s * .1, -s * .75, s * .9, s * .55); fill('#222838'); ell(-s * .25, -s * .52, s * .65, s * .28); fill('#fbfbf7');
  ell(-s * .55, -s * .95, s * .2, s * .11, -.3); fill('#fbfbf7'); ell(-s * .78, -s * .78, s * .06, s * .06); fill('#fff');
  ctx.beginPath(); ctx.arc(-s * .78, -s * .62, s * .14, .2 * Math.PI, .8 * Math.PI); ctx.strokeStyle = '#555'; ctx.lineWidth = s * .05; ctx.stroke(); });
P('*', ({ s, star }) => { star(0, -s, s * .95, '#ffd84a'); star(0, -s, s * .45, '#fff3b0'); });

// 그림자: 그림을 한 색으로 (모양 맞추기용)
const off = document.createElement('canvas'), octx = off.getContext('2d');
H.drawSil = (ctx, w, x, yb, h, color) => {
  const W2 = Math.ceil(h * 1.6), H2 = Math.ceil(h * 1.15);
  off.width = W2; off.height = H2; octx.clearRect(0, 0, W2, H2);
  octx.save(); octx.translate(W2 / 2, H2 - h * .05); H.drawPic(octx, w, h); octx.restore();
  octx.globalCompositeOperation = 'source-in'; octx.fillStyle = color; octx.fillRect(0, 0, W2, H2); octx.globalCompositeOperation = 'source-over';
  ctx.drawImage(off, x - W2 / 2, yb - H2 + h * .05);
};

// ---------- 글자 그리기 ----------
// 가운데 (x,y)에 단어를 음절별로 그림. hi: 강조할 음절 번호, 'all' 이면 전부 반짝
H.drawWord = (ctx, w, x, y, size, o = {}) => {
  const syl = [...w];
  if (o.maxW && syl.length * size * 1.02 > o.maxW) size = o.maxW / (syl.length * 1.02);   // 긴 이름은 폭에 맞춰 작게
  const gap = size * 1.02, x0 = x - (syl.length - 1) * gap / 2;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  syl.forEach((ch, i) => {
    const on = o.hi === 'all' || o.hi === i, sc = o.hi === i ? 1.25 : on ? 1.06 : 1;   /* 단어 전체 강조는 살짝만 (글자끼리 겹치지 않게) */
    ctx.font = `800 ${Math.round(size * sc)}px ${H.FONT}`;
    ctx.lineWidth = Math.max(3, size * .16); ctx.lineJoin = 'round'; ctx.strokeStyle = o.outline || 'rgba(255,255,255,.95)';
    ctx.strokeText(ch, x0 + i * gap, y);
    ctx.fillStyle = on ? (o.hiColor || '#ff6b3d') : (o.color || '#2b3550');
    ctx.fillText(ch, x0 + i * gap, y);
  });
  ctx.restore();
  return syl.length * gap;
};
// 이름표(둥근 카드 위 글자)
H.drawTag = (ctx, w, x, y, size, o = {}) => {
  const n = [...w].length; if (n > 4) size *= Math.max(0.5, 4.5 / n);   // 긴 이름표(공룡 이름 등)는 글자를 줄여 옆과 안 겹치게
  const wd = n * size * 1.02 + size * .7, ht = size * 1.45;
  const tim = !o.bg && H.lazyImg('o_tag');   // 손그림 이름표: 양 끝은 그대로, 가운데만 늘림 (테두리 굵기 유지)
  if (tim) {
    const iw = tim.naturalWidth, ih = tim.naturalHeight, th = ht * 1.22, k = th / ih, cap = Math.min(ih * 0.5, iw * 0.3), cw = cap * k, tw = Math.max(wd * 1.08, cw * 2.2), x0 = x - tw / 2, y0 = y - th / 2;
    ctx.drawImage(tim, 0, 0, cap, ih, x0, y0, cw, th); ctx.drawImage(tim, cap, 0, iw - cap * 2, ih, x0 + cw - 0.5, y0, tw - cw * 2 + 1, th); ctx.drawImage(tim, iw - cap, 0, cap, ih, x0 + tw - cw, y0, cw, th);
    H.drawWord(ctx, w, x, y + size * .03, size, Object.assign({ outline: 'rgba(0,0,0,0)' }, o)); return;
  }
  ctx.save(); ctx.beginPath(); const r = ht / 2; ctx.moveTo(x - wd / 2 + r, y - ht / 2); ctx.arcTo(x + wd / 2, y - ht / 2, x + wd / 2, y + ht / 2, r); ctx.arcTo(x + wd / 2, y + ht / 2, x - wd / 2, y + ht / 2, r); ctx.arcTo(x - wd / 2, y + ht / 2, x - wd / 2, y - ht / 2, r); ctx.arcTo(x - wd / 2, y - ht / 2, x + wd / 2, y - ht / 2, r); ctx.closePath();
  ctx.fillStyle = o.bg || 'rgba(255,255,255,.92)'; ctx.fill(); ctx.lineWidth = Math.max(2, size * .08); ctx.strokeStyle = o.border || '#f0c879'; ctx.stroke(); ctx.restore();
  H.drawWord(ctx, w, x, y + size * .03, size, Object.assign({ outline: 'rgba(0,0,0,0)' }, o));
};

// ---------- 음성 ----------
const muted = () => (window.TK && TK.muted) || !!(document.getElementById('snd') && document.getElementById('snd').classList.contains('off'));
H.voices = new Map();   // 부모 녹음: 글자 → 재생 주소
let curAudio = null;
// 기기 한국어 음성 고르기: 기기 안에 있는 음성(localService)을 먼저 — 인터넷이 필요한 음성은 오프라인이면 소리가 안 남.
//  그다음 품질 좋은 이름(Premium·Enhanced·Neural). 하나도 없으면 null (lang 만 ko-KR 로 말하게 둠)
H.koVoice = () => {
  if (H._voice) return H._voice;   // 한 번 고르면 끝까지 같은 목소리 (중간에 바뀌면 억양이 달라짐)
  try {
    const ko = speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang)); if (!ko.length) return null;
    const score = v => (v.localService ? 10 : (navigator.onLine === false ? -20 : 0)) + (/premium|enhanced|neural/i.test(v.name) ? 3 : 0) + (/yuna|sunhi|heami/i.test(v.name) ? 1 : 0) - (/compact|novelty|eloquence/i.test(v.name) ? 5 : 0);
    return (H._voice = ko.slice().sort((a, b) => score(b) - score(a))[0]);
  } catch (e) { return null; }
};
// 목소리 목록은 늦게 오는 기기가 있어 미리 불러 둠 (첫 말부터 같은 목소리로)
try { if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.addEventListener('voiceschanged', () => H.koVoice()); } } catch (e) {}
// 억양을 고르게: 모든 말을 같은 빠르기·높이로, 느낌표·물음표 없이 마침표로 차분하게 끝냄
H.RATE = 0.9; H.PITCH = 1.0;
const calm = t => { t = String(t || '').replace(/[!?~]+/g, '.').replace(/\s*,\s*/g, ', ').trim(); return /[.]$/.test(t) ? t : t + '.'; };
// 기기마다 소리가 안 나는 경우를 막는 말하기 (모든 게임·틀이 이것을 씀)
//  · 늘 바로 말함 (아이폰은 손가락을 뗀 그 순간에 말해야 허락함 — 늦추면 무시됨)
//  · 하던 말을 끊은 직후라 무시됐으면(시작 신호 없음) 0.12초 뒤 한 번 더 (cancel 직후 speak 를 버리는 브라우저)
//  · 말 객체를 붙잡아 둠 (중간에 지워져 말이 끊기는 크롬 버그), 멈춰 있으면 resume
//  · parts 가 여럿이면 하나씩 따로 이어 말함 (글자마다 같은 억양) — onStart(i) 로 몇 번째를 말하는지 알려 줌
let speakT = 0;
H.speakSeq = (parts, onStart) => {
  try {
    const ss = window.speechSynthesis; if (!ss || !parts.length) return;
    if (curAudio) { curAudio.pause(); curAudio = null; }
    const v = H.koVoice();
    const us = parts.map((t, i) => { const u = new SpeechSynthesisUtterance(calm(t)); u.lang = 'ko-KR'; u.rate = H.RATE; u.pitch = H.PITCH; if (v) u.voice = v; u.onstart = () => { if (i === 0) started = true; if (onStart) onStart(i); }; return u; });
    let started = false;
    H._u = us; us[us.length - 1].onend = us[us.length - 1].onerror = () => { if (H._u === us) H._u = null; if (onStart) onStart(-1); };
    clearTimeout(speakT);
    const go = () => { try { if (ss.paused) ss.resume(); us.forEach(u => ss.speak(u)); } catch (e) {} };
    const busy = ss.speaking || ss.pending;
    if (busy) ss.cancel();
    go();
    if (busy) speakT = setTimeout(() => { if (!started && H._u === us && !ss.speaking && !ss.pending) go(); }, 120);
  } catch (e) {}
};
// 번들 문장 재생 전용: 자동 재생이 막히면(첫 시범처럼 손을 대기 전) 기기 음성으로 새지 않고, 첫 터치 때 번들 음성으로 재생한다
let queuedSay = null;
function playQ(key, onBlocked) {
  const url = H.voices.get(key); if (!url) return false;
  try {
    if (window.speechSynthesis) speechSynthesis.cancel(); if (curAudio) curAudio.pause();
    const a = curAudio = new Audio(url);
    const pr = a.play(); if (pr && pr.catch) pr.catch(() => { if (curAudio === a) curAudio = null; if (onBlocked) onBlocked(); });
    return true;
  } catch (e) { return false; }
}
['pointerdown', 'touchend', 'click'].forEach(ev => addEventListener(ev, () => { if (queuedSay && !muted()) { const q = queuedSay; queuedSay = null; playQ(q, null); } }, { capture: true, passive: true }));
H.speak = text => { if (muted()) return; const t = String(text); if (H.voices.has(t)) { playQ(t, () => { queuedSay = t; }); return; } H.speakSeq([t]); };   // 번들 문장이 있으면 그 목소리로만, 없으면 기기 음성. 빠르기·높이는 늘 같음 (예전 rate 인자는 무시)
function tts(text) { H.speak(text); }
// 부모 녹음 재생. 브라우저가 재생을 막으면(자동 재생 제한 등) 기기 음성으로 대신 말함
function play(key, fallback) {
  const url = H.voices.get(key); if (!url) return false;
  try {
    if (window.speechSynthesis) speechSynthesis.cancel(); if (curAudio) curAudio.pause();
    const a = curAudio = new Audio(url);
    const pr = a.play(); if (pr && pr.catch) pr.catch(() => { if (curAudio === a) curAudio = null; if (fallback) fallback(); });
    return true;
  } catch (e) { return false; }
}
// 손가락을 움직이는 도중(끌기)에 읽어야 할 때: 손가락을 떼는 순간 읽음 (그때만 음성을 허락하는 기기가 있음)
//  1.2초 안에 손을 안 떼면 그냥 읽음
let pendingRead = null, pendingT = 0;
H.readOnRelease = fn => { pendingRead = fn; clearTimeout(pendingT); pendingT = setTimeout(flushRead, 1200); };
function flushRead() { clearTimeout(pendingT); const f = pendingRead; pendingRead = null; if (f) try { f(); } catch (e) {} }
['pointerup', 'touchend', 'mouseup', 'keyup'].forEach(ev => addEventListener(ev, flushRead, { passive: true }));
H.speaking = () => !!(curAudio && !curAudio.paused && !curAudio.ended) || !!(window.speechSynthesis && speechSynthesis.speaking);   // 배경음악 줄이기용
// 하던 말 멈추기 (화면이 가려질 때 frame.js 가 부름)
H.hush = () => { try { clearTimeout(speakT); if (window.speechSynthesis) speechSynthesis.cancel(); if (curAudio) { curAudio.pause(); curAudio = null; } } catch (e) {} H.reading = null; };
H.say = (text, key) => { if (muted()) return; if (!play(key || text, () => tts(text))) tts(text); };
// 단어 읽기: "나." "비." "나비." — 글자마다 따로, 같은 억양으로 (부모 녹음이 있으면 그 목소리로 단어만)
H.reading = null;
H.read = (w, pre = '') => {
  const syl = [...w];
  const r = H.reading = { w, t0: now(), n: syl.length, idx: null, end: 0 };
  H.log('w', w);
  if (muted()) return;
  const parts = (pre ? [pre] : []).concat(syl.length > 1 ? syl : [], [w]), off = pre ? 1 : 0;
  const seq = () => H.speakSeq(parts, i => { if (H.reading !== r) return; if (i < 0) { r.idx = 'all'; r.end = now() + 1.0; } else if (i >= off) { const k = i - off; r.idx = syl.length > 1 && k < syl.length ? k : 'all'; } });   // 글자 차례면 그 글자, 단어 차례면 전부
  if (play(w, seq)) return;
  seq();
};
// 지금 강조할 음절 (게임이 그릴 때 물어봄): 말하는 글자에 맞춰. 음성 신호가 없으면 시간으로 짐작
H.hi = w => {
  const r = H.reading; if (!r || r.w !== w) return -1;
  if (r.idx !== null) return r.end && now() > r.end ? -1 : r.idx;
  const t = now() - r.t0, per = 0.6;
  if (t < r.n * per) return Math.floor(t / per);
  if (t < r.n * per + 1.4) return 'all';
  return -1;
};
// 자음 읽기: "기역." "고래." — 자음 이름 다음 그 자음으로 시작하는 단어
H.readJamo = j => {
  H.log('j', j); if (muted()) return;
  const ex = H.example(j).w, parts = [H.JAMO_NAME[j]].concat(ex ? [ex] : []);
  if (play(j, () => H.speakSeq(parts))) return;
  H.speakSeq(parts);
};
H.saySyl = s => { H.log('s', s); if (!muted() && !play(s, () => tts(s))) tts(s); };

// ---------- 부모 녹음 (IndexedDB, 이 기기에만) ----------
let dbp = null;
H.recs = new Set();         // 부모가 직접 녹음한 글자 (기본 음성과 구분)
const BUNDLE = new Map();   // 기본 음성 주소: 녹음을 지우면 이것으로 돌아감
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => { try { const r = indexedDB.open('tk-voice', 1); r.onupgradeneeded = () => r.result.createObjectStore('clips'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  return dbp;
}
const tx = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction('clips', mode), st = t.objectStore('clips'); const out = fn(st); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }));
H.recLoad = () => db().then(d => new Promise(res => { const t = d.transaction('clips', 'readonly'), st = t.objectStore('clips'), req = st.openCursor(); req.onsuccess = () => { const c = req.result; if (c) { H.recs.add(c.key); H.voices.set(c.key, URL.createObjectURL(c.value)); c.continue(); } else res(H.voices); }; req.onerror = () => res(H.voices); })).catch(() => H.voices);
H.recSave = (key, blob) => tx('readwrite', st => st.put(blob, key)).then(() => { H.recs.add(key); H.voices.set(key, URL.createObjectURL(blob)); });
H.recDel = key => tx('readwrite', st => st.delete(key)).then(() => { H.recs.delete(key); if (BUNDLE.has(key)) H.voices.set(key, BUNDLE.get(key)); else H.voices.delete(key); });
H.recLoad();
// 번들 음성 (ElevenLabs Sohyun, shared/voice/): 부모 녹음이 없는 항목만 채운다.
//  부모 녹음(recLoad/recSave)은 항상 덮어쓰므로 녹음이 언제나 우선한다.
try {
  fetch(new URL('voice/manifest.json', SHARED).href).then(r => r.ok ? r.json() : null).then(m => {
    if (!m) return;
    Object.keys(m).forEach(k => { const u = new URL('voice/' + m[k], SHARED).href; BUNDLE.set(k, u); if (!H.voices.has(k)) H.voices.set(k, u); });
  }).catch(() => {});
} catch (e) {}

// ---------- 오늘 본 글자 (부모 화면에서만 보여줌) ----------
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
H.todayLog = () => { try { const v = JSON.parse(localStorage.getItem('tk-hangul-log') || 'null'); return v && v.day === today() ? v : { day: today(), w: {}, j: {}, s: {} }; } catch (e) { return { day: today(), w: {}, j: {}, s: {} }; } };
H.log = (kind, key) => {
  try { const v = H.todayLog(); v[kind][key] = (v[kind][key] || 0) + 1; localStorage.setItem('tk-hangul-log', JSON.stringify(v)); } catch (e) {}
  try {   // 7일 기록 (이번 주 리포트용): { '2026-11-8': {w,j,s}, ... } 오래된 날은 지움
    const wk = JSON.parse(localStorage.getItem('tk-hangul-week') || '{}'), d = today();
    wk[d] = wk[d] || { w: {}, j: {}, s: {} }; wk[d][kind][key] = (wk[d][kind][key] || 0) + 1;
    const keep = new Set(Array.from({ length: 7 }, (_, i) => { const t = new Date(Date.now() - i * 864e5); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); }));
    Object.keys(wk).forEach(k => { if (!keep.has(k)) delete wk[k]; });
    localStorage.setItem('tk-hangul-week', JSON.stringify(wk));
  } catch (e) {}
};
// 이번 주(최근 7일) 합계: { days: 논 날 수, w, j, s }
H.weekLog = () => { try { const wk = JSON.parse(localStorage.getItem('tk-hangul-week') || '{}'), out = { days: 0, w: {}, j: {}, s: {} }; Object.values(wk).forEach(v => { out.days++; ['w', 'j', 's'].forEach(k => Object.entries(v[k] || {}).forEach(([a, n]) => { out[k][a] = (out[k][a] || 0) + n; })); }); return out; } catch (e) { return { days: 0, w: {}, j: {}, s: {} }; } };

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
H.shuffle = shuffle;
})();
